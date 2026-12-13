# Build report — Pump.fun 6h Free Paper Replay (ronde 2)

Competition: `u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750`
Harness: pumpfun-replay/v2, 10 SOL paper, max 5 open positions, buys capped at 1% of
real reserve per reply, 2-slot latency, fees 95+30 bps, final = forward 6h window.
Bar: round trip >=0.01 SOL on >=20 coins + max drawdown <=50%.

Title: **Probe Prove Press: Crowd-Confirmed Earned-Ceiling Ladder, Reserve-Trail
Harvest, Stale-Eviction Relay**

Written fresh from the written brief (probe-prove-press + stale eviction +
crowd confirmation + layered exits + dip-reload earned size). No round-1, older-bot,
or competitor source was read; only the kit SDK starter was vendored
(`vendor/makefun-bot.ts`, byte copy of kit `sdk/ts/makefun-bot.ts`).

## Final design (hardcoded `PARAMS` in strategy.ts, no env/clock/random)

- Probe: reserve 3-6 SOL, creator first buy <=0.35 SOL, >=8 distinct buyers,
  buy share of decayed flow >=0.62, first buy <=0.95% of real reserve.
- Tier-B breadth pace: relaxed 0.015 SOL micro-probes when distinct round-trip coins
  lag >=34 coins per ~54k slots (6h final pace), max 2 concurrent, fast eviction.
- Prove: verdict 600 slots (300 tier-B), reserve must grow >=6%; stale/flat eviction
  1500 slots (600 tier-B).
- Press: only proven positions with mark multiple >=1.08, ladder adds every batch at
  0.95% of real reserve, earned ceiling 4.5 SOL + 2.5x earned profit, cap 10 SOL.
- Harvest: TP tranches 3x/6x (25% each), reserve-trail exit (-20% from peak reserve
  since entry, armed at peak >=1.2x entry), reserve stop at 50% of entry reserve.

## Grade-local (official kit, process driver, worktree) — final parameters

| metric | value |
|---|---|
| net_pnl | 9,662,603,918 lamports = **+9.663 SOL** |
| return | +96.6% |
| max drawdown | 16.36% |
| fills / distinct mints | 300 / 89 |
| round trips counted | 102 on 89 mints (bar: >=20 coins, DD <=50% — compliant) |
| net PnL at 2x fees | 8,918,999,097 lamports = +8.919 SOL |
| top-3 concentration | 99.93% of gains; net without top-3 = -0.697 SOL |
| determinism | 2 grade-local runs byte-identical action log |
| action_log_sha256 | dd4b71558a485a17ab3bcb6ef48fafee046e53457352643448b895f3030c7e3a |

vs round 1: +4.050 SOL, DD 5.75%, 138 fills, 43 mints, 45 RT, 2x-fee +3.758.
This build: 2.4x the dev PnL, 2x the mints/RT breadth, 2x-fee +8.919; DD higher
(16.4% vs 5.8%) but far under the 50% bar and under the 25% target.
vs our other-competition bot today (+9.138 SOL, DD 14.5%): higher dev PnL (+9.663).

Stress (`grade-local --stress 20`, 4 jobs): timed out at 900s after 12/20 copies:
-1.84, -1.21, -1.37, -0.65, +1.56, -1.23, -0.71, -1.50, -0.03, -0.92, -1.25, -1.34 SOL.
Partial median -1.22 SOL, 11/12 copies losing — worse than round 1's stress median
(about -0.65). The dev score leans hard on this window's moon coin; that is the
honest cost of the larger earned-ceiling press.

## Local simulator

`tools/sim.ts` approximates the harness (latency 2, 1.25% fees, tx fee, 2% failed tx,
1% buy cap, max 5 open, own-impact delta on external reserves, complete/flatten
closes). It is optimistic on the moon coin (final sim +16.0 SOL vs grade-local
+9.66) because fills execute on pre-batch reserves; used only for relative sweeps.
Finalists were verified with grade-local.

6h sub-windows of the dev set (sim, 54k slots each, final params): mints 26-33 per
window (bar-safe), PnL median about -0.34 SOL, worst -1.70, best +12.14 (the window
containing the moon coin), max DD about 24%. Honest read: without a moon coin in the
final 6h this bleeds slowly; with one, the earned-ceiling press captures it at size.
That is the same one-winner profile as round 1 and the public leaderboard leaders,
but with a larger press and guaranteed breadth.

## Sweep summary (>=20 variants per round, sim unless noted)

Round A — naive probe/verdict/milestone-press (all negative, best -0.35):
probe 0.015, verdict 120, milestone +15% adds, TP 2.2/4, trail 35% on multiple:
-1.09 SOL, DD 13%. Ladder-every-batch without a proof gate: -4.34 (churn bleed,
confirming round-1 finding). Deep dip-accumulator variants (reserve 12-60,
dip entry, dip ladder): -0.34 to -2.30. Entry reserve 4.5-7 + creator <=0.35 alone:
-0.51. Lesson: exits on mark multiple + verdict/stale eviction cut winners before
the peak; press size was too small to matter.

Data check that redirected the build: entry at reserve ~3-5 with creator buy
<=0.35 and a reserve-trailing exit (-20% from peak reserve) has mean per-coin
return ~1.5-2.0x (small size), vs ~0.7-1.2x hold-to-end. Bundled graduations
complete in the create slot and are untradeable; organic winners are long-lived.

Round B — reserve-trail exit + proof-gated press (sim):
| variant | sim PnL | DD | mints |
|---|---|---|---|
| reserve-trail, milestone press | +4.01 | 7.4% | 66 |
| + press every batch, gate 1.05, ladder 0.5% | +9.07 | 16.5% | 66 |
| + ladder 0.95%, gate 1.10 | +11.01 | 26.1% | 68 |
| combo (trail 20%, cap 10, earned 4.5+2.5x, verdict 600, stale 1500) | +15.84 | 16.5% | 68 |
| combo gate 1.05 | +16.55 | 17.2% | 68 |
| combo gate 1.15 | +12.60 | 12.9% | 67 |
| combo buyers>=12 | +15.20 | 15.7% | 39 |
| combo flow>=0.70 | +16.06 | 16.3% | 48 |
| combo trail 15% | -0.57 | 5.7% | 69 |
| combo trail 25% | +15.12 | 17.0% | 67 |
| combo entry 4-7 | +13.04 | 15.2% | 71 |
| combo cap 7.5 | +14.66 | 16.5% | 67 |

Round C — tier-B breadth pace added; gate chosen on dev + 6h-subwindow robustness:
| gate | sim dev | sim DD | subwindow median | subwindow worst |
|---|---|---|---|---|
| 1.05 | +16.34 | 17.6% | -0.476 | -2.16 |
| 1.08 | +16.04 | 17.0% | -0.340 | -1.70 |
| 1.12 | +15.26 | 16.2% | -0.256 | -1.18 |
| 1.15 | +12.54 | 12.9% | -0.228 | -1.02 |

Grade-local verification of gate finalists: 1.05 -> +9.759 SOL DD 17.0%;
1.08 -> +9.663 SOL DD 16.4%; 1.12 -> +9.067 SOL DD 15.6%. Gate 1.08 chosen as the
dev/robustness balance. Three further sim variants around the combo (trail 15%,
buyers12+flow0.7, entry 2.5-5) all failed to beat it with margin; iteration stopped
per the 3-variant rule.

## Risks / honesty

- Concentration is extreme: top-3 = 99.93% of gains on dev; one coin is the result.
  Final 6h may contain no such coin (subwindow median -0.34 SOL sim).
- DD 16.4% dev, up to ~24% in sim sub-windows; bar is 50%.
- Win rate per mint is low (~5% sim); breadth comes from probes/tier-B, profit from
  pressing the rare proven winner hard under the earned ceiling.
- No git push / bundle / submit was performed in this build step.
