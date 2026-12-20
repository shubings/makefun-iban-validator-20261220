# Bulk IBAN Checksum Validator

![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/shubings/makefun-iban-validator-20261220/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/shubings/makefun-iban-validator-20261220/reward.svg)

Competition: [the bounty page](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

A fast bulk IBAN validator in Node (standard library only). It reads
`/input/<id>.in` and writes one answer line per input line to
`/output/<id>.out`: `CC VALID` or `CC INVALID`, where CC is the first
two characters after removing spaces and upper-casing when both are
A-Z, else `XX INVALID`. A line is valid when the cleaned text is 15-34
characters, matches `^[A-Z]{2}\d{2}[A-Z0-9]+$`, and the rotated number
(first four characters moved to the end, letters read as 10-35) is
1 mod 97. One pass over the raw bytes checks the pattern position by
position and accumulates the checksum in a plain number reduced mod 97
only when it grows large — no BigInt, no per-line string work — and
answers are written into one preallocated buffer.

## Run

```sh
node main.ts
```

Input and output directories come from `MAKEFUN_INPUT_DIR` /
`MAKEFUN_OUTPUT_DIR`, defaulting to `/input` and `/output`.
