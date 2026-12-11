/**
 * Free, offline Armenian speech recognition. No API keys.
 *
 * Model: Whisper Small fine-tuned for Armenian (ErikMkrtchyan/whisper-small-hy-2, Apache-2.0),
 * ONNX build Chillarmo/whisper-small-hy-2-ONNX, 8-bit (about 410 MB), downloaded once into server/models/.
 * Runs with transformers.js on this computer.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { modelDirectory } from '../piper'
import type { SttProvider, SttOptions, SttResult } from './types'

export const localSttModel = 'Chillarmo/whisper-small-hy-2-ONNX'
const modelFiles = ['onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx', 'tokenizer.json']

export type LocalSttState = 'not-started' | 'downloading' | 'ready' | 'failed'
let state: LocalSttState = 'not-started'
export const localSttState = () => state

export function localSttDownloaded() {
  return modelFiles.every(file => existsSync(join(modelDirectory, localSttModel, file)))
}

/** Reads a 16-bit PCM WAV and returns mono samples at 16 kHz, as Whisper expects. */
export function wavToSamples(wav: Uint8Array) {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength)
  const text = (offset: number) => String.fromCharCode(...wav.subarray(offset, offset + 4))
  if (wav.length < 44 || text(0) !== 'RIFF' || text(8) !== 'WAVE') throw new Error('Not a WAV file.')
  let channels = 1
  let rate = 16000
  let bits = 16
  let offset = 12
  let data: { start: number, length: number } | undefined
  while (offset + 8 <= wav.length) {
    const id = text(offset)
    const size = view.getUint32(offset + 4, true)
    if (id === 'fmt ') {
      channels = view.getUint16(offset + 10, true)
      rate = view.getUint32(offset + 12, true)
      bits = view.getUint16(offset + 22, true)
    } else if (id === 'data') {
      data = { start: offset + 8, length: Math.min(size, wav.length - offset - 8) }
      break
    }
    offset += 8 + size + (size % 2)
  }
  if (!data || bits !== 16) throw new Error('Only 16-bit PCM WAV is supported.')
  const frames = Math.floor(data.length / 2 / channels)
  const mono = new Float32Array(frames)
  for (let frame = 0; frame < frames; frame++) {
    let sum = 0
    for (let channel = 0; channel < channels; channel++) sum += view.getInt16(data.start + (frame * channels + channel) * 2, true)
    mono[frame] = sum / channels / 32768
  }
  if (rate === 16000) return mono
  const resampled = new Float32Array(Math.floor(frames * 16000 / rate))
  for (let index = 0; index < resampled.length; index++) {
    const position = index * rate / 16000
    const left = Math.floor(position)
    const fraction = position - left
    resampled[index] = (mono[left] ?? 0) * (1 - fraction) + (mono[left + 1] ?? mono[left] ?? 0) * fraction
  }
  return resampled
}

/** Cuts quiet audio at the start and end (Whisper tends to invent words in silence), keeping 0.3 s around the speech. */
export function trimSilence(samples: Float32Array, threshold = 0.01) {
  const window = 320
  let first = -1
  let last = -1
  for (let start = 0; start + window <= samples.length; start += window) {
    let sum = 0
    for (let index = start; index < start + window; index++) sum += samples[index]! * samples[index]!
    if (Math.sqrt(sum / window) >= threshold) {
      if (first < 0) first = start
      last = start + window
    }
  }
  if (first < 0) return samples
  const margin = 4800
  return samples.subarray(Math.max(0, first - margin), Math.min(samples.length, last + margin))
}

/** Whisper adds emphasis/question marks inside words, dashes and ellipses; commands read better without them. */
export function cleanTranscript(text: string) {
  return text.replace(/[՛՞՜]/gu, '').replace(/…|\.\.\./g, '').replace(/^[\s\-–—]+/, '').replace(/\s+/g, ' ').trim()
}

type Recognizer = (samples: Float32Array, options: Record<string, unknown>) => Promise<{ text: string } | { text: string }[]>
let recognizer: Promise<Recognizer> | undefined

function loadRecognizer() {
  recognizer ??= (async () => {
    state = 'downloading'
    const firstTime = !localSttDownloaded()
    if (firstTime) console.log('[voice] Downloading free Armenian speech recognition (about 410 MB, only once)…')
    const transformersModule = '@huggingface/transformers'
    const { pipeline, env } = await import(transformersModule) as {
      pipeline: (task: string, model: string, options: Record<string, unknown>) => Promise<Recognizer>
      env: { localModelPath: string, cacheDir: string, allowRemoteModels: boolean }
    }
    env.localModelPath = modelDirectory
    env.cacheDir = modelDirectory
    env.allowRemoteModels = true
    const loaded = await pipeline('automatic-speech-recognition', localSttModel, {
      dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
    })
    state = 'ready'
    console.log('[voice] Armenian speech recognition is ready.')
    return loaded
  })().catch(error => {
    state = 'failed'
    recognizer = undefined
    throw error
  })
  return recognizer
}

/** Starts the download/load in the background so it is ready when the elder first speaks. */
export function warmUpLocalStt() {
  loadRecognizer().catch(error => console.warn('[voice] Free Armenian speech recognition is not available:', error instanceof Error ? error.message : error))
}

export class LocalSttNotReady extends Error {}

let queue: Promise<unknown> = Promise.resolve()

export function createLocalSttProvider(): SttProvider {
  return {
    async transcribe(audio: Uint8Array, options: SttOptions): Promise<SttResult> {
      if (!options.languageHints[0]?.startsWith('hy')) throw new LocalSttNotReady('Free recognition understands Armenian only.')
      // Never make the elder wait minutes for a download: until it is ready, the browser's recognition is used.
      if (state !== 'ready') {
        if (state !== 'downloading') warmUpLocalStt()
        throw new LocalSttNotReady('Free Armenian speech recognition is still downloading.')
      }
      const samples = trimSilence(wavToSamples(audio))
      const job = queue.then(async () => {
        const run = await loadRecognizer()
        const output = await run(samples, { language: 'armenian', task: 'transcribe' })
        return Array.isArray(output) ? output.map(item => item.text).join(' ') : output.text
      })
      queue = job.catch(() => undefined)
      return { text: cleanTranscript(await job), language: 'hy-AM', confidence: null }
    },
  }
}
