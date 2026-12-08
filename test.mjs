import assert from "node:assert/strict";
import { defaults as p } from "./config.ts";
import { calc, valid, ok } from "./calculator.ts";
import { encode, decode } from "./share.ts";
import { scenarios } from "./scenarios.ts";
for (let [i, v, w] of [
  [0, 50, [120000, 24000, 15, 23]],
  [4, 14000, [120000, 20000, 18, 26]],
  [0, 0, [0, -30000, null, 23]],
  [0, 20, [48000, -8400, null, 23]],
  [9, 90, [120000, -30000, null, null]],
]) {
  let a = p.a.with(i, String(v)),
    r = calc(a);
  assert.deepEqual([r.r, r.s, r.t, r.b], w);
  assert.deepEqual(calc(decode(encode({ ...p, a })).a), r);
  if (!r.t) assert(r.curve[1].y < r.curve[0].y);
}
assert.equal(calc(p.a).I, 360000);
assert.deepEqual(
  scenarios(p.a).map((r) => [r.s, r.t]),
  [
    [11040, 33],
    [24000, 15],
    [38040, 10],
  ],
);
for (let [x, i] of [
  ["", 0],
  ["-1", 4],
  ["101", 1],
  ["0", 2],
  ["32", 3],
])
  assert(!valid(x, i));
assert(!ok({ ...p, name: "长".repeat(41) }));
assert(!decode("bad"));
assert.equal(decode(encode(p)).a[9], "55");
assert.equal(decode(encode(p)).a[5], "20000");
console.log("OK");
assert.deepEqual(
  [0, 5, 10, 15, 20, 30].map((i) => calc(p.a).curve[i].y),
  [-36, -24, -12, 0, 12, 36],
);
for (let [i, v, w] of [
  [12, 200000, [420000, 24000, 18, 23]],
  [8, 21700, [360000, 2300, 157, 39]],
]) {
  let r = calc(p.a.with(i, String(v)));
  assert.deepEqual([r.I, r.s, r.t, r.b], w);
}

