import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cake, CheckCircle2, Heart, Phone, Star } from 'lucide-react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoFamilyContacts, type FamilyContact } from '../../../shared/data/family'
import { chatUndoSeconds, familyGroupId, type ChatMessage, type Language } from '../../../shared/chat/chat'
import {
  checkinStorageKey, defaultFavourites, demoBirthdays, favouritesStorageKey, maxFavourites, toggleFavourite,
  upcomingBirthdays, withCheckinDay,
} from '../../../shared/chat/family-tools'
import { yerevanClock } from '../../../shared/care/reminders'
import { publishFamilyEvent } from '../services/familySync'
import { useChat } from './FamilyChat'

const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
const nameOf = (id: string) => demoFamilyContacts.find(contact => contact.id === id)?.name ?? id

export function toolLabels(language: Language) {
  return language === 'hy' ? {
    speedCall: 'Արագ զանգ', pin: 'Արագ զանգ', pinned: 'Արագ զանգում է', full: `Կարող եք ընտրել առավելագույնը ${maxFavourites} մարդ։ Նախ հանեք մեկին։`,
    noFavourites: 'Ընտրեք մինչև 2 մարդ՝ աստղիկով, և նրանք կհայտնվեն այստեղ։',
    fine: 'Ես լավ եմ ❤️', fineHint: 'Մեկ սեղմումով ասեք ամբողջ ընտանիքին', fineDone: 'Այսօր ընտանիքը գիտի, որ լավ եք',
    fineSent: 'Ուղարկվեց ընտանիքի խմբին', undo: 'Չեղարկել',
    birthdayToday: (name: string) => `Այսօր ${name}ի ծննդյան օրն է`,
    birthdayTomorrow: (name: string) => `Վաղը ${name}ի ծննդյան օրն է`,
    birthdayIn: (name: string, days: number) => `${days} օրից ${name}ի ծննդյան օրն է`,
    greet: 'Շնորհավորել 🎂', greeted: 'Շնորհավորել եք ✓', openChat: 'Բացել զրույցը',
  } : {
    speedCall: 'Быстрый звонок', pin: 'Быстрый звонок', pinned: 'В быстром звонке', full: `Можно выбрать не больше ${maxFavourites} человек. Сначала уберите одного.`,
    noFavourites: 'Отметьте звёздочкой до 2 человек, и они появятся здесь.',
    fine: 'У меня всё хорошо ❤️', fineHint: 'Одним нажатием сообщить всей семье', fineDone: 'Сегодня семья знает, что у вас всё хорошо',
    fineSent: 'Отправлено в семейную группу', undo: 'Отменить',
    birthdayToday: (name: string) => `Сегодня день рождения: ${name}`,
    birthdayTomorrow: (name: string) => `Завтра день рождения: ${name}`,
    birthdayIn: (name: string, days: number) => `Через ${days} дн. день рождения: ${name}`,
    greet: 'Поздравить 🎂', greeted: 'Вы поздравили ✓', openChat: 'Открыть чат',
  }
}

/* ---------- Favourites ---------- */

type FavouriteState = { favourites: string[]; toggle: (id: string) => boolean }
export const useFavourites = create<FavouriteState>()(persist((set, get) => ({
  favourites: defaultFavourites,
  toggle: (id) => {
    const result = toggleFavourite(get().favourites, id)
    set({ favourites: result.favourites })
    return !result.full
  },
}), { name: favouritesStorageKey }))

export function SpeedCall({ language, onCall }: { language: Language; onCall: (contact: FamilyContact) => void }) {
  const t = toolLabels(language)
  const favourites = useFavourites(state => state.favourites)
  const people = favourites.map(id => demoFamilyContacts.find(contact => contact.id === id)).filter(Boolean) as FamilyContact[]
  return <section className="speed-call" aria-label={t.speedCall}>
    <h2><Star aria-hidden="true" />{t.speedCall}</h2>
    {people.length === 0 ? <p>{t.noFavourites}</p> : <div className="speed-call-grid">
      {people.map(contact => <button key={contact.id} type="button" className="speed-call-button" onClick={() => onCall(contact)}>
        <span className="contact-avatar speed-avatar" aria-hidden="true">{contact.initials}</span>
        <strong>{contact.name}</strong>
        <span className="speed-call-action"><Phone aria-hidden="true" />{language === 'hy' ? 'Զանգել' : 'Позвонить'}</span>
      </button>)}
    </div>}
  </section>
}

export function FavouriteToggle({ contact, language, onFull }: { contact: FamilyContact; language: Language; onFull: () => void }) {
  const t = toolLabels(language)
  const pinned = useFavourites(state => state.favourites.includes(contact.id))
  const toggle = useFavourites(state => state.toggle)
  return <button type="button" className={'favourite-toggle' + (pinned ? ' pinned' : '')} aria-pressed={pinned}
    onClick={() => { if (!toggle(contact.id)) onFull() }}>
    <Star aria-hidden="true" fill={pinned ? 'currentColor' : 'none'} />{pinned ? t.pinned : t.pin}
  </button>
}

/* ---------- "I'm fine" ---------- */

function loadDays(): string[] {
  try { const value = JSON.parse(localStorage.getItem(checkinStorageKey) || '[]'); return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [] } catch { return [] }
}

export function FineButton({ language, sharing }: { language: Language; sharing: boolean }) {
  const t = toolLabels(language)
  const send = useChat(state => state.send)
  const undo = useChat(state => state.undo)
  const today = yerevanClock().day
  const [done, setDone] = useState(() => loadDays().includes(today))
  const [sent, setSent] = useState<{ id: string; at: number; newDay: boolean }>()
  const [, setTick] = useState(0)
  const left = sent ? Math.max(0, chatUndoSeconds - Math.floor((Date.now() - sent.at) / 1000)) : 0
  useEffect(() => {
    if (!left) return
    const timer = window.setTimeout(() => setTick(value => value + 1), 1000)
    return () => window.clearTimeout(timer)
  })

  function sayFine() {
    const message: ChatMessage = { id: newId(), from: 'me', kind: 'text', phrase: 'quick-fine', createdAt: new Date().toISOString() }
    send(familyGroupId, message)
    const days = loadDays()
    localStorage.setItem(checkinStorageKey, JSON.stringify(withCheckinDay(days, today)))
    void publishFamilyEvent('check-in', sharing)
    setSent({ id: message.id, at: Date.now(), newDay: !days.includes(today) })
    setDone(true)
  }

  function undoFine() {
    if (!sent) return
    undo(familyGroupId, sent.id)
    if (sent.newDay) localStorage.setItem(checkinStorageKey, JSON.stringify(loadDays().filter(day => day !== today)))
    setDone(!sent.newDay)
    setSent(undefined)
  }

  if (left > 0) return <section className="fine-card fine-done" role="status">
    <p><CheckCircle2 aria-hidden="true" />{t.fineSent}</p>
    <button type="button" className="chat-undo" onClick={undoFine}>{t.undo} · {left}</button>
  </section>
  if (done) return <section className="fine-card fine-done" role="status"><p><CheckCircle2 aria-hidden="true" />{t.fineDone}</p></section>
  return <button type="button" className="fine-card fine-button" onClick={sayFine}>
    <Heart aria-hidden="true" /><span><strong>{t.fine}</strong><small>{t.fineHint}</small></span>
  </button>
}

/* ---------- Birthdays ---------- */

export function BirthdayCard({ language }: { language: Language }) {
  const t = toolLabels(language)
  const navigate = useNavigate()
  const send = useChat(state => state.send)
  const conversations = useChat(state => state.conversations)
  const next = upcomingBirthdays(demoBirthdays())[0]
  if (!next) return null
  const name = nameOf(next.contactId)
  const weekAgo = Date.now() - 7 * 86_400_000
  const greeted = conversations.find(item => item.id === next.contactId)?.messages
    .some(message => message.from === 'me' && message.phrase === 'greet-birthday' && Date.parse(message.createdAt) > weekAgo)
  const title = next.daysAway === 0 ? t.birthdayToday(name) : next.daysAway === 1 ? t.birthdayTomorrow(name) : t.birthdayIn(name, next.daysAway)
  const openChat = () => navigate('/elder/family/chat/' + next.contactId)

  function greet() {
    send(next.contactId, { id: newId(), from: 'me', kind: 'text', phrase: 'greet-birthday', createdAt: new Date().toISOString() })
    openChat()
  }

  return <section className="birthday-card">
    <p className="birthday-title"><Cake aria-hidden="true" /><strong>{title}</strong></p>
    {greeted
      ? <button type="button" className="no-button" onClick={openChat}>{t.greeted} · {t.openChat}</button>
      : <button type="button" className="yes-button" onClick={greet}>{t.greet}</button>}
  </section>
}
