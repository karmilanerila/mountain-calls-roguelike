[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?ref=h379tqrk)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/karmilanerila/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?ref=h379tqrk)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/karmilanerila/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?ref=h379tqrk)

# When the Mountain Calls — An ASCII Roguelike

An original desktop browser roguelike drawn in ASCII. One seed builds a
mountain pass of nine connected regions; one @ adventurer climbs it on
keyboard turns. Each seed sets exactly one quest — recover the Sunken Bell,
break the Warden's curse, or drive out the summit beast — with one true clue
that names where the quest object really waits. Gear found in the pass gates
danger: the Storm Lantern opens the dark deep, Ice Crampons grip the frozen
shelf, the Climbing Rope crosses the chasm, and Trail Rations lure beasts
away. Finish the quest and the pass itself changes on the way back — a
stair collapses, the falls flood, a new beast moves in. Death ends the run,
and the run reports its outcome.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome — no network request, no build step:

```sh
node serve.ts
# open http://localhost:8080
```

Move with arrow keys or WASD. `E` uses or picks up what you stand on.
`1`, `2` or `3` answers an encounter — FIGHT, LURE or SNEAK — with the real
cost printed before you choose. `R` restarts the climb on the same seed.

Screenshots are seeded states of the real game: `?shot=start`,
`?shot=encounter`, `?shot=return`, `?shot=end`, each with `&seed=…`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the kit's
`vendor/makefun-game.ts` library, unchanged.

Built for the make.fun bounty
[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?ref=h379tqrk).
