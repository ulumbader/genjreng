const BASS_MIN_HZ = 40;
const BASS_MAX_HZ = 60;

export function getBassEnergy(
  frequencyData: Uint8Array<ArrayBuffer>,
  sampleRate: number,
  fftSize: number,
): number {
  if (frequencyData.length === 0 || sampleRate <= 0 || fftSize <= 0) return 0;

  const binWidth = sampleRate / fftSize;
  const firstBin = Math.max(1, Math.ceil(BASS_MIN_HZ / binWidth));
  const lastBin = Math.min(
    frequencyData.length - 1,
    Math.floor(BASS_MAX_HZ / binWidth),
  );

  if (lastBin < firstBin) return 0;

  let sum = 0;
  for (let index = firstBin; index <= lastBin; index += 1) {
    sum += frequencyData[index];
  }

  return sum / (lastBin - firstBin + 1) / 255;
}

/**
 * Detects short bass onsets instead of treating every low-frequency sound as a
 * beat. The adaptive floor ignores sustained bass, while the envelope gives
 * each detected onset a smooth, frame-rate-independent release.
 */
export class BassBeatDetector {
  private baseline: number | null = null;
  private previousEnergy = 0;
  private envelope = 0;
  private lastBeatAt = Number.NEGATIVE_INFINITY;
  private lastUpdateAt: number | null = null;

  reset() {
    this.baseline = null;
    this.previousEnergy = 0;
    this.envelope = 0;
    this.lastBeatAt = Number.NEGATIVE_INFINITY;
    this.lastUpdateAt = null;
  }

  update(energy: number, now: number): number {
    const clampedEnergy = Math.max(0, Math.min(1, energy));

    if (this.baseline === null) {
      this.baseline = clampedEnergy;
      this.previousEnergy = clampedEnergy;
      this.lastUpdateAt = now;
      return 0;
    }

    const elapsed = this.lastUpdateAt === null
      ? 16
      : Math.max(0, Math.min(100, now - this.lastUpdateAt));
    this.lastUpdateAt = now;
    this.envelope *= Math.exp(-elapsed / 150);

    const onset = Math.max(0, clampedEnergy - this.previousEnergy);
    const excess = clampedEnergy - this.baseline;
    const outsideCooldown = now - this.lastBeatAt >= 120;
    const isBeat = outsideCooldown
      && clampedEnergy >= 0.12
      && excess >= 0.035
      && onset >= 0.012;

    if (isBeat) {
      const strength = Math.min(
        1,
        (excess - 0.035) * 3.5 + (onset - 0.012) * 5,
      );
      this.envelope = Math.max(this.envelope, strength);
      this.lastBeatAt = now;
    }

    // Follow rising energy slowly so a sustained bass note is not repeatedly
    // classified as a beat, but follow falling energy faster for the next hit.
    const baselineRate = clampedEnergy > this.baseline ? 0.01 : 0.06;
    this.baseline += (clampedEnergy - this.baseline) * baselineRate;
    this.previousEnergy = clampedEnergy;

    return Math.max(0, Math.min(1, this.envelope));
  }
}
