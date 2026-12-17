// Swift IBAN Validator — bulk IBAN checksum validation, one pass over the
// raw bytes (Node 22, standard library only).
//
// Reads /input/<id>.in, writes one answer line per input line to
// /output/<id>.out. Outside the grader's container, MAKEFUN_INPUT_DIR /
// MAKEFUN_OUTPUT_DIR stand in for /input and /output.
//
// Per line: spaces are skipped and a-z upper-cased as bytes arrive. The
// first two non-space characters must both be A-Z, else the answer is
// "XX INVALID" and the rest of the line is skipped. Otherwise CC is those
// letters, and the line is valid when it is 15-34 characters, matches
// [A-Z]{2}[0-9]{2}[A-Z0-9]+, and the rearranged number (first 4 moved to
// the end, letters as 10-35) is 1 mod 97. A byte that breaks the pattern,
// or a 35th character, settles the line as CC INVALID at once and the
// rest of the line is skipped.
//
// The rearranged number is the body digits followed by the first 4
// characters, which always expand to exactly 6 digits (two letters, two
// check digits), so with 10^6 mod 97 = 27 the check is
// (body * 27 + head) mod 97 == 1. The body accumulates in a plain number
// (digit: *10 + d, letter: *100 + value) and is reduced mod 97 only
// when it nears 2^53, so there is no BigInt and no per-character
// division. Answers are written byte by byte into one preallocated
// buffer; the file is written once. Every input line ends with an LF,
// the last one too, as the rules state.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const name of readdirSync(inDir)) {
  if (!name.endsWith('.in')) continue;
  const buf = readFileSync(inDir + '/' + name);
  const n = buf.length;
  // An answer is at most 11 bytes and a test holds at most ~110k lines,
  // so this capacity always fits; the grow check below keeps it safe
  // for any input regardless.
  let out = Buffer.allocUnsafe(n + 1300000);
  let p = 0; // write cursor in out
  let i = 0; // read cursor in buf

  while (i < n) {
    if (p + 11 > out.length) {
      const bigger = Buffer.allocUnsafe(out.length * 2);
      out.copy(bigger);
      out = bigger;
    }
    let b;
    // First leading letter (spaces removed, a-z upper-cased).
    while ((b = buf[i++]) === 32);
    let u = b >= 97 && b <= 122 ? b - 32 : b;
    if (u < 65 || u > 90) { // includes LF: an empty or spaces-only line
      if (b !== 10) while (buf[i - 1] !== 10) i++;
      out[p] = 88; out[p + 1] = 88; out[p + 2] = 32;
      out[p + 3] = 73; out[p + 4] = 78; out[p + 5] = 86; out[p + 6] = 65;
      out[p + 7] = 76; out[p + 8] = 73; out[p + 9] = 68; out[p + 10] = 10;
      p += 11;
      continue;
    }
    const c0 = u;
    let head = u - 55; // letter value 10-35
    // Second leading letter.
    while ((b = buf[i++]) === 32);
    u = b >= 97 && b <= 122 ? b - 32 : b;
    if (u < 65 || u > 90) {
      if (b !== 10) while (buf[i - 1] !== 10) i++;
      out[p] = 88; out[p + 1] = 88; out[p + 2] = 32;
      out[p + 3] = 73; out[p + 4] = 78; out[p + 5] = 86; out[p + 6] = 65;
      out[p + 7] = 76; out[p + 8] = 73; out[p + 9] = 68; out[p + 10] = 10;
      p += 11;
      continue;
    }
    const c1 = u;
    head = head * 100 + (u - 55);
    let count = 2; // non-space characters seen on this line
    let acc = 0;   // body value, reduced mod 97 when large
    let ok = true; // pattern holds so far
    // Two check digits.
    while ((b = buf[i++]) === 32);
    if (b >= 48 && b <= 57) {
      head = head * 10 + (b - 48);
      count = 3;
      while ((b = buf[i++]) === 32);
      if (b >= 48 && b <= 57) {
        head = head * 10 + (b - 48);
        count = 4;
      } else ok = false;
    } else ok = false;
    // Body: [A-Z0-9]+ up to 34 characters in all.
    if (ok) {
      for (;;) {
        b = buf[i++];
        if (b === 10) break; // LF ends the line
        if (b === 32) continue; // spaces are removed
        if (count === 34) { ok = false; break; } // a 35th character
        if (b >= 48 && b <= 57) {
          if (acc > 900000000000000) acc %= 97;
          acc = acc * 10 + (b - 48);
        } else {
          const u2 = b >= 97 && b <= 122 ? b - 32 : b;
          if (u2 < 65 || u2 > 90) { ok = false; break; }
          if (acc > 90000000000000) acc %= 97;
          acc = acc * 100 + (u2 - 55);
        }
        count++;
      }
    }
    if (!ok && b !== 10) while (buf[i - 1] !== 10) i++;

    const valid = ok && count >= 15 && ((acc % 97) * 27 + head) % 97 === 1;
    out[p] = c0; out[p + 1] = c1; out[p + 2] = 32;
    if (valid) {
      out[p + 3] = 86; out[p + 4] = 65; out[p + 5] = 76;
      out[p + 6] = 73; out[p + 7] = 68; out[p + 8] = 10;
      p += 9;
    } else {
      out[p + 3] = 73; out[p + 4] = 78; out[p + 5] = 86; out[p + 6] = 65;
      out[p + 7] = 76; out[p + 8] = 73; out[p + 9] = 68; out[p + 10] = 10;
      p += 11;
    }
  }

  writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, p));
}
