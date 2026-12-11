import React, { useEffect, useRef, useState } from 'react'
import { Mic, VolumeX } from 'lucide-react'
import { startRecorder } from './recorder'
import { chooseTranscript, recognitionProblem, recognizeSpeech, type BrowserRecognizer } from './recognizer'
import { speakOnDevice } from './speech'
import { fixedPhraseId } from '../../../shared/strings/voice-phrases'

type Labels = {
  mic: string; stop: string; waiting: string; listening: string; understanding: string; level: string;
  unavailable: string; unheard: string; playback: string; hold: string; keyboard: string;
  repeat: string; soundUnavailable: string;
}

export function VoiceInput({ labels, hold, language, voice, speed, onKeyboard, onTranscript }: {
  labels: Labels; hold: boolean; language: 'hy' | 'ru'; voice: 'female' | 'male'; speed: 'slow' | 'normal'; onKeyboard: () => void; onTranscript: (text: string) => Promise<string>;
}) {
  const [status, setStatus] = useState<'idle' | 'waiting' | 'listening' | 'understanding' | 'unavailable' | 'unheard'>('idle')
  const [level, setLevel] = useState(0)
  const [audio, setAudio] = useState<string>()
  const [transcript, setTranscript] = useState('')
  const [response, setResponse] = useState('')
  const [soundUnavailable, setSoundUnavailable] = useState(false)
  const recognizer = useRef<BrowserRecognizer>()
  const [problem, setProblem] = useState('')
  const latestTranscript = useRef('')
  const requestId = useRef(0)
  const replyAudio = useRef<HTMLAudioElement | null>(null)
  const lastSpeech = useRef<{ text: string; audioUrl?: string }>()
  const session = useRef<{ abort: AbortController; stop?: () => void }>()
  useEffect(() => () => session.current?.abort.abort(), [])
  useEffect(() => () => { if (audio) URL.revokeObjectURL(audio) }, [audio])
  useEffect(() => () => { if (lastSpeech.current?.audioUrl) URL.revokeObjectURL(lastSpeech.current.audioUrl) }, [])

  async function speak(text: string, repeat = false) {
    if (!text) return
    window.speechSynthesis?.cancel()
    replyAudio.current?.pause()
    if (repeat && lastSpeech.current?.audioUrl) {
      replyAudio.current = new Audio(lastSpeech.current.audioUrl)
      try { await replyAudio.current.play(); setSoundUnavailable(false); return } catch { /* try browser speech below */ }
    }
    if (lastSpeech.current?.audioUrl) URL.revokeObjectURL(lastSpeech.current.audioUrl)
    lastSpeech.current = { text }
    try {
      const id = fixedPhraseId(language, text)
      let blob: Blob | undefined
      if (id) {
        const fixed = await fetch(`/audio/${language}/${id}-${voice}-${speed}.mp3`)
        if (fixed.ok) blob = await fixed.blob()
      }
      if (!blob) {
        const speech = await fetch('/api/tts', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language, voice, speed }),
        })
        if (!speech.ok) throw new Error('Speech service is unavailable')
        blob = await speech.blob()
      }
      const audioUrl = URL.createObjectURL(blob)
      lastSpeech.current = { text, audioUrl }
      replyAudio.current = new Audio(audioUrl)
      await replyAudio.current.play()
      setSoundUnavailable(false)
      return
    } catch { /* use a device voice when Armenian/Russian speech is available */ }
    setSoundUnavailable(!(await speakOnDevice(text, language, speed)))
  }

  async function respondTo(text: string, id: number) {
    const reply = await onTranscript(text)
    if (id !== requestId.current) return
    setTranscript(text)
    setResponse(reply)
    await speak(reply)
  }

  function stop() {
    const current = session.current
    if (!current) return
    if (current.stop) {
      // The recorder's finish handler collects the browser's final words, so keep the recognizer running until then.
      current.stop()
    } else {
      recognizer.current?.stop()
      recognizer.current = undefined
      session.current = undefined
      current.abort.abort()
      setStatus('idle')
    }
  }

  async function start() {
    if (session.current) return
    requestId.current++
    const current = { abort: new AbortController(), stop: undefined as (() => void) | undefined }
    session.current = current
    setAudio(undefined)
    setTranscript('')
    setResponse('')
    setProblem('')
    latestTranscript.current = ''
    setLevel(0)
    setStatus('waiting')
    try {
      window.speechSynthesis?.cancel()
      replyAudio.current?.pause()
      current.stop = await startRecorder(setLevel, (wav) => {
        if (session.current !== current) return
        const browser = recognizer.current
        recognizer.current = undefined
        session.current = undefined
        const id = requestId.current
        if (!wav) {
          browser?.stop()
          setProblem(recognitionProblem(browser?.error(), language) ?? '')
          setStatus('unheard')
          return
        }
        setAudio(URL.createObjectURL(wav))
        setStatus('understanding')
        void (async () => {
          let heard = ''
          try {
            const result = await fetch('/api/stt', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav })
            if (result.ok) {
              const payload = await result.json() as { text?: string }
              heard = payload.text?.trim() || ''
            }
          } catch { /* Browser speech recognition remains the offline fallback. */ }
          if (heard) browser?.stop()
          else heard = chooseTranscript(await browser?.finish() ?? '', latestTranscript.current)
          if (id !== requestId.current) return
          if (!heard) {
            setProblem(recognitionProblem(browser ? browser.error() : 'unsupported', language) ?? '')
            setStatus('unheard')
            onKeyboard()
            return
          }
          setTranscript(heard)
          try { await respondTo(heard, id) }
          finally { if (id === requestId.current) setStatus('idle') }
        })()
      }, current.abort.signal)
      recognizer.current = recognizeSpeech(language, (text) => {
        latestTranscript.current = text
        setTranscript(text)
      })
      if (session.current === current) setStatus('listening')
    } catch {
      if (session.current === current) {
        recognizer.current?.stop()
        recognizer.current = undefined
        session.current = undefined
        setStatus('unavailable')
        onKeyboard()
      }
    }
  }

  const active = status === 'listening' || status === 'waiting'
  return <>
    {(status !== 'idle' || audio || transcript || response) && <section className="voice-status" aria-label={labels.mic}>
      {status !== 'idle' && <p role="status">{status === 'unheard' && problem ? problem : labels[status]}</p>}
      {transcript && <p className="transcript" aria-live="polite">{transcript}</p>}
      {response && <p className='voice-answer' role='status'>{response}</p>}
      {response && <button className="repeat-button" type="button" onClick={() => { if (lastSpeech.current) void speak(lastSpeech.current.text, true) }}>{labels.repeat}</button>}
      {soundUnavailable && <p className="sound-unavailable" role="status"><VolumeX aria-hidden="true" />{labels.soundUnavailable}</p>}
      {status === 'listening' && <meter min={0} max={1} value={level} aria-label={labels.level} />}
      {audio && <audio src={audio} controls aria-label={labels.playback} />}
    </section>}
    <div className="voice-actions">
      <button className={'microphone' + (status === 'listening' ? ' listening' : '')}
        aria-pressed={active}
        onPointerDown={event => {
          if (!hold || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          void start()
        }}
        onPointerUp={() => { if (hold) stop() }}
        onPointerCancel={stop}
        onLostPointerCapture={() => { if (hold) stop() }}
        onClick={event => {
          if (hold && event.detail > 0) return
          if (active) stop()
          else void start()
        }}>
        <Mic aria-hidden="true" size={30} />{active ? labels.stop : hold ? labels.hold : labels.mic}
      </button>
      <button type="button" onClick={onKeyboard}>{labels.keyboard}</button>
    </div>
  </>
}







