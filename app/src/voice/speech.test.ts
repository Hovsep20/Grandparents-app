import { describe, expect, it } from 'vitest'
import { pickDeviceVoice } from './speech'
import { recognitionProblem } from './recognizer'
import { voiceThreshold } from './recorder'

describe('device voice choice', () => {
  const voices = [
    { name: 'Milena (online)', lang: 'ru-RU', localService: false },
    { name: 'Milena', lang: 'ru_RU', localService: true },
    { name: 'Samantha', lang: 'en-US', localService: true },
  ]
  it('prefers an offline voice for the language and accepts ru_RU style codes', () => {
    expect(pickDeviceVoice(voices, 'ru')?.name).toBe('Milena')
  })
  it('reports no Armenian voice on a typical Mac instead of reading Armenian with the wrong voice', () => {
    expect(pickDeviceVoice(voices, 'hy')).toBeUndefined()
  })
})

describe('speech recognition problems', () => {
  it('explains blocked microphone, unsupported language and missing browser support', () => {
    expect(recognitionProblem('not-allowed', 'hy')).toContain('խոսափող')
    expect(recognitionProblem('language-not-supported', 'hy')).toContain('Chrome')
    expect(recognitionProblem('unsupported', 'ru')).toContain('Chrome')
  })
  it('stays quiet for harmless events', () => {
    expect(recognitionProblem('no-speech', 'hy')).toBeUndefined()
    expect(recognitionProblem(undefined, 'ru')).toBeUndefined()
  })
  it('uses a voice threshold sensitive enough for quiet laptop microphones', () => {
    expect(voiceThreshold).toBeLessThan(0.02)
  })
})
