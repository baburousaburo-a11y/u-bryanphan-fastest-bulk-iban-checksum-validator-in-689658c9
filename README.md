# u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/baburousaburo-a11y/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/baburousaburo-a11y/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)

Swift IBAN Validator: a Node 22 program (`main.ts`) that reads bulk IBAN
lines from `/input/<id>.in` and writes one answer per line to
`/output/<id>.out` — `CC VALID`, `CC INVALID`, or `XX INVALID` when the
first two non-space characters are not both letters. A line is valid
when, spaces removed and upper-cased, it is 15–34 characters, matches
`[A-Z]{2}[0-9]{2}[A-Z0-9]+`, and the rearranged number (first 4
characters moved to the end, letters as 10–35) is 1 mod 97.

It is one pass over the raw bytes: spaces skipped and lower case
upper-cased as they arrive, the head (country code and check digits)
parsed first, then the body accumulated in a plain number — digit
`*10 + d`, letter `*100 + value` — reduced mod 97 only when it nears
2^53, so no BigInt and no per-character division. Because the first 4
characters always expand to exactly 6 digits, the final check is
`(body * 27 + head) mod 97 == 1`. A byte that breaks the pattern, or a
35th character, settles the line at once and the rest is skipped.
Answers are written byte by byte into one preallocated buffer and the
file is written once.

Run it with `node main.ts`; outside the grader's container,
`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` stand in for `/input` and
`/output`.
