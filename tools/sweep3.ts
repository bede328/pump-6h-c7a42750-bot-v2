import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const dip: Partial<Params> = {
  maxAgeSlots: 400000, probeResMin: 12, probeResMax: 60, creatorBuyMax: 99, probeSol: 0.05,
  minBuyers: 100, minTrades: 200, probeDipMax: 0.75, probeDipMin: 0.35, minBuyShare: 0.45,
  verdictSlots: 50, verdictGrow: -0.2, verdictMultMin: 0.7,
  pressCapSol: 4.5, earnedBase: 4.5, earnedK: 0, pressTargetFrac: 1, pressDipStep: 0.08, ladderFrac: 0.0095,
  tp1Mult: 1.3, tp1Frac: 0.3, tp2Mult: 1.8, tp2Frac: 0.3, trailArmMult: 1.3, trailFrac: 0.25,
  stopMult: 0.6, staleSlots: 900, drainDrop: 0.99, gradHarvestRes: 999,
};
const V: [string, Partial<Params>][] = [
  ['dip-base', dip],
  ['dip-step.04', { ...dip, pressDipStep: 0.04 }],
  ['dip-step.15', { ...dip, pressDipStep: 0.15 }],
  ['dip-max.85', { ...dip, probeDipMax: 0.85 }],
  ['dip-max.6', { ...dip, probeDipMax: 0.6 }],
  ['dip-res8-40', { ...dip, probeResMin: 8, probeResMax: 40 }],
  ['dip-res20-70', { ...dip, probeResMin: 20, probeResMax: 70 }],
  ['dip-buyers50', { ...dip, minBuyers: 50, minTrades: 100 }],
  ['dip-buyers200', { ...dip, minBuyers: 200, minTrades: 400 }],
  ['dip-tp1.2/1.5', { ...dip, tp1Mult: 1.2, tp2Mult: 1.5 }],
  ['dip-tp1.5/2.5', { ...dip, tp1Mult: 1.5, tp2Mult: 2.5 }],
  ['dip-notp-trail.35arm1.5', { ...dip, tp1Mult: 99, tp2Mult: 99, trailArmMult: 1.5, trailFrac: 0.35 }],
  ['dip-stop.45', { ...dip, stopMult: 0.45 }],
  ['dip-stop.75', { ...dip, stopMult: 0.75 }],
  ['dip-stale300', { ...dip, staleSlots: 300 }],
  ['dip-stale3000', { ...dip, staleSlots: 3000 }],
  ['dip-cap7.5', { ...dip, pressCapSol: 7.5, earnedBase: 7.5 }],
  ['dip-cap2.5', { ...dip, pressCapSol: 2.5, earnedBase: 2.5 }],
  ['dip-ladder.005', { ...dip, ladderFrac: 0.005 }],
  ['dip-flow.55', { ...dip, minBuyShare: 0.55 }],
  ['dip-flow.35', { ...dip, minBuyShare: 0.35 }],
  ['dip-probe.02', { ...dip, probeSol: 0.02 }],
  ['dip-cooldown500', { ...dip, reentryCooldownSlots: 500 }],
  ['dip-cooldown20000', { ...dip, reentryCooldownSlots: 20000 }],
];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(26)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)} ${JSON.stringify(r.stats)}`);
}
