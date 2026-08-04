import assert from "node:assert/strict";
import test from "node:test";
import { fileExtension, formatBytes, moveItem, nextAvailableTrack, titleFromFilename, validateFile } from "./uploadUtils.ts";

const audioRules = {
  max_mb: 100,
  max_bytes: 100 * 1024 * 1024,
  extensions: ["mp3", "wav", "ogg"],
};

test("titleFromFilename menurunkan judul yang mudah diedit", () => {
  assert.equal(titleFromFilename("01_lagu-baru.MP3"), "01 lagu baru");
  assert.equal(titleFromFilename("demo.final.wav"), "demo.final");
  assert.equal(fileExtension("DEMO.OGG"), "ogg");
});

test("validateFile memakai extension dan limit dari konfigurasi", () => {
  assert.equal(validateFile({ name: "lagu.mp3", size: audioRules.max_bytes }, audioRules, "Audio"), null);
  assert.match(validateFile({ name: "lagu.flac", size: 10 }, audioRules, "Audio") ?? "", /MP3, WAV, OGG/);
  assert.match(validateFile({ name: "lagu.mp3", size: audioRules.max_bytes + 1 }, audioRules, "Audio") ?? "", /100 MB/);
});

test("nextAvailableTrack mengisi nomor positif terkecil yang kosong", () => {
  assert.equal(nextAvailableTrack([1, 2, 4], [3, 7]), 5);
  assert.equal(nextAvailableTrack([2, 3]), 1);
});

test("moveItem tidak memutasi array asal", () => {
  const original = ["a", "b", "c"];
  assert.deepEqual(moveItem(original, 0, 2), ["b", "c", "a"]);
  assert.deepEqual(original, ["a", "b", "c"]);
});

test("formatBytes menghasilkan label yang ringkas", () => {
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(1024), "1.00 KB");
  assert.equal(formatBytes(5 * 1024 * 1024), "5.00 MB");
});

