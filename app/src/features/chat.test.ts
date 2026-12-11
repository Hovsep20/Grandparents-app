import { describe, expect, it } from 'vitest'
import {
  appendMessage, blockConversation, chatStorageKey, checkMessage, createSeedConversations, demoReply, familyGroupId, markRead, messageText,
  persistable, phrases, quickReplies, removeMessage, scamReasons, speechForMessages, stickerIds, stickers, strangerId, totalUnread,
  undoSecondsLeft, type ChatMessage,
} from '../../../shared/chat/chat'
import { demoResetKeys } from '../../../shared/demo/reset'
import { design } from '../../../shared/design-tokens'
import { portrait } from '../../../shared/data/avatars'
import { demoFamilyContacts } from '../../../shared/data/family'

const now = new Date('2026-12-11T12:00:00Z')
const mine = (extra: Partial<ChatMessage>): ChatMessage => ({ id: 'm1', from: 'me', kind: 'text', createdAt: now.toISOString(), ...extra })

describe('family chat demo', () => {
  it('seeds a family group and one chat per contact with unread messages', () => {
    const chats = createSeedConversations(now)
    expect(chats[0].id).toBe(familyGroupId)
    expect(chats.map(chat => chat.id)).toEqual([familyGroupId, strangerId, 'aram', 'mariam', 'narek'])
    expect(totalUnread(chats)).toBe(7)
    expect(totalUnread(markRead(chats, 'mariam'))).toBe(5)
  })

  it('covers every message kind in the seed so each bubble can be demonstrated', () => {
    const kinds = new Set(createSeedConversations(now).flatMap(chat => chat.messages.map(message => message.kind)))
    expect([...kinds].sort()).toEqual(['photo', 'sticker', 'text', 'video', 'voice'])
  })

  it('keeps sticker and quick-reply choices within the six-choice design limit', () => {
    expect(stickerIds.length).toBeLessThanOrEqual(design.maxChoices)
    expect(quickReplies.length).toBeLessThanOrEqual(design.maxChoices)
  })

  it('has Armenian and Russian text for every phrase and sticker', () => {
    for (const phrase of Object.values(phrases)) { expect(phrase.hy).toBeTruthy(); expect(phrase.ru).toBeTruthy() }
    for (const sticker of Object.values(stickers)) { expect(sticker.hy).toBeTruthy(); expect(sticker.ru).toBeTruthy() }
  })

  it('reads typed text, phrases and sticker labels aloud in the chosen language', () => {
    expect(messageText(mine({ text: 'Բարև' }), 'ru')).toBe('Բարև')
    expect(messageText(mine({ phrase: 'quick-fine' }), 'ru')).toBe(phrases['quick-fine'].ru)
    expect(messageText(mine({ kind: 'sticker', sticker: 'tea' }), 'hy')).toBe(stickers.tea.hy)
  })

  it('appends and undoes a sent message', () => {
    const chats = appendMessage(createSeedConversations(now), 'aram', mine({ id: 'new', text: 'Բարև' }))
    expect(chats.find(chat => chat.id === 'aram')!.messages.at(-1)!.id).toBe('new')
    expect(removeMessage(chats, 'aram', 'new').find(chat => chat.id === 'aram')!.messages.some(m => m.id === 'new')).toBe(false)
  })

  it('offers undo for 10 seconds on own messages only', () => {
    expect(undoSecondsLeft(mine({}), new Date(now.getTime() + 3_000))).toBe(7)
    expect(undoSecondsLeft(mine({}), new Date(now.getTime() + 11_000))).toBe(0)
    expect(undoSecondsLeft(mine({ from: 'aram' }), now)).toBe(0)
  })

  it('answers with a fitting simulated family reply', () => {
    expect(demoReply(mine({ phrase: 'quick-call' })).phrase).toBe('reply-call')
    expect(demoReply(mine({ kind: 'photo' })).phrase).toBe('reply-photo')
    expect(demoReply(mine({ kind: 'sticker', sticker: 'heart' })).sticker).toBe('kiss')
  })

  it('does not persist tab-only media links but keeps the message', () => {
    const chats = appendMessage(createSeedConversations(now), 'aram', mine({ kind: 'photo', media: 'blob:http://x/1' }))
    const saved = persistable(chats).find(chat => chat.id === 'aram')!.messages.at(-1)!
    expect(saved.media).toBeUndefined()
    expect(saved.mediaLost).toBe(true)
  })

  it('is cleared by the presenter demo reset', () => {
    expect(demoResetKeys(now)).toContain(chatStorageKey)
  })
})

describe('scam check inside chat', () => {
  const chats = createSeedConversations(now)
  const stranger = chats.find(chat => chat.id === strangerId)!

  it.each(['hy', 'ru'] as const)('flags the fake-grandson message from an unknown foreign number (%s)', language => {
    const result = checkMessage(stranger.messages[0], stranger, language)!
    expect(result.suspicious).toBe(true)
    expect(result.signals).toEqual(expect.arrayContaining(['relative-danger', 'urgency', 'unknown-foreign-number']))
  })

  it.each(['hy', 'ru'] as const)('does not flag any seeded family message (%s)', language => {
    for (const chat of chats.filter(item => !item.stranger)) {
      for (const message of chat.messages) expect(checkMessage(message, chat, language)?.suspicious ?? false).toBe(false)
    }
  })

  it('also checks messages inside family chats', () => {
    const aram = chats.find(chat => chat.id === 'aram')!
    const hacked: ChatMessage = { id: 'h', from: 'aram', kind: 'text', text: 'Մամ, շտապ ասա SMS կոդը', createdAt: now.toISOString() }
    expect(checkMessage(hacked, aram, 'hy')!.suspicious).toBe(true)
  })

  it('never checks the elder\'s own messages', () => {
    expect(checkMessage(mine({ text: 'Ասա կոդը' }), stranger, 'hy')).toBeNull()
  })

  it('explains every signal in both languages', () => {
    for (const reason of Object.values(scamReasons)) { expect(reason.hy).toBeTruthy(); expect(reason.ru).toBeTruthy() }
  })

  it('blocks a number and clears its unread count', () => {
    const blocked = blockConversation(chats, strangerId).find(chat => chat.id === strangerId)!
    expect(blocked.blocked).toBe(true)
    expect(blocked.unread).toBe(0)
  })
})

describe('reading new messages aloud', () => {
  const nameOf = (id: string) => ({ aram: 'Արամ', mariam: 'Մարիամ' } as Record<string, string>)[id] ?? id

  it('names each sender and describes media', () => {
    const messages: ChatMessage[] = [
      { id: '1', from: 'aram', kind: 'text', phrase: 'aram-pills', createdAt: now.toISOString() },
      { id: '2', from: 'mariam', kind: 'photo', phrase: 'mariam-snow', media: 'x', createdAt: now.toISOString() },
      { id: '3', from: 'me', kind: 'text', text: 'skip me', createdAt: now.toISOString() },
    ]
    expect(speechForMessages(messages, 'hy', nameOf)).toBe(`Արամ՝ ${phrases['aram-pills'].hy} Մարիամ՝ Լուսանկար՝ Տես, Փարիզում ձյուն է եկել`)
    expect(speechForMessages(messages, 'ru', nameOf)).toContain('Մարիամ: Фото: ')
  })

  it('reads a voice message by its transcript', () => {
    const voice: ChatMessage = { id: 'v', from: 'aram', kind: 'voice', phrase: 'aram-voice', createdAt: now.toISOString() }
    expect(speechForMessages([voice], 'ru', nameOf)).toBe(`Արամ: Голосовое сообщение: ${phrases['aram-voice'].ru}`)
  })

  it('leaves emoji out of the spoken text', () => {
    const photo: ChatMessage = { id: 'p', from: 'mariam', kind: 'photo', phrase: 'mariam-snow', createdAt: now.toISOString() }
    expect(speechForMessages([photo], 'hy', nameOf)).toBe('Մարիամ՝ Լուսանկար՝ Տես, Փարիզում ձյուն է եկել')
  })
})

describe('family portraits', () => {
  it('has a drawn portrait for every demo family member and none for strangers', () => {
    for (const contact of demoFamilyContacts) expect(portrait(contact.id)).toMatch(/^data:image\/svg\+xml/)
    expect(portrait(strangerId)).toBeUndefined()
  })
})
