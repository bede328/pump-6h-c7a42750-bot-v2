// Local replay simulator (approximation of pumpfun-replay/v2) for parameter sweeps.
// Models: latency 2 slots, 1.25% curve fees, tx fee, 2% failed tx (deterministic hash),
// per-batch buy cap 1% of real reserve, max 5 open, own-impact delta carried on top of
// external reserves, complete/flatten closes. Finalists are verified with grade-local.
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Strategy, PARAMS, type Params, type Ev, type FillIn, type OrderOut } from '../strategy.ts';

const KIT = process.env.KIT ?? `${process.env.HOME}/workspace/makefun/c7a42750-work/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750-kit`;
const TXFEE = 0.000105;

interface RawEv extends Ev { [k: string]: unknown }
let cache: RawEv[] | null = null;
export function loadEvents(): RawEv[] {
  if (cache) return cache;
  const dir = `${KIT}/dataset/events`;
  const evs: RawEv[] = [];
  for (const f of readdirSync(dir).sort()) {
    const text = gunzipSync(readFileSync(`${dir}/${f}`)).toString('utf8');
    for (const line of text.split('\n')) if (line) evs.push(JSON.parse(line));
  }
  evs.sort((a, b) => a.slot - b.slot);
  cache = evs;
  return evs;
}

export interface SimResult {
  pnl: number; dd: number; fills: number; mints: number; rtCoins: number;
  winRate: number; top3Share: number; withoutTop3: number; probes: number; stats?: Record<string,number>;
  perMint: [string, number][];
}

export function simulate(params: Params, opts: { feeMult?: number; startOffset?: number; lenSlots?: number } = {}): SimResult {
  const fee = 0.0125 * (opts.feeMult ?? 1);
  const all = loadEvents();
  const firstSlot = all[0].slot;
  const start = firstSlot + (opts.startOffset ?? 0);
  const end = opts.lenSlots ? start + opts.lenSlots : Infinity;
  const evs = all.filter(e => e.slot >= start && e.slot < end);

  const strat = new Strategy(params);
  let cash = 10;
  const held = new Map<string, { tokens: number; cost: number }>();
  const base = new Map<string, { vSol: number; vTok: number; real: number; complete: boolean }>();
  const own = new Map<string, { dSol: number; dTok: number }>();
  const mintPnl = new Map<string, { spent: number; proceeds: number }>();
  let fills = 0, orderSeq = 0;
  let peakEq = 10, maxDd = 0;

  const eff = (mint: string) => {
    const b = base.get(mint) ?? { vSol: 30, vTok: 1.073e15, real: 0, complete: false };
    const o = own.get(mint) ?? { dSol: 0, dTok: 0 };
    return { vSol: b.vSol + o.dSol, vTok: b.vTok + o.dTok, real: b.real + o.dSol, complete: b.complete };
  };
  const sellValue = (mint: string, tokens: number) => {
    const c = eff(mint);
    return c.vSol * tokens / (c.vTok + tokens) * (1 - fee);
  };

  interface Pending { fillSlot: number; order: OrderOut }
  let pending: Pending[] = [];
  let fillReport: FillIn[] = [];

  const execute = (order: OrderOut, slot: number) => {
    orderSeq++;
    const failed = ((orderSeq * 2654435761) % 10000) / 10000 < 0.02;
    const mp = mintPnl.get(order.mint) ?? { spent: 0, proceeds: 0 };
    mintPnl.set(order.mint, mp);
    if (failed) {
      cash -= TXFEE;
      fillReport.push({ mint: order.mint, side: order.side, status: 'failed', quote_lamports: '0', token_amount: '0', slot });
      return;
    }
    const c = eff(order.mint);
    const o = own.get(order.mint) ?? { dSol: 0, dTok: 0 };
    own.set(order.mint, o);
    if (order.side === 'buy') {
      const q = Number(order.quote_lamports) / 1e9;
      if (q > cash || c.complete || q > 0.01 * Math.max(c.real, 0) + 1e-9) {
        fillReport.push({ mint: order.mint, side: 'buy', status: 'rejected', quote_lamports: '0', token_amount: '0', slot });
        return;
      }
      const net = q / (1 + fee);
      const tokens = c.vTok * net / (c.vSol + net);
      o.dSol += net; o.dTok -= tokens;
      cash -= q + TXFEE;
      const h = held.get(order.mint) ?? { tokens: 0, cost: 0 };
      h.tokens += tokens; h.cost += q; held.set(order.mint, h);
      mp.spent += q; fills++;
      fillReport.push({ mint: order.mint, side: 'buy', status: 'filled', quote_lamports: String(Math.floor(q * 1e9)), token_amount: String(Math.floor(tokens)), slot });
    } else {
      const h = held.get(order.mint);
      if (!h || h.tokens <= 0) {
        fillReport.push({ mint: order.mint, side: 'sell', status: 'rejected', quote_lamports: '0', token_amount: '0', slot });
        return;
      }
      const tokens = Math.min(Number(order.token_amount), h.tokens);
      const gross = c.vSol * tokens / (c.vTok + tokens);
      const proceeds = gross * (1 - fee) - TXFEE;
      o.dSol -= gross; o.dTok += tokens;
      cash += proceeds;
      h.cost *= (h.tokens - tokens) / h.tokens;
      h.tokens -= tokens;
      if (h.tokens < 1) held.delete(order.mint);
      mp.proceeds += proceeds; fills++;
      fillReport.push({ mint: order.mint, side: 'sell', status: 'filled', quote_lamports: String(Math.floor(Math.max(proceeds, 0) * 1e9)), token_amount: String(Math.floor(tokens)), slot });
    }
  };

  let i = 0;
  while (i < evs.length) {
    const slot = evs[i].slot;
    // execute due fills on curve state before this batch's events
    const due = pending.filter(pn => pn.fillSlot <= slot);
    pending = pending.filter(pn => pn.fillSlot > slot);
    for (const pn of due) execute(pn.order, slot);
    const batch: RawEv[] = [];
    while (i < evs.length && evs[i].slot === slot) batch.push(evs[i++]);
    for (const e of batch) {
      const b = base.get(e.mint) ?? { vSol: 30, vTok: 1.073e15, real: 0, complete: false };
      if (e.event === 'TradeEvent') {
        b.vSol = Number(e.virtual_quote_reserves) / 1e9;
        b.vTok = Number(e.virtual_token_reserves);
        b.real = Number(e.real_quote_reserves) / 1e9;
      } else if (e.event === 'CreateEvent') {
        b.vSol = Number(e.virtual_quote_reserves) / 1e9;
        b.vTok = Number(e.virtual_token_reserves);
        b.real = 0;
      } else if (e.event === 'CompleteEvent') {
        b.complete = true;
        const h = held.get(e.mint);
        if (h && h.tokens > 0) {
          const proceeds = sellValue(e.mint, h.tokens) - TXFEE;
          cash += proceeds;
          const mp = mintPnl.get(e.mint) ?? { spent: 0, proceeds: 0 };
          mp.proceeds += proceeds; mintPnl.set(e.mint, mp);
          held.delete(e.mint); fills++;
          fillReport.push({ mint: e.mint, side: 'sell', status: 'filled', quote_lamports: String(Math.floor(Math.max(proceeds, 0) * 1e9)), token_amount: String(Math.floor(h.tokens)), slot });
        }
      }
      base.set(e.mint, b);
    }
    const account = {
      cash_lamports: String(Math.floor(cash * 1e9)),
      positions: [...held.entries()].map(([mint, h]) => ({ mint, token_amount: String(Math.floor(h.tokens)), cost_lamports: String(Math.floor(h.cost * 1e9)) })),
    };
    const orders = strat.onBatch(slot, batch as Ev[], fillReport, account);
    fillReport = [];
    for (const o of orders.slice(0, 16)) pending.push({ fillSlot: slot + 2, order: o });
    // equity / drawdown
    let eq = cash;
    for (const [mint, h] of held) eq += sellValue(mint, h.tokens);
    if (eq > peakEq) peakEq = eq;
    const dd = peakEq > 0 ? (peakEq - eq) / peakEq : 0;
    if (dd > maxDd) maxDd = dd;
  }
  for (const pn of pending) execute(pn.order, evs.length ? evs[evs.length - 1].slot : start);
  for (const [mint, h] of [...held.entries()]) {
    const proceeds = sellValue(mint, h.tokens) - TXFEE;
    cash += proceeds;
    const mp = mintPnl.get(mint) ?? { spent: 0, proceeds: 0 };
    mp.proceeds += proceeds; mintPnl.set(mint, mp);
    fills++;
  }
  const perMint: [string, number][] = [...mintPnl.entries()]
    .filter(([, v]) => v.spent >= 0.01)
    .map(([m, v]) => [m, v.proceeds - v.spent]);
  perMint.sort((a, b) => b[1] - a[1]);
  const pnl = cash - 10;
  const gains = perMint.filter(([, v]) => v > 0).reduce((s, [, v]) => s + v, 0);
  const top3 = perMint.slice(0, 3).reduce((s, [, v]) => s + Math.max(v, 0), 0);
  return {
    pnl, dd: maxDd, fills, mints: perMint.length,
    rtCoins: perMint.length,
    winRate: perMint.length ? perMint.filter(([, v]) => v > 0).length / perMint.length : 0,
    top3Share: gains > 0 ? top3 / gains : 0,
    withoutTop3: pnl - perMint.slice(0, 3).reduce((s, [, v]) => s + v, 0),
    probes: perMint.length, stats: strat.stats,
    perMint: perMint.slice(0, 8),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const overrides = process.argv[2] ? JSON.parse(process.argv[2]) : {};
  const p: Params = { ...PARAMS, ...overrides };
  const r = simulate(p);
  const r2 = simulate(p, { feeMult: 2 });
  console.log(JSON.stringify({ ...r, pnl2xFee: r2.pnl }, null, 1));
}
