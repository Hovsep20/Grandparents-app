import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cake, Camera, Check, CheckCircle2, Heart, Pencil, Phone, Star, Trash2 } from 'lucide-react'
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
import { Avatar, resizePhoto, usePhotos } from './FamilyAvatar'

const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
const nameOf = (id: string) => demoFamilyContacts.find(contact => contact.id === id)?.name ?? id

export function toolLabels(language: Language) {
  return language === 'hy' ? {
    speedCall: 'Արագ զանգ', reminders: 'Հիշեցումներ', howAreYou: 'Ինչպե՞ս եք այսօր', chats: 'Զրույցներ',
    call: 'Զանգել', callBack: 'Հետ զանգել', edit: 'Փոխել', done: 'Պատրաստ է',
    chooseHint: `Ընտրեք մինչև ${maxFavourites} մարդ արագ զանգի համար և դրեք նրանց նկարները։`, chosen: 'Ընտրված է', choose: 'Ընտրել',
    photo: 'Դնել նկար', changePhoto: 'Փոխել նկարը', removePhoto: 'Հանել նկարը', photoError: 'Նկարը չհաջողվեց բացել։ Փորձեք ուրիշը։',
    full: `Կարող եք ընտրել առավելագույնը ${maxFavourites} մարդ։ Նախ հանեք մեկին։`,
    noFavourites: 'Արագ զանգի համար դեռ ոչ ոք ընտրված չէ։',
    fine: 'Ես լավ եմ ❤️', fineHint: 'Մեկ սեղմումով ասեք ամբողջ ընտանիքին', fineDone: 'Այսօր ընտանիքը գիտի, որ լավ եք',
    fineSent: 'Ուղարկվեց ընտանիքի խմբին', undo: 'Չեղարկել',
    birthdayToday: (name: string) => `Այսօր ${name}ի ծննդյան օրն է`,
    birthdayTomorrow: (name: string) => `Վաղը ${name}ի ծննդյան օրն է`,
    birthdayIn: (name: string, days: number) => `${days} օրից ${name}ի ծննդյան օրն է`,
    greet: 'Շնորհավորել', greeted: 'Շնորհավորել եք', openChat: 'Բացել զրույցը',
  } : {
    speedCall: 'Быстрый звонок', reminders: 'Напоминания', howAreYou: 'Как вы сегодня?', chats: 'Чаты',
    call: 'Позвонить', callBack: 'Перезвонить', edit: 'Изменить', done: 'Готово',
    chooseHint: `Выберите до ${maxFavourites} человек для быстрого звонка и поставьте их фото.`, chosen: 'Выбран', choose: 'Выбрать',
    photo: 'Поставить фото', changePhoto: 'Сменить фото', removePhoto: 'Убрать фото', photoError: 'Не удалось открыть фото. Попробуйте другое.',
    full: `Можно выбрать не больше ${maxFavourites} человек. Сначала уберите одного.`,
    noFavourites: 'Для быстрого звонка пока никто не выбран.',
    fine: 'У меня всё хорошо ❤️', fineHint: 'Одним нажатием сообщить всей семье', fineDone: 'Сегодня семья знает, что у вас всё хорошо',
    fineSent: 'Отправлено в семейную группу', undo: 'Отменить',
    birthdayToday: (name: string) => `Сегодня день рождения: ${name}`,
    birthdayTomorrow: (name: string) => `Завтра день рождения: ${name}`,
    birthdayIn: (name: string, days: number) => `Через ${days} дн. день рождения: ${name}`,
    greet: 'Поздравить', greeted: 'Вы поздравили', openChat: 'Открыть чат',
  }
}

/* ---------- Speed call ---------- */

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
  const { favourites, toggle } = useFavourites()
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState('')
  const { photos, setPhoto, removePhoto } = usePhotos()
  const fileInput = useRef<HTMLInputElement>(null)
  const photoFor = useRef('')
  const people = favourites.map(id => demoFamilyContacts.find(contact => contact.id === id)).filter(Boolean) as FamilyContact[]

  return <section className="fam-section" aria-labelledby="fam-speed">
    <div className="fam-heading-row">
      <h2 className="fam-heading" id="fam-speed"><Star aria-hidden="true" />{t.speedCall}</h2>
      {!editing && <button type="button" className="fam-btn fam-secondary fam-small" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />{t.edit}</button>}
    </div>
    {editing ? <div className="fam-list">
      <p>{t.chooseHint}</p>
      {demoFamilyContacts.map(contact => {
        const chosen = favourites.includes(contact.id)
        const ownPhoto = Boolean(photos[contact.id])
        return <article key={contact.id} className={'fam-card fam-person' + (chosen ? ' fam-chosen' : '')}>
          <div className="fam-person-info"><Avatar id={contact.id} /><span className="fam-person-text"><strong>{contact.name}</strong></span></div>
          <div className="fam-actions">
            <button type="button" aria-pressed={chosen} className={'fam-btn ' + (chosen ? 'fam-primary' : 'fam-secondary')}
              onClick={() => setNotice(toggle(contact.id) ? '' : t.full)}>
              <Star aria-hidden="true" fill={chosen ? 'currentColor' : 'none'} />{chosen ? t.chosen : t.choose}
            </button>
            <button type="button" className="fam-btn fam-secondary" onClick={() => { photoFor.current = contact.id; fileInput.current?.click() }}>
              <Camera aria-hidden="true" />{ownPhoto ? t.changePhoto : t.photo}
            </button>
            {ownPhoto && <button type="button" className="fam-btn fam-secondary fam-span" onClick={() => removePhoto(contact.id)}>
              <Trash2 aria-hidden="true" />{t.removePhoto}</button>}
          </div>
        </article>
      })}
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) resizePhoto(file).then(url => { setPhoto(photoFor.current, url); setNotice('') }).catch(() => setNotice(t.photoError))
      }} />
      {notice && <p className="fam-card fam-attention" role="status">{notice}</p>}
      <button type="button" className="fam-btn fam-primary" onClick={() => { setEditing(false); setNotice('') }}><Check aria-hidden="true" />{t.done}</button>
    </div> : people.length === 0 ? <p className="fam-card">{t.noFavourites}</p> : <div className="fam-speed-grid">
      {people.map(contact => <button key={contact.id} type="button" className="fam-card fam-speed-tile"
        aria-label={`${t.call}: ${contact.name}`} onClick={() => onCall(contact)}>
        <Avatar id={contact.id} className="fam-avatar-large" />
        <strong>{contact.name}</strong>
        <span className="fam-btn fam-primary fam-pill"><Phone aria-hidden="true" />{t.call}</span>
      </button>)}
    </div>}
  </section>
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

  return <section className="fam-section" aria-labelledby="fam-fine">
    <h2 className="fam-heading" id="fam-fine"><Heart aria-hidden="true" />{t.howAreYou}</h2>
    {left > 0 ? <div className="fam-card fam-success" role="status">
      <p className="fam-notice-text"><CheckCircle2 aria-hidden="true" /><span>{t.fineSent}</span></p>
      <button type="button" className="fam-btn fam-secondary" onClick={undoFine}>{t.undo} · {left}</button>
    </div> : done ? <p className="fam-card fam-success fam-notice-text" role="status"><CheckCircle2 aria-hidden="true" /><span>{t.fineDone}</span></p>
      : <button type="button" className="fam-btn fam-primary fam-big" onClick={sayFine}>
        <span><strong>{t.fine}</strong><small>{t.fineHint}</small></span>
      </button>}
  </section>
}

/* ---------- Birthdays ---------- */

export function BirthdayNotice({ language }: { language: Language }) {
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

  return <article className={'fam-card fam-notice' + (greeted ? ' fam-success' : '')}>
    <p className="fam-notice-text">{greeted ? <CheckCircle2 aria-hidden="true" /> : <Cake aria-hidden="true" />}
      <span>{title}{greeted && <> · {t.greeted}</>}</span></p>
    {greeted
      ? <button type="button" className="fam-btn fam-secondary" onClick={openChat}>{t.openChat}</button>
      : <button type="button" className="fam-btn fam-primary" onClick={greet}><Cake aria-hidden="true" />{t.greet}</button>}
  </article>
}
