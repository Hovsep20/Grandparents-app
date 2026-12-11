import { describe, expect, it } from 'vitest'
import {
  demoBirthdays, parseWriteCommand, toggleFavourite, upcomingBirthdays, withCheckinDay,
} from '../../../shared/chat/family-tools'
import { phrases } from '../../../shared/chat/chat'

describe('write to family by voice', () => {
  it.each([
    ['Գրիր Արամին, երեկոյան զանգիր', 'aram', 'Երեկոյան զանգիր'],
    ['գրիր Մարիամին որ կիրակի եկեք', 'mariam', 'Կիրակի եկեք'],
    ['Ասա Նարեկին՝ շնորհավոր', 'narek', 'Շնորհավոր'],
    ['Գրիր ընտանիքին բարի առավոտ', 'family-group', 'Բարի առավոտ'],
    ['Напиши Араму: позвони вечером', 'aram', 'Позвони вечером'],
    ['напиши Марии что я скучаю', 'mariam', 'Я скучаю'],
    ['Напиши семье, у меня всё хорошо', 'family-group', 'У меня всё хорошо'],
    ['grir aramin barev', 'aram', 'Բարեւ'],
  ])('understands "%s"', (input, conversationId, text) => {
    expect(parseWriteCommand(input)).toEqual({ conversationId, text })
  })

  it('opens the chat even without message text', () => {
    expect(parseWriteCommand('Գրիր Նարեկին')).toEqual({ conversationId: 'narek', text: '' })
  })

  it('ignores calls, unknown people and other questions', () => {
    expect(parseWriteCommand('Զանգիր Արամին')).toBeNull()
    expect(parseWriteCommand('Գրիր Կարինեին բարև')).toBeNull()
    expect(parseWriteCommand('Ժամը քանիսն է')).toBeNull()
  })
})

describe('family birthdays', () => {
  const now = new Date('2026-12-11T09:00:00Z')

  it('shows the demo birthday tomorrow and hides far-away ones', () => {
    const upcoming = upcomingBirthdays(demoBirthdays(now), now)
    expect(upcoming).toEqual([{ contactId: 'narek', date: '2026-12-12', daysAway: 1 }])
  })

  it('rolls birthdays over the new year', () => {
    const upcoming = upcomingBirthdays([{ contactId: 'aram', monthDay: '01-02' }], new Date('2026-12-30T09:00:00Z'))
    expect(upcoming).toEqual([{ contactId: 'aram', date: '2027-01-02', daysAway: 3 }])
  })

  it('has a greeting in both languages', () => {
    expect(phrases['greet-birthday'].hy).toContain('🎂')
    expect(phrases['greet-birthday'].ru).toContain('🎂')
  })
})

describe('"I am fine" check-in', () => {
  it('adds today once', () => {
    expect(withCheckinDay(['2026-12-10'], '2026-12-11')).toEqual(['2026-12-11', '2026-12-10'])
    expect(withCheckinDay(['2026-12-11'], '2026-12-11')).toEqual(['2026-12-11'])
  })
})

describe('speed-call favourites', () => {
  it('pins at most two people and unpins on second tap', () => {
    let state = toggleFavourite(['aram'], 'mariam')
    expect(state.favourites).toEqual(['aram', 'mariam'])
    state = toggleFavourite(state.favourites, 'narek')
    expect(state).toEqual({ favourites: ['aram', 'mariam'], full: true })
    expect(toggleFavourite(state.favourites, 'aram').favourites).toEqual(['mariam'])
  })
})
