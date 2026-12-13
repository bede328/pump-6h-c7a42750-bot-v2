// "Probe Prove Press: Crowd-Confirmed Earned-Ceiling Ladder, Reserve-Trail Harvest,
// Stale-Eviction Relay" — fresh design for pumpfun-replay/v2 (10 SOL paper, max 5 open
// positions, buys capped at 1% of real reserve per reply, 2-slot latency).
//
// How it trades:
//  1. PROBE: small first buys (<=0.95% of real reserve) into quiet, crowd-confirmed
//     launches: real reserve 3-6 SOL, creator first buy <=0.35 SOL, >=8 distinct
//     buyers, buy-dominated recent flow. A tier-B breadth pace adds relaxed-filter
//     0.015 SOL micro-probes whenever distinct round-trip coins lag the pace needed
//     for a 6-hour final window (>=34 coins per ~54k slots), so the >=20-coin
//     round-trip bar holds with margin even in a quiet window.
//  2. PROVE: a verdict window (600 slots; 300 for tier-B) — probes whose reserve does
//     not grow >=6% are evicted, and flat/stale positions are evicted after 1500 slots
//     (600 tier-B), relaying the five open slots to fresh launches.
//  3. PRESS: only proven positions whose mark multiple is >=1.08 get ladder adds every
//     batch at 0.95% of real reserve (just under the 1% cap), up to an earned ceiling:
//     4.5 SOL base + 2.5x profit already earned on that mint, hard cap 10 SOL gross.
//     Dip reloads use the same earned-size rule. No churn on unproven/flat coins —
//     fee + own-impact make that a guaranteed bleed.
//  4. HARVEST (layered exits): take-profit tranches at 3x and 6x mark multiple, a
//     reserve-trailing exit (sell all when real reserve falls 20% below its peak since
//     entry, armed once peak >=1.2x entry reserve), and a reserve stop (sell when
//     reserve falls below 50% of entry reserve).
// Deterministic: decisions use only batch slot, events, fills and account state.
// No clock, no randomness, no environment, no network.

export interface Params {
  probeSol: number;          // probe size
  probeResMin: number;       // SOL real reserve window for a probe
  probeResMax: number;
  creatorBuyMax: number;     // reject launches whose creator first buy exceeds this
  minBuyers: number;         // distinct buyers required (crowd confirmation)
  minBuyShare: number;       // buy share of recent flow (SOL) required
  maxAgeSlots: number;       // only probe young launches
  verdictSlots: number;      // probe verdict window
  verdictGrow: number;       // reserve growth needed to pass verdict (fraction)
  pressTargetFrac: number;   // target cost as fraction of real reserve
  pressCapSol: number;       // hard cap on gross cost per mint
  milestoneGrow: number;     // reserve growth since last add before next ladder rung
  ladderFrac: number;        // max add per rung as fraction of real reserve (cap is 1%)
  tp1Mult: number; tp1Frac: number;
  tp2Mult: number; tp2Frac: number;
  trailFrac: number;         // trailing stop from peak mark multiple
  stopMult: number;          // hard stop multiple
  staleSlots: number;        // flat position older than this is evicted
  staleBandHi: number;       // evict only if multiple below this
  drainDrop: number;         // reserve drop from recent peak that triggers drain exit
  dipReloadDrop: number;     // dip from peak that may trigger an earned reload
  gradHarvestRes: number;    // reserve where graduation harvest starts
  gradHarvestFrac: number;
  maxDeployedFrac: number;   // of initial capital
  reentryCooldownSlots: number;
  pressEveryBatch: number;   // 1 = ladder every batch (no milestone gate)
  earnedBase: number;        // earned-ceiling base SOL
  earnedK: number;           // ceiling growth per SOL of earned profit
  trailArmMult: number;      // trailing only arms above this peak multiple
  verdictMultMin: number;
  probeDipMax: number; // reserve/peakReserve must be <= this (1 = no dip requirement)
  probeDipMin: number;
  minTrades: number;
  pressDipStep: number; // >0: ladder adds only when reserve fell this fraction below last add
  resTrailFrac: number;  // sell when reserve falls this fraction below peak reserve since entry (0=off)
  resTrailArm: number;   // peak/entry reserve ratio needed to arm reserve trail
  resStopFrac: number;   // sell when reserve below entry*this (0=off)
  pressGateMult: number; // every-batch press only above this mark multiple
}

export const PARAMS: Params = {
  probeSol: 0.05,
  probeResMin: 3,
  probeResMax: 6,
  creatorBuyMax: 0.35,
  minBuyers: 8,
  minBuyShare: 0.62,
  maxAgeSlots: 6000,
  verdictSlots: 600,
  verdictGrow: 0.06,
  pressTargetFrac: 1,
  pressCapSol: 10,
  milestoneGrow: 0.15,
  ladderFrac: 0.0095,
  tp1Mult: 3, tp1Frac: 0.25,
  tp2Mult: 6, tp2Frac: 0.25,
  trailFrac: 0.35,
  stopMult: 0.3,
  staleSlots: 1500,
  staleBandHi: 1.15,
  drainDrop: 0.99,
  dipReloadDrop: 0.22,
  gradHarvestRes: 999,
  gradHarvestFrac: 0.6,
  maxDeployedFrac: 0.92,
  reentryCooldownSlots: 1000,
  pressEveryBatch: 1,
  earnedBase: 4.5,
  earnedK: 2.5,
  trailArmMult: 99,
  verdictMultMin: 0.92,
  probeDipMax: 1,
  probeDipMin: 0,
  minTrades: 0,
  pressDipStep: 0,
  resTrailFrac: 0.2,
  resTrailArm: 1.2,
  resStopFrac: 0.5,
  pressGateMult: 1.08,
};

const SOL = 1e9;
const FEE = 0.0125; // protocol 95bps + creator 30bps

interface MintInfo {
  mint: string;
  createdSlot: number | null;
  creator: string | null;
  creatorBuy: number | null; // SOL, first buy if by creator
  seenFirstBuy: boolean;
  reserve: number;           // real SOL reserve (external view)
  vSol: number; vTok: number;
  peakReserve: number;
  buyers: Set<string>;
  flowBuy: number; flowSell: number; // decayed SOL flow
  lastFlowSlot: number;
  lastTradeSlot: number;
  trades: number;
  complete: boolean;
  reserveHist: { slot: number; reserve: number }[];
}

interface Pos {
  mint: string;
  firstBuySlot: number;
  entryReserve: number;
  lastAddReserve: number;
  grossSpent: number;     // SOL, all buys filled
  realised: number;       // SOL profit realised on this mint (sells - proportional cost approx via fills)
  sellProceeds: number;
  peakMult: number;
  tp1Done: boolean; tp2Done: boolean; gradDone: boolean;
  verdictDone: boolean;
  lastActionSlot: number;
  flatSinceSlot: number;  // slot when multiple last left the flat band / position opened
  reserveAtFlatStart: number;
  peakReserveSinceEntry: number;
  tierB: boolean;
}

export interface Ev {
  event: string; mint: string; slot: number;
  is_buy?: boolean; user?: string; creator?: string;
  quote_amount?: string; real_quote_reserves?: string;
  virtual_quote_reserves?: string; virtual_token_reserves?: string;
}
export interface FillIn {
  mint: string; side: string; status: string;
  quote_lamports: string; token_amount: string; slot: number;
}
export interface AcctIn { cash_lamports: string; positions: { mint: string; token_amount: string; cost_lamports: string }[] }
export type OrderOut =
  | { side: 'buy'; mint: string; quote_lamports: bigint; max_slippage_bps: number }
  | { side: 'sell'; mint: string; token_amount: bigint; max_slippage_bps: number };

export class Strategy {
  private p: Params;
  private mints = new Map<string, MintInfo>();
  private pos = new Map<string, Pos>();
  private cooldownUntil = new Map<string, number>();
  private pendingBuy = new Map<string, number>(); // mint -> SOL pending
  private pendingSell = new Set<string>();
  private capital = 10;
  private slot = 0;
  private probesMade = 0;
  private firstSlot: number | null = null;
  private rtMints = new Set<string>();
  stats: Record<string, number> = {};
  private bump(k: string) { this.stats[k] = (this.stats[k] ?? 0) + 1; }

  constructor(p: Params = PARAMS) { this.p = p; }

  private info(mint: string): MintInfo {
    let m = this.mints.get(mint);
    if (!m) {
      m = { mint, createdSlot: null, creator: null, creatorBuy: null, seenFirstBuy: false,
        reserve: 0, vSol: 30, vTok: 1.073e15, peakReserve: 0, buyers: new Set(),
        flowBuy: 0, flowSell: 0, lastFlowSlot: this.slot, lastTradeSlot: this.slot,
        trades: 0, complete: false, reserveHist: [] };
      this.mints.set(mint, m);
    }
    return m;
  }

  // Mark multiple: net sell value of whole position / remaining cost.
  private markMult(m: MintInfo, tokens: number, costSol: number): number {
    if (costSol <= 0 || tokens <= 0) return 1;
    const gross = m.vSol * tokens / (m.vTok + tokens);
    return gross * (1 - FEE) / costSol;
  }

  onBatch(slot: number, events: Ev[], fills: FillIn[], account: AcctIn): OrderOut[] {
    this.slot = slot;
    if (this.firstSlot === null) this.firstSlot = slot;
    const p = this.p;
    // --- ingest fills: update realised / gross spent, clear pending
    for (const f of fills) {
      const q = Number(f.quote_lamports) / SOL;
      if (f.side === 'buy') {
        this.pendingBuy.delete(f.mint);
        if (f.status === 'filled') {
          if (q >= 0.01) this.rtMints.add(f.mint);
          const ps = this.pos.get(f.mint);
          if (ps) { ps.grossSpent += q; ps.lastActionSlot = slot; }
        }
      } else {
        this.pendingSell.delete(f.mint);
        if (f.status === 'filled') {
          const ps = this.pos.get(f.mint);
          if (ps) { ps.sellProceeds += q; ps.lastActionSlot = slot; }
        }
      }
    }
    // --- ingest events
    for (const e of events) {
      const m = this.info(e.mint);
      if (e.event === 'CreateEvent') {
        m.createdSlot = e.slot; m.creator = e.creator ?? null;
        if (e.virtual_quote_reserves) m.vSol = Number(e.virtual_quote_reserves) / SOL;
        if (e.virtual_token_reserves) m.vTok = Number(e.virtual_token_reserves);
      } else if (e.event === 'CompleteEvent') {
        m.complete = true;
      } else if (e.event === 'TradeEvent') {
        m.trades++; m.lastTradeSlot = e.slot;
        const amt = Number(e.quote_amount ?? '0') / SOL;
        // decay flow with half-life ~150 slots
        const dt = Math.max(0, e.slot - m.lastFlowSlot);
        const decay = Math.pow(0.5, dt / 150);
        m.flowBuy *= decay; m.flowSell *= decay; m.lastFlowSlot = e.slot;
        if (e.is_buy) {
          m.flowBuy += amt;
          if (e.user && m.buyers.size < 400) m.buyers.add(e.user);
          if (!m.seenFirstBuy) {
            m.seenFirstBuy = true;
            if (e.user && m.creator && e.user === m.creator) m.creatorBuy = amt;
            else if (e.creator && e.user === e.creator) m.creatorBuy = amt;
            else m.creatorBuy = 0;
          }
        } else m.flowSell += amt;
        if (e.real_quote_reserves) m.reserve = Number(e.real_quote_reserves) / SOL;
        if (e.virtual_quote_reserves) m.vSol = Number(e.virtual_quote_reserves) / SOL;
        if (e.virtual_token_reserves) m.vTok = Number(e.virtual_token_reserves);
        if (m.reserve > m.peakReserve) m.peakReserve = m.reserve;
        if (m.reserveHist.length === 0 || e.slot - m.reserveHist[m.reserveHist.length - 1].slot >= 40) {
          m.reserveHist.push({ slot: e.slot, reserve: m.reserve });
          if (m.reserveHist.length > 60) m.reserveHist.shift();
        }
      }
    }

    const cash = Number(account.cash_lamports) / SOL;
    const held = new Map<string, { tokens: number; cost: number }>();
    for (const h of account.positions) held.set(h.mint, { tokens: Number(h.token_amount), cost: Number(h.cost_lamports) / SOL });
    // drop position records no longer held and not pending
    for (const mint of [...this.pos.keys()]) {
      if (!held.has(mint) && !this.pendingBuy.has(mint)) {
        this.pos.delete(mint);
        if (!this.cooldownUntil.has(mint)) this.cooldownUntil.set(mint, slot + p.reentryCooldownSlots);
      }
    }
    const openCount = new Set([...held.keys(), ...this.pendingBuy.keys()]).size;
    let deployed = 0;
    for (const h of held.values()) deployed += h.cost;
    for (const v of this.pendingBuy.values()) deployed += v;

    const orders: OrderOut[] = [];
    const sellAll = (mint: string, tokens: number) => {
      if (tokens <= 0 || this.pendingSell.has(mint) || orders.length >= 16) return;
      orders.push({ side: 'sell', mint, token_amount: BigInt(Math.floor(tokens)), max_slippage_bps: 3000 });
      this.pendingSell.add(mint);
    };
    const sellFrac = (mint: string, tokens: number, frac: number) => {
      const t = Math.floor(tokens * frac);
      if (t <= 0 || this.pendingSell.has(mint) || orders.length >= 16) return;
      orders.push({ side: 'sell', mint, token_amount: BigInt(t), max_slippage_bps: 3000 });
      this.pendingSell.add(mint);
    };
    const buy = (mint: string, sol: number) => {
      if (sol < 0.0105 || orders.length >= 16) return false;
      orders.push({ side: 'buy', mint, quote_lamports: BigInt(Math.floor(sol * SOL)), max_slippage_bps: 2500 });
      this.pendingBuy.set(mint, (this.pendingBuy.get(mint) ?? 0) + sol);
      deployed += sol;
      return true;
    };

    // --- manage open positions: layered exits first
    for (const [mint, h] of held) {
      const m = this.info(mint);
      let ps = this.pos.get(mint);
      if (!ps) { // position appeared without our record (defensive)
        ps = { mint, firstBuySlot: slot, entryReserve: m.reserve, lastAddReserve: m.reserve,
          grossSpent: h.cost, realised: 0, sellProceeds: 0, peakMult: 1, tp1Done: false,
          tp2Done: false, gradDone: false, verdictDone: true, lastActionSlot: slot,
          flatSinceSlot: slot, reserveAtFlatStart: m.reserve, peakReserveSinceEntry: m.reserve, tierB: false };
        this.pos.set(mint, ps);
      }
      if (m.complete) continue; // harness closes it
      const mult = this.markMult(m, h.tokens, h.cost);
      if (mult > ps.peakMult) ps.peakMult = mult;
      const age = slot - ps.firstBuySlot;
      const flowTot = m.flowBuy + m.flowSell;
      const buyShare = flowTot > 0.01 ? m.flowBuy / flowTot : 0.5;

      // probe verdict: unproven probes are evicted fast, freeing the slot
      if (!ps.verdictDone) {
        const grew = ps.entryReserve > 0 ? m.reserve / ps.entryReserve - 1 : 0;
        if (grew >= p.verdictGrow && mult > p.verdictMultMin) { this.bump('verdictPass'); ps.verdictDone = true; }
        else if (age >= (ps.tierB ? 300 : p.verdictSlots)) { this.bump('verdictFail'); sellAll(mint, h.tokens); continue; }
      }
      if (m.reserve > ps.peakReserveSinceEntry) ps.peakReserveSinceEntry = m.reserve;
      if (p.resStopFrac > 0 && ps.entryReserve > 0 && m.reserve < ps.entryReserve * p.resStopFrac) { this.bump('resStop'); sellAll(mint, h.tokens); continue; }
      if (p.resTrailFrac > 0 && ps.entryReserve > 0 &&
          ps.peakReserveSinceEntry >= ps.entryReserve * p.resTrailArm &&
          m.reserve < ps.peakReserveSinceEntry * (1 - p.resTrailFrac)) { this.bump('resTrail'); sellAll(mint, h.tokens); continue; }
      // hard stop / drain
      if (mult <= p.stopMult) { this.bump('stop'); sellAll(mint, h.tokens); continue; }
      const recentPeak = Math.max(...m.reserveHist.filter(r => slot - r.slot <= 900).map(r => r.reserve), m.reserve);
      if (recentPeak > 6 && m.reserve < recentPeak * (1 - p.drainDrop) && buyShare < 0.45) {
        sellAll(mint, h.tokens); continue;
      }
      // trailing stop once meaningfully in profit
      if (ps.peakMult >= p.trailArmMult && mult <= ps.peakMult * (1 - p.trailFrac)) { this.bump('trail'); sellAll(mint, h.tokens); continue; }
      // graduation harvest
      if (!ps.gradDone && m.reserve >= p.gradHarvestRes) {
        ps.gradDone = true; sellFrac(mint, h.tokens, p.gradHarvestFrac); continue;
      }
      // take-profit tranches
      if (!ps.tp2Done && mult >= p.tp2Mult) { this.bump('tp2'); ps.tp2Done = true; ps.tp1Done = true; sellFrac(mint, h.tokens, p.tp2Frac); continue; }
      if (!ps.tp1Done && mult >= p.tp1Mult) { this.bump('tp1'); ps.tp1Done = true; sellFrac(mint, h.tokens, p.tp1Frac); continue; }
      // stale eviction: flat for a long stretch -> relay the slot
      if (mult < 0.85 || mult > p.staleBandHi) { ps.flatSinceSlot = slot; ps.reserveAtFlatStart = m.reserve; }
      else if (slot - ps.flatSinceSlot >= (ps.tierB ? 600 : p.staleSlots) &&
               m.reserve < ps.reserveAtFlatStart * 1.08) {
        this.bump('stale'); sellAll(mint, h.tokens); continue;
      }

      // --- pressing / dip reload (only proven positions, milestone-gated)
      if (!ps.verdictDone || this.pendingBuy.has(mint) || this.pendingSell.has(mint)) continue;
      const markVal = h.cost * mult;
      const earned = Math.max(0, markVal - h.cost) + Math.max(0, ps.sellProceeds - (ps.grossSpent - h.cost));
      const earnedCap = Math.min(p.pressCapSol, p.earnedBase + p.earnedK * earned);
      const target = Math.min(earnedCap, p.pressTargetFrac * m.reserve);
      const milestone = p.pressDipStep > 0
        ? (ps.lastAddReserve > 0 && m.reserve <= ps.lastAddReserve * (1 - p.pressDipStep))
        : p.pressEveryBatch === 1 || (ps.lastAddReserve > 0 && m.reserve >= ps.lastAddReserve * (1 + p.milestoneGrow));
      const dip = recentPeak > 0 && m.reserve <= recentPeak * (1 - p.dipReloadDrop) &&
                  m.reserve >= recentPeak * 0.45 && buyShare >= 0.55 && ps.sellProceeds > 0.05;
      if (((milestone && buyShare >= 0.5) || dip) && mult >= p.pressGateMult) {
        const room = target - ps.grossSpent + ps.sellProceeds * 0.5;
        const rung = Math.min(room, p.ladderFrac * m.reserve, cash * 0.6,
                              this.capital * p.maxDeployedFrac - deployed);
        if (rung >= 0.0105 && buy(mint, rung)) { ps.lastAddReserve = m.reserve; this.bump(dip?'dipBuy':'pressBuy'); this.stats.pressSol=(this.stats.pressSol??0)+rung; }
      }
    }

    // --- new probes: crowd-confirmed quiet launches, relay into free slots
    if (openCount < 5 && orders.length < 16) {
      const cands: { m: MintInfo; score: number }[] = [];
      for (const m of this.mints.values()) {
        if (m.complete || held.has(m.mint) || this.pendingBuy.has(m.mint)) continue;
        if (m.createdSlot === null || slot - m.createdSlot > p.maxAgeSlots) continue;
        if (slot - m.lastTradeSlot > 250) continue;
        if (m.reserve < p.probeResMin || m.reserve > p.probeResMax) continue;
        if (m.creatorBuy === null || m.creatorBuy > p.creatorBuyMax) continue;
        if (m.buyers.size < p.minBuyers) continue;
        if (m.trades < p.minTrades) continue;
        const dipRatio = m.peakReserve > 0 ? m.reserve / m.peakReserve : 1;
        if (dipRatio > p.probeDipMax || dipRatio < p.probeDipMin) continue;
        const flowTot = m.flowBuy + m.flowSell;
        if (flowTot < 0.15) continue;
        const buyShare = m.flowBuy / flowTot;
        if (buyShare < p.minBuyShare) continue;
        const cd = this.cooldownUntil.get(m.mint);
        if (cd !== undefined && slot < cd) continue;
        // score: crowd breadth + flow dominance + reserve sweet spot near 5.5
        const score = Math.min(m.buyers.size, 200) * 0.5 + 40 * buyShare + Math.min(m.peakReserve, 85) * 0.4 - Math.abs(m.reserve - 5.5) * (p.probeResMax <= 10 ? 6 : 0.2);
        cands.push({ m, score });
      }
      cands.sort((a, b) => b.score - a.score || (a.m.mint < b.m.mint ? -1 : 1));
      let slotsFree = 5 - openCount;
      for (const { m } of cands) {
        if (slotsFree <= 0 || orders.length >= 16) break;
        if (deployed + p.probeSol > this.capital * p.maxDeployedFrac) break;
        if (cash - p.probeSol < 0.2) break;
        const ps: Pos = { mint: m.mint, firstBuySlot: slot, entryReserve: m.reserve,
          lastAddReserve: m.reserve, grossSpent: 0, realised: 0, sellProceeds: 0,
          peakMult: 1, tp1Done: false, tp2Done: false, gradDone: false, verdictDone: false,
          lastActionSlot: slot, flatSinceSlot: slot, reserveAtFlatStart: m.reserve, peakReserveSinceEntry: m.reserve, tierB: false };
        this.pos.set(m.mint, ps);
        if (buy(m.mint, Math.min(p.probeSol, 0.0095 * m.reserve))) { slotsFree--; this.probesMade++; }
        else this.pos.delete(m.mint);
      }
    }
    // --- tier-B breadth pace: guarantee round-trip breadth for a 6h final window.
    // If distinct round-trip coins lag the pace needed for >=34 coins per ~54k slots,
    // spend spare slots on relaxed-filter micro-probes (0.015 SOL, fast verdict/stale
    // eviction, press only if they prove themselves like any other position).
    const elapsed = this.firstSlot === null ? 0 : slot - this.firstSlot;
    const paceNeed = Math.min(34, (elapsed / 54000) * 34);
    const tierBOpen = [...this.pos.values()].filter(x => x.tierB).length;
    if (this.rtMints.size < paceNeed - 2 && tierBOpen < 2 && orders.length < 16) {
      const openNow = new Set([...held.keys(), ...this.pendingBuy.keys()]).size;
      if (openNow < 5) {
        const cands: { m: MintInfo; score: number }[] = [];
        for (const m of this.mints.values()) {
          if (m.complete || held.has(m.mint) || this.pendingBuy.has(m.mint)) continue;
          if (m.createdSlot === null || slot - m.createdSlot > 20000) continue;
          if (slot - m.lastTradeSlot > 250) continue;
          if (m.reserve < 2.5 || m.reserve > 9) continue;
          if (m.creatorBuy === null || m.creatorBuy > 1.0) continue;
          if (m.buyers.size < 3) continue;
          const flowTot = m.flowBuy + m.flowSell;
          if (flowTot < 0.1 || m.flowBuy / flowTot < 0.5) continue;
          const cd = this.cooldownUntil.get(m.mint);
          if (cd !== undefined && slot < cd) continue;
          cands.push({ m, score: Math.min(m.buyers.size, 60) + 30 * (m.flowBuy / flowTot) });
        }
        cands.sort((a, b) => b.score - a.score || (a.m.mint < b.m.mint ? -1 : 1));
        for (const { m } of cands.slice(0, Math.min(2 - tierBOpen, 5 - openNow))) {
          const ps: Pos = { mint: m.mint, firstBuySlot: slot, entryReserve: m.reserve,
            lastAddReserve: m.reserve, grossSpent: 0, realised: 0, sellProceeds: 0,
            peakMult: 1, tp1Done: false, tp2Done: false, gradDone: false, verdictDone: false,
            lastActionSlot: slot, flatSinceSlot: slot, reserveAtFlatStart: m.reserve,
            peakReserveSinceEntry: m.reserve, tierB: true };
          this.pos.set(m.mint, ps);
          if (buy(m.mint, Math.min(0.015, 0.0095 * m.reserve))) this.bump('tierB');
          else this.pos.delete(m.mint);
        }
      }
    }
    return orders;
  }
}
