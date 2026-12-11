import { describe, expect, it } from 'vitest'
import {
  appendMessage, chatStorageKey, createSeedConversations, demoReply, familyGroupId, markRead, messageText,
  persistable, phrases, quickReplies, removeMessage, stickerIds, stickers, totalUnread, undoSecondsLeft, type ChatMessage,
} from '../../../shared/chat/chat'
import { demoResetKeys } from '../../../shared/demo/reset'
import { design } from '../../../shared/design-tokens'

const now = new Date('2026-12-11T12:00:00Z')
const mine = (extra: Partial<ChatMessage>): ChatMessage => ({ id: 'm1', from: 'me', kind: 'text', createdAt: now.toISOString(), ...extra })

describe('family chat demo', () => {
  it('seeds a family group and one chat per contact with unread messages', () => {
    const chats = createSeedConversations(now)
    expect(chats[0].id).toBe(familyGroupId)
    expect(chats.map(chat => chat.id)).toEqual([familyGroupId, 'aram', 'mariam', 'narek'])
    expect(totalUnread(chats)).toBe(6)
    expect(totalUnread(markRead(chats, 'mariam'))).toBe(4)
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
