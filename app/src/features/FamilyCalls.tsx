import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MessageCircle, Mic, Phone, PhoneOff, Users, Video, Volume2 } from 'lucide-react'
import { familyGroupId } from '../../../shared/chat/chat'
import { chatLabels, useChat } from './FamilyChat'
import { BirthdayCard, FavouriteToggle, FineButton, SpeedCall, toolLabels } from './FamilyTools'
import { contactLocalTime, demoFamilyContacts, type FamilyContact } from '../../../shared/data/family'
import { publishFamilyEvent } from '../services/familySync'

type Labels = {
  family: string; familyMissed: string; familyCall: string; familyEnd: string; familyCameraOff: string;
  familyCalling: string; familyRecord: string; familyStopRecord: string; familyListen: string;
  familyConfirmMessage: string; yes: string; no: string; familySent: string; cancel: string;
  familySon: string; familyDaughter: string; familyGrandson: string;
}

export function FamilyCalls({ labels, language, sharing }: { labels: Labels; language: 'hy' | 'ru'; sharing: boolean }) {
  const [activeContact, setActiveContact] = useState<FamilyContact>()
  const [cameraUnavailable, setCameraUnavailable] = useState(false)
  const [recording, setRecording] = useState(false)
  const [messageUrl, setMessageUrl] = useState<string>()
  const [messageSent, setMessageSent] = useState(false)
  const [undoSeconds, setUndoSeconds] = useState(10)
  const [messageError, setMessageError] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const callStream = useRef<MediaStream>()
  const messageStream = useRef<MediaStream>()
  const recorder = useRef<MediaRecorder>()
  const chunks = useRef<Blob[]>([])
  const recordTimeout = useRef<number>()
  const [searchParams, setSearchParams] = useSearchParams()
  const [favouriteNotice, setFavouriteNotice] = useState('')
  const chats = useChat(state => state.conversations)
  const chat = chatLabels(language)
  const unread = (id: string) => chats.find(item => item.id === id)?.unread ?? 0
  const badge = (id: string) => unread(id) > 0 && <span className="unread-badge" aria-label={`${unread(id)} ${chat.newMessages}`}>{unread(id)}</span>

  useEffect(() => {
    if (!messageSent) return
    if (undoSeconds <= 0) { setMessageSent(false); setMessageUrl(undefined); return }
    const timer = window.setTimeout(() => setUndoSeconds(value => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [messageSent, undoSeconds])
  useEffect(() => () => {
    callStream.current?.getTracks().forEach(track => track.stop())
    messageStream.current?.getTracks().forEach(track => track.stop())
    if (recordTimeout.current) window.clearTimeout(recordTimeout.current)
  }, [])
  useEffect(() => () => { if (messageUrl) URL.revokeObjectURL(messageUrl) }, [messageUrl])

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

  async function startMessage() {
    setMessageError('')
    setMessageUrl(undefined)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
      messageStream.current = stream
      chunks.current = []
      const nextRecorder = new MediaRecorder(stream)
      recorder.current = nextRecorder
      nextRecorder.ondataavailable = event => { if (event.data.size) chunks.current.push(event.data) }
      nextRecorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: nextRecorder.mimeType || 'audio/webm' })
        if (blob.size) setMessageUrl(URL.createObjectURL(blob))
        messageStream.current?.getTracks().forEach(track => track.stop())
        messageStream.current = undefined
      }
      nextRecorder.start()
      setRecording(true)
      recordTimeout.current = window.setTimeout(stopMessage, 10000)
    } catch {
      setMessageError(labels.familyCameraOff)
    }
  }

  function stopMessage() {
    if (recordTimeout.current) window.clearTimeout(recordTimeout.current)
    recordTimeout.current = undefined
    if (recorder.current?.state === 'recording') recorder.current.stop()
    setRecording(false)
  }

  function sendMessage() {
    setUndoSeconds(10)
    setMessageSent(true)
    void publishFamilyEvent('voice-message', sharing)
  }

  const relationship = (contact: FamilyContact) => contact.relationship === 'son'
    ? labels.familySon : contact.relationship === 'daughter' ? labels.familyDaughter : labels.familyGrandson

  if (activeContact) return <section className="family-call-screen" aria-label={labels.familyCall}>
    <div className="call-remote" aria-live="polite">
      <span className="contact-avatar call-avatar" aria-hidden="true">{activeContact.initials}</span>
      <h1>{activeContact.name}</h1><p>{labels.familyCalling}</p>
    </div>
    <div className="camera-preview">
      <video ref={video} autoPlay playsInline muted aria-label={labels.familyCall} />
      {cameraUnavailable && <p role="status">{labels.familyCameraOff}</p>}
      {!cameraUnavailable && !callStream.current && <Video aria-hidden="true" />}
    </div>
    <button className="end-call" type="button" onClick={endCall}><PhoneOff aria-hidden="true" />{labels.familyEnd}</button>
  </section>

  return <section className="family-panel">
    <h1>{labels.family}</h1>
    <SpeedCall language={language} onCall={contact => void startCall(contact)} />
    <FineButton language={language} sharing={sharing} />
    <BirthdayCard language={language} />
    <aside className="missed-call"><PhoneOff aria-hidden="true" /><span>{labels.familyMissed}</span></aside>
    <Link className="family-group-card" to={'/elder/family/chat/' + familyGroupId}>
      <span className="contact-avatar" aria-hidden="true"><Users /></span>
      <span className="contact-details"><strong>{chat.group}</strong><span>{demoFamilyContacts.map(contact => contact.name).join(', ')}</span></span>
      {badge(familyGroupId)}
    </Link>
    <div className="contact-list">
      {demoFamilyContacts.map(contact => <article className="contact-card" key={contact.id}>
        <span className="contact-avatar" aria-hidden="true">{contact.initials}</span>
        <div className="contact-details"><h2>{contact.name}</h2><p>{relationship(contact)}</p>
          <p>{contact.city} · {contactLocalTime(contact, language)}</p></div>
        <div className="contact-actions">
          <button className="call-button" type="button" aria-label={`${labels.familyCall}: ${contact.name}`} onClick={() => void startCall(contact)}>
            <Phone aria-hidden="true" />{labels.familyCall}
          </button>
          <Link className="write-button" to={'/elder/family/chat/' + contact.id} aria-label={`${chat.write}: ${contact.name}`}>
            <MessageCircle aria-hidden="true" />{chat.write}{badge(contact.id)}
          </Link>
          <FavouriteToggle contact={contact} language={language} onFull={() => setFavouriteNotice(toolLabels(language).full)} />
        </div>
      </article>)}
    </div>
    {favouriteNotice && <p className="chat-notice" role="status">{favouriteNotice}</p>}
    <section className="voice-message">
      <h2>{labels.familyRecord}</h2>
      {!recording && !messageUrl && <button type="button" className="record-button" onClick={() => void startMessage()}><Mic aria-hidden="true" />{labels.familyRecord}</button>}
      {recording && <button type="button" className="record-button recording" onClick={stopMessage}><Mic aria-hidden="true" />{labels.familyStopRecord}</button>}
      {messageError && <p role="status">{messageError}</p>}
      {messageUrl && !messageSent && <div className="message-confirm">
        <p>{labels.familyConfirmMessage} {demoFamilyContacts[0].name}</p>
        <audio src={messageUrl} controls aria-label={labels.familyListen} />
        <div className="confirm-actions">
          <button className="yes-button" type="button" onClick={sendMessage}>{labels.yes}</button>
          <button className="no-button" type="button" onClick={() => setMessageUrl(undefined)}>{labels.no}</button>
        </div>
      </div>}
      {messageSent && <div className="message-confirm" role="status"><p>{labels.familySent}</p>
        <button className="no-button" type="button" onClick={() => { setMessageSent(false); setMessageUrl(undefined) }}>{labels.cancel} · {undoSeconds}</button></div>}
      {!messageUrl && !messageSent && <p><Volume2 aria-hidden="true" /> {labels.familyListen}</p>}
    </section>
  </section>
}
