import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';

const V: [string, Partial<Params>][] = [
  ['base-v1', {}],
  ['creator035', { creatorBuyMax: 0.35 }],
  ['entry-4.5-7', { probeResMin: 4.5, probeResMax: 7, creatorBuyMax: 0.35 }],
  ['probe-big-0.3', { probeSol: 0.3, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7 }],
  ['probe-0.15', { probeSol: 0.15, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7 }],
  ['cap7.5-earned', { pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15 }],
  ['cap7.5-earned-target.25', { pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15 }],
  ['ladder-every', { pressEveryBatch: 1, ladderFrac: 0.005, pressCapSol: 4.5, earnedBase: 4.5, pressTargetFrac: 1, creatorBuyMax: 0.35 }],
  ['ladder-every-095', { pressEveryBatch: 1, ladderFrac: 0.0095, pressCapSol: 4.5, earnedBase: 4.5, pressTargetFrac: 1, creatorBuyMax: 0.35 }],
  ['no-tp-trailarm2', { tp1Mult: 99, tp2Mult: 99, trailArmMult: 2, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['trail50', { trailFrac: 0.5, trailArmMult: 1.8, tp1Mult: 99, tp2Mult: 99, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['verdict50-loose', { verdictSlots: 50, verdictGrow: -0.05, verdictMultMin: 0.8, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['verdict-off', { verdictSlots: 1, verdictGrow: -1, verdictMultMin: 0, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['stale-long', { staleSlots: 6000, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['buyers5', { minBuyers: 5, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['buyers3-flow.5', { minBuyers: 3, minBuyShare: 0.5, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['res3-10', { probeResMin: 3, probeResMax: 10, creatorBuyMax: 0.35, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['res5-6', { probeResMin: 5, probeResMax: 6, creatorBuyMax: 0.35, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['milestone08', { milestoneGrow: 0.08, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['milestone25', { milestoneGrow: 0.25, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['target.5', { pressTargetFrac: 0.5, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 2.5, earnedK: 2.5 }],
  ['earnedBase2.5k4', { earnedBase: 2.5, earnedK: 4, pressTargetFrac: 0.5, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5 }],
  ['stop.4-drainoff', { stopMult: 0.4, drainDrop: 0.99, creatorBuyMax: 0.35, probeResMin: 4.5, probeResMax: 7, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
  ['age20k-resmax20', { maxAgeSlots: 20000, probeResMax: 20, creatorBuyMax: 0.35, probeSol: 0.15, pressCapSol: 7.5, earnedBase: 1.2, earnedK: 2.5, pressTargetFrac: 0.25 }],
];

for (const [name, over] of V) {
  const r = simulate({ ...PARAMS, ...over });
  console.log(`${name.padEnd(26)} pnl=${r.pnl.toFixed(3).padStart(8)} dd=${(r.dd * 100).toFixed(1).padStart(5)}% fills=${r.fills} mints=${r.mints} win=${r.winRate.toFixed(2)} top3=${r.top3Share.toFixed(2)} w/oTop3=${r.withoutTop3.toFixed(2)} stats=${JSON.stringify(r.stats)}`);
}
