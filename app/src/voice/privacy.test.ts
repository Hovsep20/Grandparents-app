import { describe, expect, it } from 'vitest'
import { sharingCommand } from '../../../shared/voice/privacy'

describe('family sharing voice controls', () => {
  it('lets the older user pause or resume sharing in Armenian and Russian', () => {
    expect(sharingCommand('Դադարեցրու կիսումը')).toBe('pause')
    expect(sharingCommand('Останови обмен')).toBe('pause')
    expect(sharingCommand('Միացրու կիսումը')).toBe('resume')
    expect(sharingCommand('Включи обмен')).toBe('resume')
    expect(sharingCommand('Զանգիր Արամին')).toBeUndefined()
  })
})
