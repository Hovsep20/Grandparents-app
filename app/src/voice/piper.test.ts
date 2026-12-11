import { describe, expect, it } from 'vitest'
import { armenianClauses, cleanPhonemes, phonemesToIds, sentences, wavFromSamples } from '../../../server/src/voice/piper'

describe('free Armenian voice text preparation', () => {
  it('keeps question words whole and ends the clause with a question', () => {
    expect(armenianClauses('Լսո՞ւմ եք ինձ։')).toEqual([{ text: 'Լսում եք ինձ', end: '?' }])
  })

  it('turns Armenian punctuation into pauses', () => {
    expect(armenianClauses('Մարիամ՝ Բարև, տատիկ։ Կգա՜մ')).toEqual([
      { text: 'Մարիամ', end: ',' },
      { text: 'Բարև', end: ',' },
      { text: 'տատիկ', end: '.' },
      { text: 'Կգամ', end: '!' },
    ])
  })

  it('drops emoji and quotation marks', () => {
    expect(armenianClauses('«Բարև» 😊❤️')).toEqual([{ text: 'Բարև', end: '' }])
  })

  it('groups clauses into sentences', () => {
    const groups = sentences(armenianClauses('Բարև, տատիկ։ Ինչպե՞ս ես։ Լավ'))
    expect(groups.map(group => group.length)).toEqual([2, 1, 1])
  })

  it('removes eSpeak separators', () => {
    expect(cleanPhonemes('b_a_ɹ_ˈe_v | t_a')).toBe('baɹˈev ta')
  })

  it('wraps phonemes with start, pad and end ids and skips unknown symbols', () => {
    const map = { '^': [1], _: [0], $: [2], a: [14], b: [15] }
    expect(phonemesToIds('ab✱', map)).toEqual([1, 0, 14, 0, 15, 0, 2])
  })

  it('writes a playable 16-bit WAV header', () => {
    const wav = wavFromSamples(Float32Array.from([0, 1, -1]), 22050)
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
    expect(wav.readUInt32LE(24)).toBe(22050)
    expect(wav.length).toBe(44 + 6)
    expect(wav.readInt16LE(46)).toBe(32767)
  })
})
