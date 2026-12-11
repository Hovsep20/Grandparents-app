import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Bell, ChevronRight, MessageCircle, Phone, PhoneMissed, PhoneOff, Video } from 'lucide-react'
import { checkMessage, familyGroupId } from '../../../shared/chat/chat'
import { contactLocalTime, demoFamilyContacts, type FamilyContact } from '../../../shared/data/family'
import { publishFamilyEvent } from '../services/familySync'
import { chatLabels, useChat } from './FamilyChat'
import { BirthdayNotice, FineButton, SpeedCall, toolLabels } from './FamilyTools'
import { Avatar } from './FamilyAvatar'

type Labels = {
  family: string; familyMissed: string; familyCall: string; familyEnd: string; familyCameraOff: string;
  familyCalling: string; familySon: string; familyDaughter: string; familyGrandson: string;
}

export function FamilyCalls({ labels, language, sharing }: { labels: Labels; language: 'hy' | 'ru'; sharing: boolean }) {
  const [activeContact, setActiveContact] = useState<FamilyContact>()
  const [cameraUnavailable, setCameraUnavailable] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const callStream = useRef<MediaStream>()
  const [searchParams, setSearchParams] = useSearchParams()
  const chats = useChat(state => state.conversations)
  const chat = chatLabels(language)
  const tools = toolLabels(language)
  const unread = (id: string) => chats.find(item => item.id === id)?.unread ?? 0
  const badge = (id: string) => unread(id) > 0
    && <span className="unread-badge" aria-label={`${unread(id)} ${chat.newMessages}`}>{unread(id)}</span>

  useEffect(() => () => { callStream.current?.getTracks().forEach(track => track.stop()) }, [])
  useEffect(() => {
    const requested = demoFamilyContacts.find(contact => contact.id === searchParams.get('call'))
    if (!requested) return
    setSearchParams({}, { replace: true })
    void startCall(requested)
  }, [searchParams])

  async function startCall(contact: FamilyContact) {
    callStream.current?.getTracks().forEach(track => track.stop())
    setCameraUnavailable(false)
    setActiveContact(contact)
    window.scrollTo(0, 0)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      callStream.current = stream
      if (video.current) video.current.srcObject = stream
    } catch {
      setCameraUnavailable(true)
    }
  }

  function endCall() {
    callStream.current?.getTracks().forEach(track => track.stop())
    callStream.current = undefined
    setActiveContact(undefined)
    void publishFamilyEvent('call', sharing)
  }

  const relationship = (contact: FamilyContact) => contact.relationship === 'son'
    ? labels.familySon : contact.relationship === 'daughter' ? labels.familyDaughter : labels.familyGrandson

  if (activeContact) return <section className="family-call-screen" aria-label={labels.familyCall}>
    <div className="call-remote" aria-live="polite">
      <Avatar id={activeContact.id} className="call-avatar" />
      <h1>{activeContact.name}</h1><p>{labels.familyCalling}</p>
    </div>
    <div className="camera-preview">
      <video ref={video} autoPlay playsInline muted aria-label={labels.familyCall} />
      {cameraUnavailable && <p role="status">{labels.familyCameraOff}</p>}
      {!cameraUnavailable && !callStream.current && <Video aria-hidden="true" />}
    </div>
    <button className="end-call" type="button" onClick={endCall}><PhoneOff aria-hidden="true" />{labels.familyEnd}</button>
  </section>

  const aram = demoFamilyContacts.find(contact => contact.id === 'aram')!
  const strangers = chats.filter(item => item.stranger && !item.blocked)

  return <section className="fam">
    <h1>{labels.family}</h1>

    <SpeedCall language={language} onCall={contact => void startCall(contact)} />

    <section className="fam-section" aria-labelledby="fam-today">
      <h2 className="fam-heading" id="fam-today"><Bell aria-hidden="true" />{tools.reminders}</h2>
      <div className="fam-list">
        <article className="fam-card fam-notice">
          <p className="fam-notice-text"><PhoneMissed aria-hidden="true" /><span>{labels.familyMissed}</span></p>
          <button type="button" className="fam-btn fam-primary" onClick={() => void startCall(aram)}><Phone aria-hidden="true" />{tools.callBack}</button>
        </article>
        <BirthdayNotice language={language} />
      </div>
    </section>

    <FineButton language={language} sharing={sharing} />

    <section className="fam-section" aria-labelledby="fam-chats">
      <h2 className="fam-heading" id="fam-chats"><MessageCircle aria-hidden="true" />{tools.chats}</h2>
      <div className="fam-list">
        {strangers.map(item => {
          const last = item.messages.at(-1)
          const risky = last ? checkMessage(last, item, language)?.suspicious : false
          return <Link key={item.id} className="fam-card fam-row fam-stranger" to={'/elder/family/chat/' + item.id}>
            <Avatar id={item.id} />
            <span className="fam-person-text"><strong>{item.stranger!.phone}</strong>
              <span>{risky ? <><AlertTriangle aria-hidden="true" size={18} /> {chat.suspicious}</> : chat.unknownNumber}</span></span>
            {badge(item.id)}
            <ChevronRight aria-hidden="true" className="fam-chevron" />
          </Link>
        })}
        <Link className="fam-card fam-row" to={'/elder/family/chat/' + familyGroupId}>
          <Avatar id={familyGroupId} />
          <span className="fam-person-text"><strong>{chat.group}</strong><span>{demoFamilyContacts.map(contact => contact.name).join(', ')}</span></span>
          {badge(familyGroupId)}
          <ChevronRight aria-hidden="true" className="fam-chevron" />
        </Link>
        {demoFamilyContacts.map(contact => <article className="fam-card fam-person" key={contact.id}>
          <div className="fam-person-info">
            <Avatar id={contact.id} />
            <span className="fam-person-text"><strong>{contact.name}</strong>
              <span>{relationship(contact)} · {contact.city} · {contactLocalTime(contact, language)}</span></span>
          </div>
          <div className="fam-actions">
            <button className="fam-btn fam-primary" type="button" aria-label={`${labels.familyCall}: ${contact.name}`} onClick={() => void startCall(contact)}>
              <Phone aria-hidden="true" />{labels.familyCall}
            </button>
            <Link className="fam-btn fam-secondary" to={'/elder/family/chat/' + contact.id} aria-label={`${chat.write}: ${contact.name}`}>
              <MessageCircle aria-hidden="true" />{chat.write}{badge(contact.id)}
            </Link>
          </div>
        </article>)}
      </div>
    </section>
  </section>
}
