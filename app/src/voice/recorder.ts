const sampleRate = 16_000
const maxSeconds = 10
const silenceSeconds = 1.8
// Quiet laptop microphones and soft older voices often stay below 0.02 RMS.
export const voiceThreshold = 0.012

/** Quietest level that counts as speech: three times the room noise, between 0.004 and the normal threshold. */
export function speechThreshold(noiseFloor: number) {
  return Math.min(voiceThreshold, Math.max(0.004, noiseFloor * 3))
}

/** Makes quiet recordings louder (up to 20×) so the recognizer can hear soft voices and weak microphones. */
export function normalizeVolume(samples: Float32Array) {
  let peak = 0
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  if (peak === 0 || peak >= 0.5) return samples
  const gain = Math.min(20, 0.9 / peak)
  return samples.map(sample => sample * gain)
}

let microphoneLabel = ''
/** Name of the microphone used by the last recording, e.g. "MacBook Pro Microphone" or an iPhone. */
export const microphoneName = () => microphoneLabel

export function shouldStop(elapsed: number, lastSpeech: number | null) {
  return elapsed >= maxSeconds || (lastSpeech !== null && elapsed - lastSpeech >= silenceSeconds)
}

export function encodeWav(samples: Float32Array) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const tag = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }
  tag(0, 'RIFF')
  view.setUint32(4, buffer.byteLength - 8, true)
  tag(8, 'WAVE')
  tag(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, index) => {
    const value = Math.max(-1, Math.min(1, sample))
    view.setInt16(44 + index * 2, value * (value < 0 ? 32768 : 32767), true)
  })
  return new Blob([buffer], { type: 'audio/wav' })
}

function tone(context: AudioContext, frequency: number) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const now = context.currentTime
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.035, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start()
  oscillator.stop(now + 0.12)
}

export async function startRecorder(onLevel: (level: number) => void, onDone: (wav: Blob | null) => void, signal: AbortSignal) {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) throw new Error('Microphone unavailable')
  const context = new AudioContext({ sampleRate })
  let stream: MediaStream | undefined
  let timer: number | undefined
  let stopRequested = false
  const stop = () => finish(false)
  const cancel = () => finish(true)
  const chunks: Float32Array[] = []
  let lastSpeech: number | null = null
  let noiseFloor: number | undefined
  let peakLevel = 0

  function finish(cancelled: boolean) {
    if (stopRequested) return
    stopRequested = true
    signal.removeEventListener('abort', cancel)
    window.clearInterval(timer)
    stream?.getTracks().forEach(track => track.stop())
    if (cancelled) {
      void context.close().catch(() => undefined)
      return
    }
    tone(context, 440)
    window.setTimeout(() => void context.close().catch(() => undefined), 160)
    const length = Math.min(sampleRate * maxSeconds, chunks.reduce((sum, chunk) => sum + chunk.length, 0))
    const samples = new Float32Array(length)
    let offset = 0
    for (const chunk of chunks) {
      const part = chunk.subarray(0, length - offset)
      samples.set(part, offset)
      offset += part.length
      if (offset === length) break
    }
    // Something clearly louder than the room happened: send it even if it never reached the speech threshold.
    const heardSomething = lastSpeech !== null || (peakLevel >= 0.004 && peakLevel >= (noiseFloor ?? 0) * 2.5)
    onDone(heardSomething && samples.length ? encodeWav(normalizeVolume(samples)) : null)
  }

  try {
    signal.addEventListener('abort', cancel, { once: true })
    if (signal.aborted) cancel()
    if (stopRequested) return stop
    const resume = context.resume()
    void resume.catch(() => undefined)
    stream = await navigator.mediaDevices.getUserMedia({ audio: {
      echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1,
    } })
    microphoneLabel = stream.getAudioTracks()[0]?.label ?? ''
    if (stopRequested) {
      stream.getTracks().forEach(track => track.stop())
      return stop
    }
    await resume
    await context.audioWorklet.addModule(new URL('./pcm-worklet.js', import.meta.url))
    if (stopRequested) return stop
    const source = context.createMediaStreamSource(stream)
    const analyser = context.createAnalyser()
    const frame = new Float32Array(analyser.fftSize)
    const worklet = new AudioWorkletNode(context, 'tatik-pcm')
    source.connect(analyser)
    source.connect(worklet).connect(context.destination)
    worklet.port.onmessage = ({ data }) => { if (!stopRequested) chunks.push(data) }
    const started = performance.now()
    tone(context, 620)
    timer = window.setInterval(() => {
      analyser.getFloatTimeDomainData(frame)
      const level = Math.sqrt(frame.reduce((sum, sample) => sum + sample * sample, 0) / frame.length)
      const elapsed = (performance.now() - started) / 1000
      // The first half second measures the room's background noise; quiet microphones get a lower speech threshold.
      if (elapsed < 0.5) noiseFloor = Math.min(noiseFloor ?? level, level)
      else {
        peakLevel = Math.max(peakLevel, level)
        if (level >= speechThreshold(noiseFloor ?? voiceThreshold)) lastSpeech = elapsed
      }
      // Square root so that quiet microphones still move the meter visibly.
      onLevel(Math.min(1, Math.sqrt(level) * 3))
      if (shouldStop(elapsed, lastSpeech)) stop()
    }, 50)
    return stop
  } catch (error) {
    cancel()
    throw error
  }
}
