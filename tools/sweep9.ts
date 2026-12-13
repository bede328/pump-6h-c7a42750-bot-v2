import { simulate } from './sim.ts';
import { PARAMS, type Params } from '../strategy.ts';
const V: [string, Partial<Params>][] = [
  ['final-base', {}],
  ['gate1.15', { pressGateMult: 1.15 }],
  ['gate1.25', { pressGateMult: 1.25 }],
  ['cap7.5', { pressCapSol: 7.5 }],
  ['cap6', { pressCapSol: 6, earnedBase: 3.5 }],
  ['ladder.007', { ladderFrac: 0.007 }],
  ['ladder.005', { ladderFrac: 0.005 }],
  ['trail.25', { resTrailFrac: 0.25 }],
  ['buyers12', { minBuyers: 12 }],
  ['flow.7', { minBuyShare: 0.7 }],
  ['earnedBase3k2', { earnedBase: 3, earnedK: 2 }],
  ['maxdep.8', { maxDeployedFrac: 0.8 }],
  ['resstop.65', { resStopFrac: 0.65 }],
  ['entry4-7', { probeResMin: 4, probeResMax: 7 }],
  ['creator.2', { creatorBuyMax: 0.2 }],
  ['verdict300', { verdictSlots: 300 }],
  ['stale800', { staleSlots: 800 }],
  ['tp2/4', { tp1Mult: 2, tp2Mult: 4 }],
  ['gate1.15-cap7.5', { pressGateMult: 1.15, pressCapSol: 7.5 }],
  ['gate1.15-ladder.007', { pressGateMult: 1.15, ladderFrac: 0.007 }],
];
for (const [name, over] of V) {
  const p = { ...PARAMS, ...over };
  const dev = simulate(p);
  const subs = [0, 54000, 108000, 162000, 216000, 270000, 324000].map(off => simulate(p, { startOffset: off, lenSlots: 54000 }));
  const pnls = subs.map(s => s.pnl).sort((a, b) => a - b);
  const med = pnls[3];
  console.log(`${name.padEnd(24)} dev=${dev.pnl.toFixed(2).padStart(7)} dd=${(dev.dd * 100).toFixed(1)}% mints=${dev.mints} | subMed=${med.toFixed(3)} subMin=${pnls[0].toFixed(2)} subMax=${pnls[6].toFixed(2)} subMintsMin=${Math.min(...subs.map(s => s.mints))} subDdMax=${(Math.max(...subs.map(s => s.dd)) * 100).toFixed(0)}%`);
}
