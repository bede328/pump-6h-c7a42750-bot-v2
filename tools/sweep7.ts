import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const base: Partial<Params> = {
  probeResMin: 3, probeResMax: 6, creatorBuyMax: 0.35, probeSol: 0.05, minBuyers: 8, minBuyShare: 0.62,
  verdictSlots: 100000, verdictGrow: 0.06, verdictMultMin: 0.92, staleSlots: 100000,
  tp1Mult: 99, tp2Mult: 99, trailArmMult: 99, stopMult: 0.3, drainDrop: 0.99,
  resTrailFrac: 0.3, resTrailArm: 1.2, resStopFrac: 0.5,
  pressCapSol: 7.5, earnedBase: 4.5, earnedK: 0, pressTargetFrac: 1, pressEveryBatch: 1,
  ladderFrac: 0.0095, pressGateMult: 1.1, gradHarvestRes: 76, gradHarvestFrac: 0.6,
};
const V: [string, Partial<Params>][] = [
  ['pe-base', base],
  ['pe-gate1.0', { ...base, pressGateMult: 1.0 }],
  ['pe-gate1.05', { ...base, pressGateMult: 1.05 }],
  ['pe-gate1.15', { ...base, pressGateMult: 1.15 }],
  ['pe-gate1.25', { ...base, pressGateMult: 1.25 }],
  ['pe-ladder.007', { ...base, ladderFrac: 0.007 }],
  ['pe-ladder.005', { ...base, ladderFrac: 0.005 }],
  ['pe-cap4.5', { ...base, pressCapSol: 4.5, earnedBase: 4.5 }],
  ['pe-cap10', { ...base, pressCapSol: 10, earnedBase: 10 }],
  ['pe-earnedBase2.5k3', { ...base, earnedBase: 2.5, earnedK: 3 }],
  ['pe-trail.2', { ...base, resTrailFrac: 0.2 }],
  ['pe-trail.25', { ...base, resTrailFrac: 0.25 }],
  ['pe-trail.35', { ...base, resTrailFrac: 0.35 }],
  ['pe-trailarm1.05', { ...base, resTrailArm: 1.05 }],
  ['pe-trailarm1.5', { ...base, resTrailArm: 1.5 }],
  ['pe-entry4.5-7', { ...base, probeResMin: 4.5, probeResMax: 7 }],
  ['pe-entry2.5-5', { ...base, probeResMin: 2.5, probeResMax: 5 }],
  ['pe-entry3-8', { ...base, probeResMax: 8 }],
  ['pe-buyers12', { ...base, minBuyers: 12 }],
  ['pe-buyers5', { ...base, minBuyers: 5 }],
  ['pe-flow.7', { ...base, minBuyShare: 0.7 }],
  ['pe-flow.55', { ...base, minBuyShare: 0.55 }],
  ['pe-verdict600-stale1500', { ...base, verdictSlots: 600, staleSlots: 1500, staleBandHi: 1.15 }],
  ['pe-tp2.2/4', { ...base, tp1Mult: 2.2, tp1Frac: 0.25, tp2Mult: 4, tp2Frac: 0.25 }],
  ['pe-gradharv.9', { ...base, gradHarvestFrac: 0.9 }],
  ['pe-gradharv-off', { ...base, gradHarvestRes: 999 }],
  ['pe-resstop.65', { ...base, resStopFrac: 0.65 }],
  ['pe-resstop.35', { ...base, resStopFrac: 0.35 }],
  ['pe-maxdeployed.8', { ...base, maxDeployedFrac: 0.8 }],
  ['pe-cooldown1000', { ...base, reentryCooldownSlots: 1000 }],
];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(28)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)} ${JSON.stringify(r.stats)}`);
}
