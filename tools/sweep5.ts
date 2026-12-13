import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const young: Partial<Params> = {
  probeResMin: 3, probeResMax: 6, creatorBuyMax: 0.35, probeSol: 0.05, minBuyers: 3, minBuyShare: 0.5,
  verdictSlots: 100000, staleSlots: 100000, tp1Mult: 99, tp2Mult: 99, trailArmMult: 99,
  stopMult: 0.3, drainDrop: 0.99, resTrailFrac: 0.2, resTrailArm: 1.2, resStopFrac: 0.5,
  pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25, milestoneGrow: 0.15,
  gradHarvestRes: 76, gradHarvestFrac: 0.6,
};
const V: [string, Partial<Params>][] = [
  ['rt-base', young],
  ['rt-trail.15', { ...young, resTrailFrac: 0.15 }],
  ['rt-trail.3', { ...young, resTrailFrac: 0.3 }],
  ['rt-trail.4', { ...young, resTrailFrac: 0.4 }],
  ['rt-arm1.05', { ...young, resTrailArm: 1.05 }],
  ['rt-arm1.5', { ...young, resTrailArm: 1.5 }],
  ['rt-entry4.5-7', { ...young, probeResMin: 4.5, probeResMax: 7 }],
  ['rt-entry5-6', { ...young, probeResMin: 5, probeResMax: 6 }],
  ['rt-entry2.5-5', { ...young, probeResMin: 2.5, probeResMax: 5 }],
  ['rt-buyers8-flow.62', { ...young, minBuyers: 8, minBuyShare: 0.62 }],
  ['rt-buyers1-flow0', { ...young, minBuyers: 1, minBuyShare: 0 }],
  ['rt-nopress', { ...young, earnedBase: 0.05, pressTargetFrac: 0.01 }],
  ['rt-press-every-gate1.05', { ...young, pressEveryBatch: 1, ladderFrac: 0.005, pressGateMult: 1.05, earnedBase: 4.5, pressTargetFrac: 1 }],
  ['rt-press-every-gate1.2', { ...young, pressEveryBatch: 1, ladderFrac: 0.005, pressGateMult: 1.2, earnedBase: 4.5, pressTargetFrac: 1 }],
  ['rt-press-every-nogate', { ...young, pressEveryBatch: 1, ladderFrac: 0.005, earnedBase: 4.5, pressTargetFrac: 1 }],
  ['rt-mile.08', { ...young, milestoneGrow: 0.08 }],
  ['rt-mile.3', { ...young, milestoneGrow: 0.3 }],
  ['rt-target.5-base2.5', { ...young, pressTargetFrac: 0.5, earnedBase: 2.5 }],
  ['rt-target1-base4.5', { ...young, pressTargetFrac: 1, earnedBase: 4.5 }],
  ['rt-stale600', { ...young, staleSlots: 600 }],
  ['rt-verdict120', { ...young, verdictSlots: 120, verdictGrow: 0.06, verdictMultMin: 0.92 }],
  ['rt-stopres.7', { ...young, resStopFrac: 0.7 }],
  ['rt-gradharv-off', { ...young, gradHarvestRes: 999 }],
  ['rt-age2000', { ...young, maxAgeSlots: 2000 }],
];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(28)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)} ${JSON.stringify(r.stats)}`);
}
