import assert from "node:assert/strict";
import test from "node:test";
import { BassBeatDetector, getBassEnergy } from "./bassBeatDetector.ts";

test("getBassEnergy hanya membaca rentang bass 40-160 Hz", () => {
  const fftSize = 2048;
  const sampleRate = 48_000;
  const data = new Uint8Array(fftSize / 2);
  const binWidth = sampleRate / fftSize;

  for (let index = Math.ceil(40 / binWidth); index <= Math.floor(160 / binWidth); index += 1) {
    data[index] = 255;
  }
  data[Math.round(500 / binWidth)] = 255;

  assert.equal(getBassEnergy(data, sampleRate, fftSize), 1);
});

test("BassBeatDetector mengabaikan energi stabil dan merespons onset bass", () => {
  const detector = new BassBeatDetector();

  assert.equal(detector.update(0.15, 0), 0);
  assert.equal(detector.update(0.15, 16), 0);

  const hit = detector.update(0.55, 32);
  assert.ok(hit > 0.5);

  const release = detector.update(0.55, 48);
  assert.ok(release < hit);
  assert.ok(release > 0);
});

test("BassBeatDetector dapat direset saat playback berhenti", () => {
  const detector = new BassBeatDetector();
  detector.update(0.1, 0);
  assert.ok(detector.update(0.6, 16) > 0);

  detector.reset();
  assert.equal(detector.update(0.6, 32), 0);
});
