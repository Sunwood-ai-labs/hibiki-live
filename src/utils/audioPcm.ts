/**
 * Pure PCM audio conversion, resampling, base64 encoding/decoding,
 * and RMS energy metering utilities for Gemini Live API (16kHz in / 24kHz out).
 */

export const INPUT_SAMPLE_RATE = 16000;
export const OUTPUT_SAMPLE_RATE = 24000;

/**
 * Linearly resamples mono Float32 PCM audio from sourceSampleRate to targetSampleRate.
 */
export function resampleFloat32(
  samples: Float32Array,
  sourceSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (samples.length === 0 || sourceSampleRate <= 0 || targetSampleRate <= 0) {
    return new Float32Array(0);
  }
  if (sourceSampleRate === targetSampleRate) {
    return samples;
  }

  const ratio = sourceSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.round(samples.length / ratio));
  const result = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio;
    const low = Math.floor(srcIndex);
    const high = Math.min(low + 1, samples.length - 1);
    const weight = srcIndex - low;
    result[i] = samples[low] * (1 - weight) + samples[high] * weight;
  }

  return result;
}

/**
 * Converts normalized Float32 [-1, 1] mono samples into 16-bit signed little-endian PCM bytes.
 */
export function float32ToInt16Bytes(samples: Float32Array): Uint8Array {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(i * 2, int16, true);
  }

  return new Uint8Array(buffer);
}

/**
 * Encodes a Uint8Array to base64 safely in both browser and Node runtimes.
 */
export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Decodes a base64 string into Uint8Array safely in both browser and Node runtimes.
 */
export function base64ToBytes(base64: string): Uint8Array {
  if (!base64) return new Uint8Array(0);
  if (typeof Buffer !== "undefined") {
    const buf = Buffer.from(base64, "base64");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes Float32 mic audio (at any source sample rate) into 16kHz 16-bit LE PCM base64.
 */
export function encodeMicPcmToBase64(
  samples: Float32Array,
  sourceSampleRate: number = INPUT_SAMPLE_RATE
): string {
  const resampled = resampleFloat32(samples, sourceSampleRate, INPUT_SAMPLE_RATE);
  const pcmBytes = float32ToInt16Bytes(resampled);
  return bytesToBase64(pcmBytes);
}

/**
 * Decodes 16-bit signed little-endian PCM base64 (24kHz model output) into Float32 [-1, 1] samples.
 */
export function decodeBase64PcmToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const bytes = base64ToBytes(base64);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  if (sampleCount === 0) return new Float32Array(new ArrayBuffer(0));

  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  const samples = new Float32Array(new ArrayBuffer(sampleCount * 4));

  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    samples[i] = int16 / 32768;
  }

  return samples;
}

/**
 * Calculates normalized RMS amplitude in [0, 1] for audio meters and waveform reactivity.
 */
export function computeRmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);
  return Math.min(1, rms);
}
