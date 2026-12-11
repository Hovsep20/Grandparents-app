import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Camera, Check, Mic, Pencil, Phone, Play, Send, ShieldAlert, ShieldCheck, ShieldX, Smile, Square, Video, Volume2, X } from 'lucide-react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { demoFamilyContacts } from '../../../shared/data/family'
import {
  appendMessage, blockConversation, chatStorageKey, checkMessage, createSeedConversations, demoReply, markRead, messageText, persistable,
  phraseText, scamReasons, speechForMessages, quickReplies, removeMessage, stickerIds, stickerLabel, stickers, totalUnread, undoSecondsLeft,
  type ChatMessage, type Conversation, type Language, type MessageKind,
} from '../../../shared/chat/chat'
import { sayText } from '../voice/sayText'
import { publishFamilyEvent } from '../services/familySync'
import { Avatar } from './FamilyAvatar'

type Voice = 'female' | 'male'
type Speed = 'slow' | 'normal'
type ChatState = {
  conversations: Conversation[]
  typing: Record<string, string | undefined>
  send: (conversationId: string, message: ChatMessage) => void
  undo: (conversationId: string, messageId: string) => void
  read: (conversationId: string) => void
  block: (conversationId: string) => void
  reset: () => void
}

const replyTimers = new Map<string, number[]>()
const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`

export const useChat = create<ChatState>()(persist((set, get) => ({
  conversations: createSeedConversations(),
  typing: {},
  send: (conversationId, message) => {
    set(({ conversations }) => ({ conversations: appendMessage(conversations, conversationId, message) }))
    // Simulated family answer: "typing…" after 1.5 s, reply after 4 s. Nothing leaves the device.
    const conversation = get().conversations.find(item => item.id === conversationId)
    if (!conversation) return
    const sender = conversation.members[conversation.messages.length % conversation.members.length]
    const typingTimer = window.setTimeout(() => set(({ typing }) => ({ typing: { ...typing, [conversationId]: sender } })), 1500)
    const replyTimer = window.setTimeout(() => {
      replyTimers.delete(message.id)
      const reply: ChatMessage = { id: newId(), from: sender, createdAt: new Date().toISOString(), ...demoReply(message) }
      set(({ conversations, typing }) => ({
        conversations: appendMessage(conversations, conversationId, reply, true),
        typing: { ...typing, [conversationId]: undefined },
      }))
    }, 4000)
    replyTimers.set(message.id, [typingTimer, replyTimer])
  },
  undo: (conversationId, messageId) => {
    replyTimers.get(messageId)?.forEach(timer => window.clearTimeout(timer))
    replyTimers.delete(messageId)
    set(({ conversations, typing }) => ({
      conversations: removeMessage(conversations, conversationId, messageId),
      typing: { ...typing, [conversationId]: undefined },
    }))
  },
  read: (conversationId) => set(({ conversations }) => ({ conversations: markRead(conversations, conversationId) })),
  block: (conversationId) => set(({ conversations }) => ({ conversations: blockConversation(conversations, conversationId) })),
  reset: () => {
    replyTimers.forEach(timers => timers.forEach(timer => window.clearTimeout(timer)))
    replyTimers.clear()
    set({ conversations: createSeedConversations(), typing: {} })
  },
}), {
  name: chatStorageKey,
  storage: createJSONStorage(() => localStorage),
  partialize: ({ conversations }) => ({ conversations: persistable(conversations) }),
}))

if (typeof window !== 'undefined') window.addEventListener('tatik-demo-reset', () => useChat.getState().reset())

export function useUnreadCount(conversationId?: string) {
  return useChat(({ conversations }) => conversationId
    ? conversations.find(item => item.id === conversationId)?.unread ?? 0
    : totalUnread(conversations))
}

export function chatLabels(language: Language) {
  return language === 'hy' ? {
    back: 'Ընտանիք', write: 'Գրել', group: 'Ընտանիքի խումբ', members: 'անդամ', newMessages: 'նոր',
    demo: 'Ցուցադրական զրույց․ իրական հաղորդագրություն չի ուղարկվում։',
    call: 'Զանգել', readAloud: 'Կարդալ բարձրաձայն', listen: 'Լսել', transcript: 'Տեքստը',
    typing: 'գրում է…', sent: 'Ուղարկված', you: 'Դուք', undo: 'Չեղարկել',
    placeholder: 'Գրեք հաղորդագրություն', send: 'Ուղարկել', quick: 'Արագ պատասխան',
    voice: 'Ձայն', photo: 'Լուսանկար', video: 'Տեսանյութ', sticker: 'Սթիքեր',
    recording: 'Ձայնագրում եմ…', stopRecording: 'Ավարտել', cancel: 'Չեղարկել',
    confirm: { photo: 'Ուղարկե՞մ այս լուսանկարը', video: 'Ուղարկե՞մ այս տեսանյութը', voice: 'Ուղարկե՞մ այս ձայնային հաղորդագրությունը' }, to: 'Ում',
    yes: 'Այո, ուղարկել', no: 'Ոչ', close: 'Փակել', chooseSticker: 'Ընտրեք սթիքեր',
    micOff: 'Խոսափողը հասանելի չէ։ Կարող եք ուղարկել սթիքեր կամ արագ պատասխան։',
    mediaLost: 'Ֆայլը պահված չէ այս ցուցադրությունում։', demoVideo: 'Ցուցադրական տեսանյութ', notFound: 'Զրույցը չգտնվեց։',
    son: 'Որդի', daughter: 'Դուստր', grandson: 'Թոռ',
    voiceDraft: 'Ձեր խոսքով գրված հաղորդագրությունը', edit: 'Փոխել',
    voiceHint: 'Կարող եք նաև ասել Տատիկին՝ «Գրիր Արամին…»',
    noVoice: 'Ձայնով կարդալը այս սարքում դեռ հասանելի չէ։ Տեքստը կարող եք կարդալ էկրանին։ (Կարգավորումներ → Ձայն → Ձայնի ստուգում)',
    unknownNumber: 'Անհայտ համար', suspicious: 'Կասկածելի հաղորդագրություն',
    scamTitle: 'Զգույշ․ սա կարող է խաբեություն լինել', scamAdvice: 'Մի՛ փոխանցեք գումար և մի՛ ասեք ոչ մի կոդ։ Նախ զանգեք հարազատին և ստուգեք։',
    scamSpoken: 'Ուշադրություն․ սա կարող է խաբեություն լինել։ Գումար մի՛ փոխանցեք։', readWarning: 'Կարդալ զգուշացումը',
    whatToDo: 'Ի՞նչ անել', safetyAdvice: 'Մի՛ պատասխանեք այս համարին։ Զանգեք Արամին և ստուգեք՝ արդյոք ամեն ինչ կարգին է։',
    callTrusted: 'Զանգել Արամին՝ ստուգելու', block: 'Արգելափակել համարը',
    blocked: 'Համարն արգելափակվեց (ցուցադրական)։ Այս համարից այլևս հաղորդագրություն չեք ստանա։',
  } : {
    back: 'Семья', write: 'Написать', group: 'Семейная группа', members: 'участника', newMessages: 'новых',
    demo: 'Демонстрационный чат: настоящие сообщения не отправляются.',
    call: 'Позвонить', readAloud: 'Прочитать вслух', listen: 'Слушать', transcript: 'Текст',
    typing: 'печатает…', sent: 'Отправлено', you: 'Вы', undo: 'Отменить',
    placeholder: 'Напишите сообщение', send: 'Отправить', quick: 'Быстрый ответ',
    voice: 'Голос', photo: 'Фото', video: 'Видео', sticker: 'Стикер',
    recording: 'Идёт запись…', stopRecording: 'Готово', cancel: 'Отмена',
    confirm: { photo: 'Отправить это фото?', video: 'Отправить это видео?', voice: 'Отправить это голосовое сообщение?' }, to: 'Кому',
    yes: 'Да, отправить', no: 'Нет', close: 'Закрыть', chooseSticker: 'Выберите стикер',
    micOff: 'Микрофон недоступен. Можно отправить стикер или быстрый ответ.',
    mediaLost: 'Файл не сохранён в этой демонстрации.', demoVideo: 'Демонстрационное видео', notFound: 'Чат не найден.',
    son: 'Сын', daughter: 'Дочь', grandson: 'Внук',
    voiceDraft: 'Сообщение с ваших слов', edit: 'Изменить',
    voiceHint: 'Можно сказать Татик: «Напиши Араму…»',
    noVoice: 'Чтение вслух на этом устройстве пока недоступно. Текст можно прочитать на экране. (Настройки → Голос → Проверка голоса)',
    unknownNumber: 'Неизвестный номер', suspicious: 'Подозрительное сообщение',
    scamTitle: 'Осторожно: это может быть мошенничество', scamAdvice: 'Не переводите деньги и не называйте коды. Сначала позвоните родным и проверьте.',
    scamSpoken: 'Внимание: это может быть мошенничество. Не переводите деньги.', readWarning: 'Прочитать предупреждение',
    whatToDo: 'Что делать?', safetyAdvice: 'Не отвечайте на этот номер. Позвоните Араму и проверьте, всё ли в порядке.',
    callTrusted: 'Позвонить Араму для проверки', block: 'Заблокировать номер',
    blocked: 'Номер заблокирован (демо). Сообщения с этого номера больше не придут.',
  }
}

const contactName = (id: string) => demoFamilyContacts.find(contact => contact.id === id)?.name ?? id
const clock = (iso: string, language: Language) => new Intl.DateTimeFormat(language === 'hy' ? 'hy-AM' : 'ru-RU',
  { timeZone: 'Asia/Yerevan', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
const duration = (seconds = 0) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

type Draft = { kind: Extract<MessageKind, 'photo' | 'video' | 'voice'>; url: string; seconds?: number }

export function FamilyChat({ language, voice, speed, sharing, autoRead }: { language: Language; voice: Voice; speed: Speed; sharing: boolean; autoRead: boolean }) {
  const { id = '' } = useParams()
  const t = chatLabels(language)
  const conversation = useChat(state => state.conversations.find(item => item.id === id))
  const typingSender = useChat(state => state.typing[id])
  const { send, undo, read, block } = useChat()
  const [draft, setDraft] = useState<Draft>()
  const [stickersOpen, setStickersOpen] = useState(false)
  const [viewer, setViewer] = useState<string>()
  const [notice, setNotice] = useState('')
  const [recordingSeconds, setRecordingSeconds] = useState<number>()
  const [, setTick] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()
  const [voiceDraft, setVoiceDraft] = useState<string>()
  const textInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const incoming = (location.state as { voiceDraft?: string } | null)?.voiceDraft
    if (incoming === undefined) return
    setVoiceDraft(incoming || undefined)
    navigate(location.pathname, { replace: true, state: null })
  }, [location.key])
  const end = useRef<HTMLLIElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const recorder = useRef<MediaRecorder>()
  const stream = useRef<MediaStream>()
  const chunks = useRef<Blob[]>([])
  const keepRecording = useRef(true)

  const messageCount = conversation?.messages.length ?? 0
  const nameOf = (sender: string) => conversation?.stranger && sender === conversation.id ? conversation.stranger.phone : contactName(sender)
  // New incoming messages: check for scams and, if enabled, read them aloud once.
  const seen = useRef<{ id: string; ids: Set<string> }>()
  useEffect(() => {
    if (!conversation) return
    const incoming = conversation.messages.filter(message => message.from !== 'me')
    if (seen.current?.id !== id) {
      const unread = conversation.unread > 0 ? incoming.slice(-conversation.unread) : []
      seen.current = { id, ids: new Set(incoming.filter(message => !unread.includes(message)).map(message => message.id)) }
    }
    const fresh = incoming.filter(message => !seen.current!.ids.has(message.id))
    if (!fresh.length) return
    fresh.forEach(message => seen.current!.ids.add(message.id))
    const risky = fresh.some(message => checkMessage(message, conversation, language)?.suspicious)
    if (risky) void publishFamilyEvent('scam-alert', sharing)
    if (autoRead) void sayText((risky ? t.scamSpoken + ' ' : '') + speechForMessages(fresh, language, nameOf), language, voice, speed)
      .then(ok => { if (!ok) setNotice(t.noVoice) })
  }, [id, messageCount])
  useEffect(() => { if (conversation?.unread) read(id) }, [id, conversation?.unread, read])
  useEffect(() => { end.current?.scrollIntoView({ block: 'center' }) }, [messageCount, typingSender, draft, voiceDraft])
  const lastMine = conversation?.messages.at(-1)?.from === 'me' ? conversation.messages.at(-1) : undefined
  const undoLeft = lastMine ? undoSecondsLeft(lastMine) : 0
  useEffect(() => {
    if (!undoLeft && recordingSeconds === undefined) return
    const timer = window.setInterval(() => {
      setTick(value => value + 1)
      setRecordingSeconds(value => value === undefined ? value : value + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [undoLeft, recordingSeconds === undefined])
  useEffect(() => () => { stream.current?.getTracks().forEach(track => track.stop()) }, [])
  useEffect(() => { if (recordingSeconds !== undefined && recordingSeconds >= 60) stopRecording(true) }, [recordingSeconds])

  if (!conversation) return <section className="panel"><p>{t.notFound}</p><Link className="settings-link" to="/elder/family">{t.back}</Link></section>

  const title = conversation.group ? t.group : nameOf(conversation.id)
  const contact = demoFamilyContacts.find(item => item.id === conversation.id)
  const relation = contact?.relationship === 'son' ? t.son : contact?.relationship === 'daughter' ? t.daughter : t.grandson
  const say = (text: string) => { if (text) void sayText(text, language, voice, speed).then(ok => { if (!ok) setNotice(t.noVoice) }) }

  function sendMessage(extra: Partial<ChatMessage> & { kind: MessageKind }) {
    send(id, { id: newId(), from: 'me', createdAt: new Date().toISOString(), ...extra })
    setStickersOpen(false)
    setNotice('')
  }

  function submitText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const text = String(new FormData(form).get('chat-text') ?? '').trim()
    if (!text) return
    sendMessage({ kind: 'text', text })
    form.reset()
  }

  function pickFile(kind: 'photo' | 'video', files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    setDraft({ kind, url: URL.createObjectURL(file) })
  }

  async function startRecording() {
    setNotice('')
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false })
      stream.current = media
      chunks.current = []
      keepRecording.current = true
      const next = new MediaRecorder(media)
      recorder.current = next
      const started = Date.now()
      next.ondataavailable = event => { if (event.data.size) chunks.current.push(event.data) }
      next.onstop = () => {
        media.getTracks().forEach(track => track.stop())
        stream.current = undefined
        const blob = new Blob(chunks.current, { type: next.mimeType || 'audio/webm' })
        if (keepRecording.current && blob.size) setDraft({ kind: 'voice', url: URL.createObjectURL(blob), seconds: (Date.now() - started) / 1000 })
      }
      next.start()
      setRecordingSeconds(0)
    } catch {
      setNotice(t.micOff)
    }
  }

  function stopRecording(keep: boolean) {
    keepRecording.current = keep
    if (recorder.current?.state === 'recording') recorder.current.stop()
    setRecordingSeconds(undefined)
  }

  function confirmDraft(yes: boolean) {
    if (!draft) return
    if (yes) sendMessage({ kind: draft.kind, media: draft.url, seconds: draft.seconds })
    if (yes && draft.kind === 'voice') void publishFamilyEvent('voice-message', sharing)
    if (!yes) URL.revokeObjectURL(draft.url)
    setDraft(undefined)
  }

  function bubble(message: ChatMessage) {
    const mine = message.from === 'me'
    const text = messageText(message, language)
    const caption = (message.kind === 'photo' || message.kind === 'video') && text ? <p className="chat-text">{text}</p> : null
    const posterVideo = message.kind === 'video' && message.media?.startsWith('data:image')
    const risk = checkMessage(message, conversation!, language)
    const risky = Boolean(risk?.suspicious)
    return <li key={message.id} className={'chat-row ' + (mine ? 'mine' : 'theirs')}>
      {!mine && <Avatar id={message.from} className="chat-avatar" />}
      <div className={'chat-bubble kind-' + message.kind + (risky ? ' chat-risky' : '')}>
        {!mine && conversation!.group && <p className="chat-sender">{nameOf(message.from)}</p>}
        {message.kind === 'text' && <p className="chat-text">{text}</p>}
        {message.kind === 'sticker' && message.sticker && <p className="chat-sticker" role="img" aria-label={text}>
          <span aria-hidden="true">{stickers[message.sticker].emoji}</span><strong>{text}</strong></p>}
        {message.kind === 'photo' && message.media && <button type="button" className="chat-media" onClick={() => setViewer(message.media)}>
          <img src={message.media} alt={text || t.photo} /></button>}
        {message.kind === 'video' && message.media && (posterVideo
          ? <button type="button" className="chat-media chat-video-poster" onClick={() => { setNotice(t.demoVideo); say(text) }}>
              <img src={message.media} alt={text || t.video} /><span className="chat-play"><Play aria-hidden="true" />{duration(message.seconds)}</span></button>
          : <video className="chat-video" src={message.media} controls playsInline />)}
        {message.kind === 'voice' && (message.media
          ? <audio className="chat-audio" src={message.media} controls aria-label={t.voice} />
          : !message.mediaLost && <button type="button" className="chat-voice-play" onClick={() => say(text)}>
              <Play aria-hidden="true" />{t.listen} · {duration(message.seconds)}</button>)}
        {message.kind === 'voice' && !message.media && text && <p className="chat-transcript"><strong>{t.transcript}՝</strong> {text}</p>}
        {message.mediaLost && <p className="chat-lost">{t.mediaLost}</p>}
        {caption}
        <p className="chat-meta"><time dateTime={message.createdAt}>{clock(message.createdAt, language)}</time>
          {mine && <span><Check aria-hidden="true" size={18} />{t.sent}</span>}</p>
        {risky && <div className="chat-scam" role="alert">
          <p className="chat-scam-title"><AlertTriangle aria-hidden="true" />{t.scamTitle}</p>
          <ul>{risk!.signals.map(signal => <li key={signal}>{scamReasons[signal][language]}</li>)}</ul>
          <p>{t.scamAdvice}</p>
          <button type="button" className="chat-read" onClick={() => say(t.scamSpoken + ' ' + text)}><Volume2 aria-hidden="true" />{t.readWarning}</button>
        </div>}
        {!mine && !risky && text && message.kind !== 'voice' && message.kind !== 'sticker' && <button type="button" className="chat-read" onClick={() => say(text)}>
          <Volume2 aria-hidden="true" />{t.readAloud}</button>}
        {mine && message.id === lastMine?.id && undoLeft > 0 && <button type="button" className="chat-undo" onClick={() => undo(id, message.id)}>
          {t.undo} · {undoLeft}</button>}
      </div>
    </li>
  }

  return <section className="chat-screen" aria-label={title}>
    <div className="chat-header">
      <Link className="chat-back" to="/elder/family"><ArrowLeft aria-hidden="true" />{t.back}</Link>
      <div className="chat-title">
        <Avatar id={conversation.id} />
        <div><h1>{title}</h1><p>{conversation.group ? `${conversation.members.length} ${t.members}` : conversation.stranger ? t.unknownNumber : relation}</p></div>
        {!conversation.group && !conversation.stranger && <Link className="chat-call" to={'/elder/family?call=' + conversation.id} aria-label={`${t.call}: ${title}`}><Phone aria-hidden="true" /></Link>}
      </div>
      <p className="chat-demo-note">{t.demo}</p>
    </div>

    <ol className="chat-messages" aria-live="polite">
      {conversation.messages.map(bubble)}
      {typingSender && <li className="chat-row theirs"><p className="chat-typing">{nameOf(typingSender)} {t.typing}</p></li>}
      <li ref={end} aria-hidden="true" />
    </ol>

    {notice && <p className="chat-notice" role="status">{notice}</p>}

    {conversation.stranger ? (conversation.blocked
      ? <div className="fam-card fam-success" role="status">
          <p className="fam-notice-text"><ShieldCheck aria-hidden="true" /><span>{t.blocked}</span></p>
          <Link className="fam-btn fam-secondary" to="/elder/family"><ArrowLeft aria-hidden="true" />{t.back}</Link>
        </div>
      : <div className="fam-card fam-notice chat-safety">
          <h2 className="fam-heading"><ShieldAlert aria-hidden="true" />{t.whatToDo}</h2>
          <p>{t.safetyAdvice}</p>
          <Link className="fam-btn fam-primary" to="/elder/family?call=aram"><Phone aria-hidden="true" />{t.callTrusted}</Link>
          <button type="button" className="fam-btn fam-secondary" onClick={() => block(id)}><ShieldX aria-hidden="true" />{t.block}</button>
        </div>)
    : voiceDraft ? <div className="voice-draft" role="dialog" aria-label={t.voiceDraft}>
      <h2><Mic aria-hidden="true" />{t.voiceDraft}</h2>
      <blockquote>{voiceDraft}</blockquote>
      <p>{t.to}{language === 'hy' ? '՝' : ':'} {title}</p>
      <div className="confirm-actions">
        <button className="yes-button" type="button" onClick={() => { sendMessage({ kind: 'text', text: voiceDraft }); setVoiceDraft(undefined) }}><Send aria-hidden="true" />{t.yes}</button>
        <button type="button" onClick={() => { const text = voiceDraft; setVoiceDraft(undefined); window.setTimeout(() => { if (textInput.current) { textInput.current.value = text; textInput.current.focus() } }) }}><Pencil aria-hidden="true" />{t.edit}</button>
        <button className="no-button" type="button" onClick={() => setVoiceDraft(undefined)}>{t.no}</button>
      </div>
    </div> : draft ? <div className="chat-confirm" role="dialog" aria-label={t.confirm[draft.kind]}>
      <p><strong>{t.confirm[draft.kind]}</strong></p><p>{t.to}{language === 'hy' ? '՝' : ':'} {title}</p>
      {draft.kind === 'photo' && <img src={draft.url} alt={t.photo} />}
      {draft.kind === 'video' && <video src={draft.url} controls playsInline />}
      {draft.kind === 'voice' && <audio src={draft.url} controls />}
      <div className="confirm-actions">
        <button className="yes-button" type="button" onClick={() => confirmDraft(true)}><Send aria-hidden="true" />{t.yes}</button>
        <button className="no-button" type="button" onClick={() => confirmDraft(false)}>{t.no}</button>
      </div>
    </div> : recordingSeconds !== undefined ? <div className="chat-recording" role="status">
      <p><span className="chat-rec-dot" aria-hidden="true" />{t.recording} {duration(recordingSeconds)}</p>
      <div className="confirm-actions">
        <button className="yes-button" type="button" onClick={() => stopRecording(true)}><Square aria-hidden="true" />{t.stopRecording}</button>
        <button className="no-button" type="button" onClick={() => stopRecording(false)}>{t.cancel}</button>
      </div>
    </div> : stickersOpen ? <div className="chat-sticker-picker">
      <h2>{t.chooseSticker}</h2>
      <div className="chat-sticker-grid">{stickerIds.map(sticker => <button key={sticker} type="button" onClick={() => sendMessage({ kind: 'sticker', sticker })}>
        <span aria-hidden="true">{stickers[sticker].emoji}</span>{stickerLabel(sticker, language)}</button>)}</div>
      <button type="button" className="no-button chat-close" onClick={() => setStickersOpen(false)}><X aria-hidden="true" />{t.close}</button>
    </div> : <div className="chat-composer">
      <h2 className="chat-quick-title">{t.quick}</h2>
      <div className="chat-quick">{quickReplies.map(phrase => <button key={phrase} type="button" onClick={() => sendMessage({ kind: 'text', phrase })}>
        {phraseText(phrase, language)}</button>)}</div>
      <div className="chat-actions">
        <button type="button" onClick={() => void startRecording()}><Mic aria-hidden="true" />{t.voice}</button>
        <button type="button" onClick={() => photoInput.current?.click()}><Camera aria-hidden="true" />{t.photo}</button>
        <button type="button" onClick={() => videoInput.current?.click()}><Video aria-hidden="true" />{t.video}</button>
        <button type="button" onClick={() => setStickersOpen(true)}><Smile aria-hidden="true" />{t.sticker}</button>
      </div>
      <input ref={photoInput} type="file" accept="image/*" hidden onChange={event => { pickFile('photo', event.target.files); event.target.value = '' }} />
      <input ref={videoInput} type="file" accept="video/*" hidden onChange={event => { pickFile('video', event.target.files); event.target.value = '' }} />
      <form className="chat-text-form" onSubmit={submitText}>
        <label className="visually-hidden" htmlFor="chat-text">{t.placeholder}</label>
        <input ref={textInput} id="chat-text" name="chat-text" placeholder={t.placeholder} autoComplete="off" />
        <button className="yes-button" type="submit" aria-label={t.send}><Send aria-hidden="true" /></button>
      </form>
      <p className="voice-hint"><Mic aria-hidden="true" size={20} />{t.voiceHint}</p>
    </div>}

    {viewer && <div className="chat-viewer" role="dialog" aria-label={t.photo}>
      <img src={viewer} alt={t.photo} />
      <button type="button" onClick={() => setViewer(undefined)}><X aria-hidden="true" />{t.close}</button>
    </div>}
  </section>
}
