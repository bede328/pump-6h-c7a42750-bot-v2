import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const deep: Partial<Params> = { maxAgeSlots: 200000, probeResMin: 5, probeResMax: 25, creatorBuyMax: 99, probeSol: 0.05, minBuyers: 20, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 };
const V: [string, Partial<Params>][] = [
  ['deep-base', deep],
  ['deep-creator035', { ...deep, creatorBuyMax: 0.35 }],
  ['deep-res8-40', { ...deep, probeResMin: 8, probeResMax: 40 }],
  ['deep-res12-60', { ...deep, probeResMin: 12, probeResMax: 60 }],
  ['deep-res5-15', { ...deep, probeResMax: 15 }],
  ['deep-dip.8', { ...deep, probeDipMax: 0.8 }],
  ['deep-dip.65', { ...deep, probeDipMax: 0.65 }],
  ['deep-dip.5-.85', { ...deep, probeDipMin: 0.5, probeDipMax: 0.85 }],
  ['deep-buyers50', { ...deep, minBuyers: 50 }],
  ['deep-buyers10', { ...deep, minBuyers: 10 }],
  ['deep-trades100', { ...deep, minTrades: 100 }],
  ['deep-target.5-base2.5', { ...deep, pressTargetFrac: 0.5, earnedBase: 2.5 }],
  ['deep-target1-base4', { ...deep, pressTargetFrac: 1, earnedBase: 4, earnedK: 4 }],
  ['deep-milestone08', { ...deep, milestoneGrow: 0.08 }],
  ['deep-milestone25', { ...deep, milestoneGrow: 0.25 }],
  ['deep-trailarm2-notp', { ...deep, trailArmMult: 2, tp1Mult: 99, tp2Mult: 99 }],
  ['deep-trail50arm1.8', { ...deep, trailFrac: 0.5, trailArmMult: 1.8, tp1Mult: 99, tp2Mult: 99 }],
  ['deep-stale6000', { ...deep, staleSlots: 6000 }],
  ['deep-verdict50loose', { ...deep, verdictSlots: 50, verdictGrow: -0.05, verdictMultMin: 0.8 }],
  ['deep-flow.5', { ...deep, minBuyShare: 0.5 }],
  ['deep-flow.75', { ...deep, minBuyShare: 0.75 }],
  ['young-deep-mix', { ...deep, maxAgeSlots: 20000 }],
  ['deep-probe.02', { ...deep, probeSol: 0.02 }],
  ['deep-cap4.5', { ...deep, pressCapSol: 4.5 }],
];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(26)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)} ${JSON.stringify(r.stats)}`);
}
