import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const young: Partial<Params> = {
  probeResMin: 3, probeResMax: 6, creatorBuyMax: 0.35, probeSol: 0.05, minBuyers: 8, minBuyShare: 0.62,
  verdictSlots: 100000, verdictGrow: 0.06, verdictMultMin: 0.92, staleSlots: 100000,
  tp1Mult: 99, tp2Mult: 99, trailArmMult: 99, stopMult: 0.3, drainDrop: 0.99,
  resTrailFrac: 0.3, resTrailArm: 1.2, resStopFrac: 0.5,
  pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25, milestoneGrow: 0.15,
  gradHarvestRes: 76, gradHarvestFrac: 0.6,
};
const V: [string, Partial<Params>][] = [
  ['rt2-base', young],
  ['rt2-nopress', { ...young, earnedBase: 0.05, pressTargetFrac: 0.01 }],
  ['rt2-press-every-gate1.05', { ...young, pressEveryBatch: 1, ladderFrac: 0.005, pressGateMult: 1.05, earnedBase: 4.5, pressTargetFrac: 1 }],
  ['rt2-press-every-gate1.2', { ...young, pressEveryBatch: 1, ladderFrac: 0.005, pressGateMult: 1.2, earnedBase: 4.5, pressTargetFrac: 1 }],
  ['rt2-press-every-0095gate1.1', { ...young, pressEveryBatch: 1, ladderFrac: 0.0095, pressGateMult: 1.1, earnedBase: 4.5, pressTargetFrac: 1 }],
  ['rt2-mile.08', { ...young, milestoneGrow: 0.08 }],
  ['rt2-mile.3', { ...young, milestoneGrow: 0.3 }],
  ['rt2-target.5-base2.5', { ...young, pressTargetFrac: 0.5, earnedBase: 2.5 }],
  ['rt2-target1-base4.5', { ...young, pressTargetFrac: 1, earnedBase: 4.5 }],
  ['rt2-earnedk5', { ...young, earnedK: 5, pressTargetFrac: 0.5 }],
  ['rt2-trail.2', { ...young, resTrailFrac: 0.2 }],
  ['rt2-trail.4', { ...young, resTrailFrac: 0.4 }],
  ['rt2-entry4.5-7', { ...young, probeResMin: 4.5, probeResMax: 7 }],
  ['rt2-entry5-6', { ...young, probeResMin: 5, probeResMax: 6 }],
  ['rt2-buyers12', { ...young, minBuyers: 12 }],
  ['rt2-buyers5', { ...young, minBuyers: 5 }],
  ['rt2-flow.7', { ...young, minBuyShare: 0.7 }],
  ['rt2-verdict600', { ...young, verdictSlots: 600 }],
  ['rt2-verdict2000', { ...young, verdictSlots: 2000 }],
  ['rt2-stale1500', { ...young, staleSlots: 1500, staleBandHi: 1.15 }],
  ['rt2-tp2.2/4', { ...young, tp1Mult: 2.2, tp1Frac: 0.25, tp2Mult: 4, tp2Frac: 0.25 }],
  ['rt2-dipreload', { ...young, dipReloadDrop: 0.22 }],
  ['rt2-cap4.5', { ...young, pressCapSol: 4.5 }],
  ['rt2-probe.02', { ...young, probeSol: 0.02 }],
];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(30)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)} ${JSON.stringify(r.stats)}`);
}
