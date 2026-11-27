# news-image-20261127 — The World in One Day

[![make.fun](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/ASEP9929/makefun-news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/ASEP9929/makefun-news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

One image summing up Friday 27 November 2026's world news, for the [make.fun bounty](https://make.fun/bounty/news-image-20261127) ($100, top 50).

## The image

A newspaper front page — masthead dated **Friday 27 November 2026** and six stories:

1. **Ukraine** — Zelenskyy warns Russia may strike the power grid again; the EU is split over a €45bn loan; the US approves $621.9m in military aid; the IAEA pushes a ceasefire to repair Zaporizhzhia's power lines.
2. **USA, Thanksgiving** — the Macy's parade postponed for the first time in 100 years; a east-coast storm brings 56 mph gusts at LaGuardia and disrupts flights; the parade moves to Saturday 28 November.
3. **Black Friday** — shoppers chase discounts deeper than last year's.
4. **Cairo** — a fuel truck overturns and explodes, killing 32.
5. **Indonesia** — a flood swamps an illegal gold mine, killing 14 and leaving 12 missing.
6. **North Korea** — Kim Jong Un vows to expand the country's nuclear capability.

## How it runs

`main.ts` (Node 22 standard library only, no network) draws the page with a built-in 5×7 bitmap font and a hand-rolled deterministic PNG encoder, and writes it to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output/entry.png`).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Output: 1024×1024 PNG, under 1 MiB, byte-identical across runs.

## License

MIT
