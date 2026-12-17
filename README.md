# top10-word-frequency-node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Idnafaa/top10-word-frequency-node/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Idnafaa/top10-word-frequency-node/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Fastest top-10 word frequency in Node: the input is counted as raw
bytes in a hand-rolled open-addressing table over typed arrays —
words up to six letters pack exactly into their key, longer words
carry two independent hashes — so a repeated word costs a hash and
a probe instead of a fresh string. A sample of the input switches
very-long-word texts to a regex-plus-Map count, where the engine's
text machinery wins. Only the ten best words are materialised,
ranked by count descending, then byte order ascending.

Bounty: https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636

## Run it

```sh
node main.ts
```

In grading it reads the text from `/input/<id>.in` and writes the
top ten words to `/output/<id>.out`; run by hand it reads stdin and
writes stdout.

---

Built for make.fun — join with my referral: https://make.fun/r/01tnmm85
