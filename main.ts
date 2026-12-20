// Bulk IBAN checksum validator (single-pass byte loop, no BigInt).
//
// Reads the lines from /input/<id>.in (or $MAKEFUN_INPUT_DIR) and writes one
// answer line per input line to /output/<id>.out (or $MAKEFUN_OUTPUT_DIR):
// "CC VALID" / "CC INVALID", where CC is the first two characters after
// removing spaces and upper-casing when both are A-Z, else "XX INVALID".
// A line is valid when the cleaned text is 15-34 characters, matches
// /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the rotated number (first 4 characters
// moved to the end, letters read as 10-35) is 1 mod 97.
//
// One pass over the raw bytes: spaces are skipped and a-z upper-cased as they
// come, the pattern is checked position by position, and the checksum is
// accumulated in a plain number reduced mod 97 only when it grows large
// (staying far below 2^53, so every step is exact; no BigInt). The first
// four characters are held back and folded in at the end of the line, which
// is the rotation. Non-ASCII bytes (UTF-8 letters outside A-Z) simply fail
// the position checks, exactly as their characters would. Answers are
// written into one preallocated buffer.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inputDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(join(inputDir, name));

// One answer per line: every LF ends a line, plus a final partial line if
// the file does not end with LF. The longest answer is "XX INVALID\n" (11).
let lineCount = 0;
for (let i = buf.indexOf(10); i !== -1; i = buf.indexOf(10, i + 1)) lineCount++;
if (buf.length > 0 && buf[buf.length - 1] !== 10) lineCount++;
const out = Buffer.alloc(lineCount * 11);
let outPos = 0;

const VALID = [86, 65, 76, 73, 68, 10]; // "VALID\n"
const INVALID = [73, 78, 86, 65, 76, 73, 68, 10]; // "INVALID\n"

// Per-line state, reset at every LF.
let pos = 0; // cleaned characters seen so far
let c0 = 0; // first cleaned character (upper-cased)
let c1 = 0; // second cleaned character (upper-cased)
let bad = false; // pattern already broken
let acc = 0; // rotated checksum accumulator (characters from position 4 on)
let head = 0; // first four characters, packed one byte each
let headLen = 0;

function finishLine() {
  let valid = false;
  if (!bad && pos >= 15 && pos <= 34) {
    // Fold the held-back first four characters in: the rotation.
    let a = acc;
    for (let i = 0; i < 4; i++) {
      const ch = (head >> (i * 8)) & 255;
      if (ch >= 65) a = a * 100 + (ch - 55); // A-Z -> 10-35
      else a = a * 10 + (ch - 48); // digit
      if (a >= 1e13) a %= 97;
    }
    valid = a % 97 === 1;
  }
  const hasCc = c0 >= 65 && c0 <= 90 && c1 >= 65 && c1 <= 90;
  const cc0 = hasCc ? c0 : 88; // 'X'
  const cc1 = hasCc ? c1 : 88;
  out[outPos++] = cc0;
  out[outPos++] = cc1;
  out[outPos++] = 32;
  const word = valid ? VALID : INVALID;
  for (let i = 0; i < word.length; i++) out[outPos++] = word[i];
  pos = 0;
  c0 = 0;
  c1 = 0;
  bad = false;
  acc = 0;
  head = 0;
  headLen = 0;
}

for (let i = 0; i < buf.length; i++) {
  let ch = buf[i];
  if (ch === 10) {
    finishLine();
    continue;
  }
  if (ch === 32) continue; // spaces are removed
  if (ch >= 97 && ch <= 122) ch -= 32; // upper-case a-z
  if (pos === 0) c0 = ch;
  else if (pos === 1) c1 = ch;
  if (!bad) {
    if (pos < 2) {
      if (ch < 65 || ch > 90) bad = true;
    } else if (pos < 4) {
      if (ch < 48 || ch > 57) bad = true;
    } else if (!((ch >= 65 && ch <= 90) || (ch >= 48 && ch <= 57))) {
      bad = true;
    }
    if (!bad) {
      if (headLen < 4) {
        head |= ch << (headLen * 8);
        headLen++;
      } else if (ch >= 65) {
        acc = acc * 100 + (ch - 55);
        if (acc >= 1e13) acc %= 97;
      } else {
        acc = acc * 10 + (ch - 48);
        if (acc >= 1e13) acc %= 97;
      }
    }
  }
  pos++;
}
if (buf.length > 0 && buf[buf.length - 1] !== 10) finishLine();

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, name.slice(0, -3) + '.out'), out.subarray(0, outPos));
