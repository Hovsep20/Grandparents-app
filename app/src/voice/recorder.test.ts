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
