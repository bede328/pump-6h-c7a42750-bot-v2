# Probe Prove Press: Crowd-Confirmed Earned-Ceiling Ladder, Reserve-Trail Harvest, Stale-Eviction Relay

[![make.fun · u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750](https://make.fun/badge/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750)
[![rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750/bede328/pump-6h-c7a42750-bot-v2/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750)
[![reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750/bede328/pump-6h-c7a42750-bot-v2/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-free-paper-replay-top-c7a42750)

Deterministic paper-trading bot for make.fun's `pumpfun-replay/v2` harness
(`pumpfun-forward-6h`, 10 SOL paper, ranked by net PnL). Repository:
https://github.com/bede328/pump-6h-c7a42750-bot-v2

## Strategy

1. **Probe** — small first buys (<=0.95% of real reserve, under the 1% per-reply cap)
   into quiet, crowd-confirmed launches: real reserve 3-6 SOL, creator first buy
   <=0.35 SOL, >=8 distinct buyers, buy-dominated recent flow. A tier-B breadth pace
   adds relaxed-filter 0.015 SOL micro-probes whenever distinct round-trip coins lag
   the pace a 6-hour final window needs (>=34 coins per ~54k slots).
2. **Prove** — 600-slot verdict window (300 for tier-B): probes whose reserve does not
   grow >=6% are evicted; flat/stale positions are evicted after 1500 slots (600
   tier-B), relaying the five open slots to fresh launches.
3. **Press** — only proven positions with mark multiple >=1.08 receive ladder adds
   every batch at 0.95% of real reserve, up to an earned ceiling (4.5 SOL base +
   2.5x profit already earned on that mint, hard cap 10 SOL gross). Dip reloads obey
   the same earned-size rule. No churn on unproven coins: fee + own-impact bleed.
4. **Harvest** — layered exits: take-profit tranches at 3x/6x mark multiple, a
   reserve-trailing exit (sell all when real reserve falls 20% below its peak since
   entry, armed at peak >=1.2x entry reserve), and a reserve stop at 50% of entry.

Fully deterministic: decisions use only batch slot, events, fills and account state.
No clock, no randomness, no environment, no network. Parameters are hardcoded in
`strategy.ts` (`PARAMS`).

## Run it

```sh
node main.ts   # speaks agent-fun/replay/v2 on stdin/stdout (Node >= 22.18)
```

Grade locally with the competition kit:

```sh
node cli/makefun.mjs grade-local --kit <kit-dir> --bot . --driver process --worktree
```

Local sweep tooling lives in `tools/` (approximate replay simulator + variant sweeps);
it is not used by `main.ts` at grading time.

Join make.fun: https://make.fun/?ref=tbzznm8v
