import { strict as assert } from "node:assert";
import { test } from "node:test";

globalThis.matchMedia = () => ({matches: true});
const { envelope } = await import("../web/playback.js");

test("30 bars cover a 63,504-sample recording without overrunning the last sample", () => {
  const samples = new Float32Array(63504);
  samples[0] = -0.25;
  samples[63503] = 1;
  const bars = envelope(samples, 30);
  assert.equal(bars.length, 30);
  assert.equal(bars[0], .5);
  assert.equal(bars.at(-1), 1);
  assert.ok(bars.every(Number.isFinite));
});

test("resize, missing data and silence do not introduce invalid levels", () => {
  const samples = new Float32Array(12000);
  assert.deepEqual(envelope(samples, 0), []);
  assert.deepEqual(envelope(null, 12), []);
  for (const count of [12, 20, 30, 45, 77, 91]) {
    assert.deepEqual(envelope(samples, count), Array(count).fill(0));
  }
});
