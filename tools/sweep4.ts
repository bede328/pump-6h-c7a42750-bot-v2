import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const dip: Partial<Params> = {
  maxAgeSlots: 400000, probeResMin: 12, probeResMax: 60, creatorBuyMax: 99, probeSol: 0.3,
  minBuyers: 100, minTrades: 200, probeDipMax: 0.75, probeDipMin: 0.35, minBuyShare: 0.45,
  verdictSlots: 50, verdictGrow: -0.2, verdictMultMin: 0.7,
  pressCapSol: 4.5, earnedBase: 4.5, earnedK: 0, pressTargetFrac: 1, pressDipStep: 0.08, ladderFrac: 0.0095,
  tp1Mult: 1.3, tp1Frac: 0.3, tp2Mult: 1.8, tp2Frac: 0.3, trailArmMult: 1.3, trailFrac: 0.25,
  stopMult: 0.6, staleSlots: 900, drainDrop: 0.99, gradHarvestRes: 999,
};
const V: [string, Partial<Params>][] = [
  ['dip-probe.3', dip],
  ['dip-every-ladder.005', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.005 }],
  ['dip-every-ladder.0095', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.0095 }],
  ['dip-every-ladder.002', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.002 }],
  ['dip-every-cap2', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.005, pressCapSol: 2, earnedBase: 2 }],
  ['dip-every-cap7.5', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.005, pressCapSol: 7.5, earnedBase: 7.5 }],
  ['dip-every-tp1.15', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.005, tp1Mult: 1.15, tp1Frac: 0.5, tp2Mult: 1.4, tp2Frac: 0.5 }],
  ['dip-every-stale300', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.005, staleSlots: 300 }],
  ['dip-every-stop.45', { ...dip, pressDipStep: 0, pressEveryBatch: 1, ladderFrac: 0.005, stopMult: 0.45 }],
  ['dip-step.02', { ...dip, pressDipStep: 0.02 }],
  ['dip-step.02-ladder.005', { ...dip, pressDipStep: 0.02, ladderFrac: 0.005 }],
  ['young-probe.05-cap7.5earn', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['young-every-ladder.005', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, pressCapSol: 4.5, earnedBase: 4.5, pressTargetFrac: 1, pressEveryBatch: 1, ladderFrac: 0.005 }],
  ['young-every-cap7.5', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, pressCapSol: 7.5, earnedBase: 7.5, pressTargetFrac: 1, pressEveryBatch: 1, ladderFrac: 0.005 }],
  ['young-mile.15-cap7.5-trailarm2', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, pressCapSol: 7.5, earnedBase: 7.5, pressTargetFrac: 1, trailArmMult: 2, tp1Mult: 99, tp2Mult: 99, staleSlots: 6000 }],
  ['young-mile.08-target1', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, pressCapSol: 7.5, earnedBase: 7.5, pressTargetFrac: 1, milestoneGrow: 0.08 }],
  ['young-res5-6-mile.15', { probeResMin: 5, probeResMax: 6, creatorBuyMax: 0.35, probeSol: 0.05, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['young-buyers3', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, minBuyers: 3, minBuyShare: 0.5, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['young-verdictloose', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, verdictSlots: 50, verdictGrow: -0.05, verdictMultMin: 0.8, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['young-stale6000-notp', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35, probeSol: 0.05, staleSlots: 6000, tp1Mult: 99, tp2Mult: 99, trailArmMult: 2, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
];
for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(30)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/o=${r.withoutTop3.toFixed(2)} ${JSON.stringify(r.stats)}`);
}
