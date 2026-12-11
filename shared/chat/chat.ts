import { demoFamilyContacts } from '../data/family'
import { assessScam, type ScamAssessment, type ScamSignal } from '../scam/rules'

export type Language = 'hy' | 'ru'
export type MessageKind = 'text' | 'sticker' | 'photo' | 'video' | 'voice'
export type ChatMessage = {
  id: string
  from: 'me' | string
  kind: MessageKind
  /** Text typed by the elder; shown as written. */
  text?: string
  /** Translated demo phrase (family messages, quick replies, captions, voice transcripts). */
  phrase?: PhraseKey
  sticker?: StickerId
  /** Image/video/audio URL. Blob URLs live only in this browser tab. */
  media?: string
  /** Set when a locally recorded/selected file could not be kept after reload. */
  mediaLost?: boolean
  seconds?: number
  createdAt: string
}
export type Conversation = {
  id: string; members: string[]; group: boolean; unread: number; messages: ChatMessage[]
  /** Set for a number that is not in the family list. */
  stranger?: { phone: string }
  blocked?: boolean
}

export const chatStorageKey = 'tatik-family-chat-v1'
export const chatUndoSeconds = 10
export const familyGroupId = 'family-group'
export const strangerId = 'unknown-number'

export const stickers = {
  heart: { emoji: '❤️', hy: 'Սիրում եմ', ru: 'Люблю' },
  rose: { emoji: '🌹', hy: 'Շնորհակալություն', ru: 'Спасибо' },
  good: { emoji: '👍', hy: 'Լավ է', ru: 'Хорошо' },
  tea: { emoji: '☕', hy: 'Եկեք թեյ խմենք', ru: 'Приходите на чай' },
  kiss: { emoji: '😘', hy: 'Համբուրում եմ', ru: 'Целую' },
  bless: { emoji: '🙏', hy: 'Աստված պահի', ru: 'Храни Бог' },
} as const
export type StickerId = keyof typeof stickers
export const stickerIds = Object.keys(stickers) as StickerId[]

export const phrases = {
  'aram-voice': { hy: 'Մամ ջան, բարև։ Այսօր աշխատանքից հետո կզանգեմ։', ru: 'Мама, привет. Позвоню сегодня после работы.' },
  'aram-pills': { hy: 'Մամ, ինչպե՞ս ես։ Դեղերդ խմե՞լ ես։', ru: 'Мама, как ты? Лекарства выпила?' },
  'mariam-snow': { hy: 'Տես, Փարիզում ձյուն է եկել ❄️', ru: 'Смотри, в Париже выпал снег ❄️' },
  'mariam-sunday': { hy: 'Կիրակի տեսազանգով կզանգեմ, թոռներն էլ կլինեն 😊', ru: 'В воскресенье позвоню по видео, внуки тоже будут 😊' },
  'narek-piano': { hy: 'Տատ, տես ինչպես եմ դաշնամուր նվագում 🎹', ru: 'Бабушка, смотри, как я играю на пианино 🎹' },
  'group-morning': { hy: 'Բոլորին բարի առավոտ ☀️', ru: 'Всем доброе утро ☀️' },
  'group-cake': { hy: 'Տատիկի բաղադրատոմսով թխվածք եմ թխել 🎂', ru: 'Испекла торт по бабушкиному рецепту 🎂' },
  'quick-fine': { hy: 'Ես լավ եմ 🙂', ru: 'У меня всё хорошо 🙂' },
  'quick-call': { hy: 'Զանգիր ինձ, խնդրում եմ', ru: 'Позвони мне, пожалуйста' },
  'quick-thanks': { hy: 'Շնորհակալություն ❤️', ru: 'Спасибо ❤️' },
  'quick-miss': { hy: 'Կարոտել եմ ձեզ', ru: 'Скучаю по вам' },
  'reply-text': { hy: 'Շատ լավ է։ Շուտով կզանգեմ ❤️', ru: 'Очень хорошо. Скоро позвоню ❤️' },
  'reply-photo': { hy: 'Ինչ գեղեցիկ է 😍', ru: 'Как красиво 😍' },
  'reply-video': { hy: 'Ինչ լավ տեսանյութ է, շնորհակալություն 😊', ru: 'Какое хорошее видео, спасибо 😊' },
  'reply-voice': { hy: 'Լսեցի ձայնդ, շնորհակալություն ❤️', ru: 'Услышал твой голос, спасибо ❤️' },
  'reply-call': { hy: 'Հիմա կզանգեմ 📞', ru: 'Сейчас позвоню 📞' },
  'greet-birthday': { hy: 'Ծնունդդ շնորհավոր, սիրելիս 🎂❤️ Առողջություն և երջանկություն։', ru: 'С днём рождения 🎂❤️ Здоровья и счастья!' },
  'reply-birthday': { hy: 'Շնորհակալություն, սիրելիս ❤️ Վաղը կգամ քեզ մոտ 🎂', ru: 'Спасибо ❤️ Завтра приеду к тебе 🎂' },
  'reply-fine': { hy: 'Ուրախ ենք լսել ❤️', ru: 'Рады слышать ❤️' },
  'scam-grandson': { hy: 'Տատիկ, ես եմ՝ քո թոռը։ Վթարի եմ ենթարկվել, շտապ գումար փոխանցիր այս քարտին։ Ծնողներիս ոչինչ չասես։', ru: 'Бабушка, это я, твой внук. Попал в аварию, срочно переведи деньги на эту карту. Родителям ничего не говори.' },
  'reply-miss': { hy: 'Մենք էլ ենք կարոտել, շուտով կգանք ❤️', ru: 'Мы тоже скучаем, скоро приедем ❤️' },
} as const
export type PhraseKey = keyof typeof phrases
export const quickReplies: PhraseKey[] = ['quick-fine', 'quick-call', 'quick-thanks', 'quick-miss']

/** Simple illustrated "photos" so the demo needs no image files. */
export function demoPicture(emoji: string, from: string, to: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="480" height="360" fill="url(#g)"/><circle cx="400" cy="70" r="38" fill="#fff6d6" opacity=".85"/><path d="M0 290 Q120 240 240 285 T480 275 V360 H0Z" fill="#fffaf0" opacity=".7"/><text x="240" y="215" font-size="150" text-anchor="middle">${emoji}</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function phraseText(key: PhraseKey, language: Language) { return phrases[key][language] }
export function stickerLabel(id: StickerId, language: Language) { return stickers[id][language] }

/** Text that can be read aloud for any message. */
export function messageText(message: ChatMessage, language: Language) {
  if (message.text) return message.text
  if (message.phrase) return phraseText(message.phrase, language)
  if (message.sticker) return stickerLabel(message.sticker, language)
  return ''
}

export function createSeedConversations(now = new Date()): Conversation[] {
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()
  let n = 0
  const msg = (from: string, kind: MessageKind, minutes: number, extra: Partial<ChatMessage>): ChatMessage =>
    ({ id: `seed-${++n}`, from, kind, createdAt: ago(minutes), ...extra })
  return [
    { id: familyGroupId, members: demoFamilyContacts.map(contact => contact.id), group: true, unread: 2, messages: [
      msg('aram', 'text', 300, { phrase: 'group-morning' }),
      msg('narek', 'sticker', 290, { sticker: 'heart' }),
      msg('mariam', 'photo', 45, { phrase: 'group-cake', media: demoPicture('🎂', '#f8d9c4', '#f3b49a') }),
    ] },
    { id: strangerId, members: [strangerId], group: false, unread: 1, stranger: { phone: '+44 7700 900123' }, messages: [
      msg(strangerId, 'text', 12, { phrase: 'scam-grandson' }),
    ] },
    { id: 'aram', members: ['aram'], group: false, unread: 1, messages: [
      msg('aram', 'text', 1500, { phrase: 'aram-pills' }),
      msg('me', 'sticker', 1490, { sticker: 'good' }),
      msg('aram', 'voice', 20, { phrase: 'aram-voice', seconds: 6 }),
    ] },
    { id: 'mariam', members: ['mariam'], group: false, unread: 2, messages: [
      msg('mariam', 'photo', 90, { phrase: 'mariam-snow', media: demoPicture('⛄', '#a9c6e8', '#e8f1fb') }),
      msg('mariam', 'text', 88, { phrase: 'mariam-sunday' }),
    ] },
    { id: 'narek', members: ['narek'], group: false, unread: 1, messages: [
      msg('me', 'text', 2900, { phrase: 'quick-miss' }),
      msg('narek', 'video', 60, { phrase: 'narek-piano', media: demoPicture('🎹', '#d9e6d2', '#b7cfae'), seconds: 14 }),
    ] },
  ]
}

export function appendMessage(conversations: Conversation[], conversationId: string, message: ChatMessage, unread = false) {
  return conversations.map(item => item.id === conversationId
    ? { ...item, unread: item.unread + (unread ? 1 : 0), messages: [...item.messages, message] } : item)
}

export function removeMessage(conversations: Conversation[], conversationId: string, messageId: string) {
  return conversations.map(item => item.id === conversationId
    ? { ...item, messages: item.messages.filter(message => message.id !== messageId) } : item)
}

export function markRead(conversations: Conversation[], conversationId: string) {
  return conversations.map(item => item.id === conversationId ? { ...item, unread: 0 } : item)
}

export function totalUnread(conversations: Conversation[]) {
  return conversations.reduce((sum, item) => sum + item.unread, 0)
}

export function undoSecondsLeft(message: ChatMessage, now = new Date()) {
  if (message.from !== 'me') return 0
  const elapsed = Math.floor((now.getTime() - new Date(message.createdAt).getTime()) / 1000)
  return Math.max(0, chatUndoSeconds - elapsed)
}

/** The simulated family answer to what the elder just sent. */
export function demoReply(message: ChatMessage): Pick<ChatMessage, 'kind' | 'phrase' | 'sticker'> {
  if (message.phrase === 'quick-call') return { kind: 'text', phrase: 'reply-call' }
  if (message.phrase === 'greet-birthday') return { kind: 'text', phrase: 'reply-birthday' }
  if (message.phrase === 'quick-fine') return { kind: 'text', phrase: 'reply-fine' }
  if (message.phrase === 'quick-miss') return { kind: 'text', phrase: 'reply-miss' }
  if (message.kind === 'sticker') return { kind: 'sticker', sticker: message.sticker === 'heart' ? 'kiss' : 'heart' }
  if (message.kind === 'photo') return { kind: 'text', phrase: 'reply-photo' }
  if (message.kind === 'video') return { kind: 'text', phrase: 'reply-video' }
  if (message.kind === 'voice') return { kind: 'text', phrase: 'reply-voice' }
  return { kind: 'text', phrase: 'reply-text' }
}

/** Blob URLs die with the tab, so saved copies keep the message but mark the file as not kept. */
export function persistable(conversations: Conversation[]): Conversation[] {
  return conversations.map(item => ({ ...item, messages: item.messages.map(message =>
    message.media?.startsWith('blob:') ? { ...message, media: undefined, mediaLost: true } : message) }))
}

/* ---------- Scam check for incoming chat messages ---------- */

/** Runs the Scam Shield rules on any incoming message; numbers outside Armenia count as foreign. */
export function checkMessage(message: ChatMessage, conversation: Conversation, language: Language): ScamAssessment | null {
  if (message.from === 'me') return null
  const text = messageText(message, language)
  if (!text) return null
  const phone = conversation.stranger?.phone
  return assessScam({ text, unknownForeignNumber: Boolean(phone && !phone.startsWith('+374')) })
}

export const scamReasons: Record<ScamSignal, { hy: string; ru: string }> = {
  'secret-code': { hy: 'Խնդրում է գաղտնի կոդ կամ գաղտնաբառ', ru: 'Просит секретный код или пароль' },
  'blocked-card': { hy: 'Ասում է, որ քարտը արգելափակված է', ru: 'Говорит, что карта заблокирована' },
  'pension-error': { hy: 'Ասում է, որ թոշակի հետ խնդիր կա', ru: 'Говорит о проблеме с пенсией' },
  'relative-danger': { hy: 'Ասում է, որ հարազատը փորձանքի մեջ է', ru: 'Говорит, что родственник в беде' },
  urgency: { hy: 'Շտապեցնում է', ru: 'Торопит' },
  'install-or-link': { hy: 'Խնդրում է սեղմել հղում կամ տեղադրել հավելված', ru: 'Просит нажать ссылку или установить приложение' },
  'prize-or-refund': { hy: 'Խոստանում է մրցանակ կամ գումար', ru: 'Обещает приз или деньги' },
  'unknown-foreign-number': { hy: 'Անծանոթ արտասահմանյան համար', ru: 'Незнакомый иностранный номер' },
}

export function blockConversation(conversations: Conversation[], conversationId: string) {
  return conversations.map(item => item.id === conversationId ? { ...item, blocked: true, unread: 0 } : item)
}

/* ---------- Reading new messages aloud ---------- */

const kindWords = {
  photo: { hy: 'Լուսանկար', ru: 'Фото' },
  video: { hy: 'Տեսանյութ', ru: 'Видео' },
  voice: { hy: 'Ձայնային հաղորդագրություն', ru: 'Голосовое сообщение' },
} as const

/** One spoken text for several new messages: "Արամ՝ ... Մարիամ՝ Լուսանկար՝ ..." */
export function speechForMessages(messages: ChatMessage[], language: Language, nameOf: (id: string) => string) {
  const separator = language === 'hy' ? '՝' : ':'
  return messages.filter(message => message.from !== 'me').map(message => {
    const text = messageText(message, language)
    const kind = message.kind === 'photo' || message.kind === 'video' || message.kind === 'voice' ? kindWords[message.kind][language] : ''
    const body = kind && text ? `${kind}${separator} ${text}` : kind || text
    return `${nameOf(message.from)}${separator} ${body}`
  }).join(' ').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim()
}
