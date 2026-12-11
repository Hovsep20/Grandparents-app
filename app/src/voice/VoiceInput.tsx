import React, { useEffect, useRef, useState } from 'react'
import { Mic } from 'lucide-react'
import { startRecorder } from './recorder'

type Labels = {
  mic: string; stop: string; waiting: string; listening: string; level: string;
  unavailable: string; unheard: string; playback: string; hold: string; keyboard: string;
}

export function VoiceInput({ labels, hold, onKeyboard }: {
  labels: Labels; hold: boolean; onKeyboard: () => void;
}) {
  const [status, setStatus] = useState<'idle' | 'waiting' | 'listening' | 'unavailable' | 'unheard'>('idle')
  const [level, setLevel] = useState(0)
  const [audio, setAudio] = useState<string>()
  const session = useRef<{ abort: AbortController; stop?: () => void }>()
  useEffect(() => () => session.current?.abort.abort(), [])
  useEffect(() => () => { if (audio) URL.revokeObjectURL(audio) }, [audio])

  function stop() {
    const current = session.current
    if (!current) return
    if (current.stop) {
      current.stop()
    } else {
      session.current = undefined
      current.abort.abort()
      setStatus('idle')
    }
  }

  async function start() {
    if (session.current) return
    const current = { abort: new AbortController(), stop: undefined as (() => void) | undefined }
    session.current = current
    setAudio(undefined)
    setLevel(0)
    setStatus('waiting')
    try {
      window.speechSynthesis?.cancel()
      current.stop = await startRecorder(setLevel, (wav) => {
        if (session.current !== current) return
        session.current = undefined
        setStatus(wav ? 'idle' : 'unheard')
        if (wav) setAudio(URL.createObjectURL(wav))
      }, current.abort.signal)
      if (session.current === current) setStatus('listening')
    } catch {
      if (session.current === current) {
        session.current = undefined
        setStatus('unavailable')
        onKeyboard()
      }
    }
  }

  const active = status === 'listening' || status === 'waiting'
  return <>
    {(status !== 'idle' || audio) && <section className="voice-status" aria-label={labels.mic}>
      {status !== 'idle' && <p role="status">{labels[status]}</p>}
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
