import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const base: Partial<Params> = {
  probeResMin: 3, probeResMax: 6, creatorBuyMax: 0.35, probeSol: 0.05, minBuyers: 8, minBuyShare: 0.62,
  verdictSlots: 600, verdictGrow: 0.06, verdictMultMin: 0.92, staleSlots: 1500, staleBandHi: 1.15,
  tp1Mult: 99, tp2Mult: 99, trailArmMult: 99, stopMult: 0.3, drainDrop: 0.99,
  resTrailFrac: 0.2, resTrailArm: 1.2, resStopFrac: 0.5,
  pressCapSol: 10, earnedBase: 4.5, earnedK: 2.5, pressTargetFrac: 1, pressEveryBatch: 1,
  ladderFrac: 0.0095, pressGateMult: 1.1, gradHarvestRes: 999, reentryCooldownSlots: 1000,
};
const V: [string, Partial<Params>][] = [
  ['combo-base', base],
  ['combo-buyers12', { ...base, minBuyers: 12 }],
  ['combo-flow.7', { ...base, minBuyShare: 0.7 }],
  ['combo-buyers12-flow.7', { ...base, minBuyers: 12, minBuyShare: 0.7 }],
  ['combo-gate1.05', { ...base, pressGateMult: 1.05 }],
  ['combo-gate1.15', { ...base, pressGateMult: 1.15 }],
  ['combo-cap7.5', { ...base, pressCapSol: 7.5 }],
  ['combo-cap12', { ...base, pressCapSol: 12 }],
  ['combo-earnedBase3k4', { ...base, earnedBase: 3, earnedK: 4 }],
  ['combo-trail.25', { ...base, resTrailFrac: 0.25 }],
  ['combo-trail.15', { ...base, resTrailFrac: 0.15 }],
  ['combo-ladder.007', { ...base, ladderFrac: 0.007 }],
  ['combo-tp3/6', { ...base, tp1Mult: 3, tp1Frac: 0.25, tp2Mult: 6, tp2Frac: 0.25 }],
  ['combo-entry4-7', { ...base, probeResMin: 4, probeResMax: 7 }],
  ['combo-entry3-7', { ...base, probeResMax: 7 }],
  ['combo-verdict300', { ...base, verdictSlots: 300 }],
  ['combo-stale800', { ...base, staleSlots: 800 }],
  ['combo-resstop.65', { ...base, resStopFrac: 0.65 }],
  ['combo-dipreload.25', { ...base, dipReloadDrop: 0.25 }],
  ['combo-maxdep.85', { ...base, maxDeployedFrac: 0.85 }],
];
const results: [string, Partial<Params>, number][] = [];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  results.push([name, over, r.pnl]);
  console.log(`${name.padEnd(28)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)}`);
}
console.log('\n-- 6h subwindows (offset slots, len 54000) for top 5 --');
results.sort((a, b) => b[2] - a[2]);
for (const [name, over] of results.slice(0, 5)) {
  const subs = [0, 90000, 180000, 270000, 340000].map(off => {
    const r = simulate({ ...PARAMS, ...over }, { startOffset: off, lenSlots: 54000 });
    return `${off / 1000}k:${r.pnl.toFixed(2)}/m${r.mints}/dd${(r.dd * 100).toFixed(0)}%`;
  });
  console.log(name.padEnd(28), subs.join('  '));
}
