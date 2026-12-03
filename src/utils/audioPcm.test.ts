import test from "node:test";
import assert from "node:assert/strict";
import {
  computeRmsLevel,
  decodeBase64PcmToFloat32,
  encodeMicPcmToBase64,
  float32ToInt16Bytes,
  INPUT_SAMPLE_RATE,
  resampleFloat32,
} from "./audioPcm";

test("resampleFloat32 preserves length when rates match", () => {
  const input = new Float32Array([0.1, -0.2, 0.5, -0.5]);
  const output = resampleFloat32(input, 16000, 16000);
  assert.equal(output.length, input.length);
  assert.deepEqual(Array.from(output), Array.from(input));
});

test("resampleFloat32 downsamples 48kHz to 16kHz at 1:3 ratio", () => {
  const input = new Float32Array(480);
  for (let i = 0; i < input.length; i++) {
    input[i] = Math.sin((2 * Math.PI * 440 * i) / 48000);
  }
  const output = resampleFloat32(input, 48000, INPUT_SAMPLE_RATE);
  assert.equal(output.length, 160);
  assert.ok(Math.abs(output[0] - input[0]) < 1e-5);
});

test("float32ToInt16Bytes clamps out-of-range samples without overflow", () => {
  const bytes = float32ToInt16Bytes(new Float32Array([2.5, -3.0, 0]));
  const view = new DataView(bytes.buffer);
  assert.equal(view.getInt16(0, true), 32767);
  assert.equal(view.getInt16(2, true), -32768);
  assert.equal(view.getInt16(4, true), 0);
});

test("encodeMicPcmToBase64 and decodeBase64PcmToFloat32 round-trip accurately", () => {
  const original = new Float32Array([0, 0.25, -0.25, 0.5, -0.75, 0.9]);
  const encoded = encodeMicPcmToBase64(original, 16000);
  const decoded = decodeBase64PcmToFloat32(encoded);

  assert.equal(decoded.length, original.length);
  for (let i = 0; i < original.length; i++) {
    assert.ok(
      Math.abs(decoded[i] - original[i]) < 0.001,
      `sample ${i} mismatch: got ${decoded[i]}, expected ${original[i]}`
    );
  }
});

test("computeRmsLevel returns 0 for silence and <= 1 for full-scale wave", () => {
  assert.equal(computeRmsLevel(new Float32Array(0)), 0);
  assert.equal(computeRmsLevel(new Float32Array([0, 0, 0])), 0);
  const full = computeRmsLevel(new Float32Array([1, -1, 1, -1]));
  assert.equal(full, 1);
  const half = computeRmsLevel(new Float32Array([0.5, -0.5, 0.5, -0.5]));
  assert.ok(Math.abs(half - 0.5) < 1e-6);
});
