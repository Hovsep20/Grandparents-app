import { expect, test } from 'vitest'
import { encodeWav, shouldStop } from './recorder'

test('auto-stops after 1.8 seconds of silence or 10 seconds total', () => {
  expect(shouldStop(9, null)).toBe(false)
  expect(shouldStop(10, null)).toBe(true)
  expect(shouldStop(5.7, 4)).toBe(false)
  expect(shouldStop(5.9, 4)).toBe(true)
  expect(shouldStop(10, 9.9)).toBe(true)
})

test('encodes 16 kHz mono PCM with full signed sample range', async () => {
  const wav = encodeWav(new Float32Array([-1, 0, 1]))
  const bytes = new DataView(await wav.arrayBuffer())
  expect(wav.type).toBe('audio/wav')
  expect(bytes.getUint16(22, true)).toBe(1)
  expect(bytes.getUint32(24, true)).toBe(16000)
  expect(bytes.getUint32(40, true)).toBe(6)
  expect(bytes.getInt16(44, true)).toBe(-32768)
  expect(bytes.getInt16(48, true)).toBe(32767)
})

test('quiet microphones get a lower speech threshold, never below 0.004', async () => {
  const { speechThreshold, voiceThreshold } = await import('./recorder')
  expect(speechThreshold(0.001)).toBe(0.004)
  expect(speechThreshold(0.002)).toBeCloseTo(0.006)
  expect(speechThreshold(0.05)).toBe(voiceThreshold)
})

test('quiet recordings are made louder, loud ones are left alone', async () => {
  const { normalizeVolume } = await import('./recorder')
  expect(Math.min(...normalizeVolume(new Float32Array([0.01, -0.02])))).toBeCloseTo(-0.4)
  const louder = normalizeVolume(new Float32Array([0.05, -0.09]))
  expect(louder[0]).toBeCloseTo(0.5)
  expect(louder[1]).toBeCloseTo(-0.9)
  expect(Array.from(normalizeVolume(new Float32Array([0.6, -0.2])))).toEqual(Array.from(new Float32Array([0.6, -0.2])))
})
