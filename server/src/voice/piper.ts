/**
 * Free, offline Armenian voice. No API keys.
 *
 * - Voice model: Piper "hy_AM-gor-medium" by davit312 (GPL-2.0), downloaded once into server/models/.
 * - Phonemes: eSpeak NG compiled to WebAssembly (@echogarden/espeak-ng-emscripten, GPL-3.0).
 * - Inference: onnxruntime-web (WebAssembly, so it runs the same on Mac, Windows and Linux).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const piperVoiceName = 'hy_AM-gor-medium'
const modelBaseUrl = 'https://huggingface.co/davit312/piper-TTS-Armenian/resolve/main/v3/'
export const modelDirectory = process.env.PIPER_MODEL_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'models')
const modelPath = join(modelDirectory, piperVoiceName + '.onnx')
const configPath = modelPath + '.json'

export type Clause = { text: string, end: '' | '.' | ',' | '?' | '!' }

/**
 * Splits Armenian text into clauses for the phonemizer.
 * Armenian puts ՞ ՜ ՛ inside the word ("Լսո՞ւմ"); eSpeak would split the word there,
 * so they are removed from the word and turned into the clause's ending.
 */
export function armenianClauses(text: string): Clause[] {
  const clauses: Clause[] = []
  const normalized = text.replace(/[«»"“”„()[\]{}]/g, ' ').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, ' ')
  for (const part of normalized.split(/([։:.…,՝․;!?]+|\n+)/u)) {
    if (!part.trim()) continue
    if (/^([։:.…,՝․;!?]+|\n+)$/u.test(part)) {
      const last = clauses[clauses.length - 1]
      if (!last) continue
      const mark = /[?]/.test(part) ? '?' : /[!]/.test(part) ? '!' : /[,՝․;]/u.test(part) ? ',' : '.'
      if (!(last.end === '?' || last.end === '!') || mark === '?' || mark === '!') last.end = mark
      continue
    }
    const end: Clause['end'] = /՞/u.test(part) ? '?' : /՜/u.test(part) ? '!' : ''
    const clean = part.replace(/[՞՜՛]/gu, '').replace(/\s+/g, ' ').trim()
    if (clean) clauses.push({ text: clean, end })
  }
  return clauses
}

/** Removes eSpeak's phoneme separators ("_") and clause breaks (" | "). */
export function cleanPhonemes(raw: string) {
  return raw.replace(/_/g, '').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Piper ids: start, then each phoneme followed by a pad, then end. Unknown symbols are skipped. */
export function phonemesToIds(phonemes: string, map: Record<string, number[]>) {
  const pad = map._?.[0] ?? 0
  const ids = [map['^']?.[0] ?? 1, pad]
  for (const symbol of phonemes) {
    const id = map[symbol]?.[0]
    if (id !== undefined) ids.push(id, pad)
  }
  ids.push(map.$?.[0] ?? 2)
  return ids
}

/** Groups clauses into sentences so a long message becomes several short model runs. */
export function sentences(clauses: Clause[]) {
  const groups: Clause[][] = []
  let current: Clause[] = []
  for (const clause of clauses) {
    current.push(clause)
    if (clause.end === '.' || clause.end === '?' || clause.end === '!' || current.length >= 4) {
      groups.push(current)
      current = []
    }
  }
  if (current.length) groups.push(current)
  return groups
}

export function wavFromSamples(samples: Float32Array, sampleRate: number) {
  const buffer = Buffer.alloc(44 + samples.length * 2)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + samples.length * 2, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((sample, index) => buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(sample * 32767))), 44 + index * 2))
  return buffer
}

export function piperModelDownloaded() {
  return existsSync(modelPath) && existsSync(configPath)
}

async function download(url: string, target: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10 * 60 * 1000) })
  if (!response.ok) throw new Error('Download failed: ' + response.status + ' ' + url)
  const part = target + '.part'
  writeFileSync(part, Buffer.from(await response.arrayBuffer()))
  renameSync(part, target)
}

let downloading: Promise<void> | undefined
/** Downloads the Armenian voice (about 63 MB) the first time it is needed. */
export function ensurePiperModel() {
  if (piperModelDownloaded()) return Promise.resolve()
  downloading ??= (async () => {
    mkdirSync(modelDirectory, { recursive: true })
    console.log('[voice] Downloading the free Armenian voice (about 63 MB, only once)…')
    if (!existsSync(configPath)) await download(modelBaseUrl + piperVoiceName + '.onnx.json', configPath)
    if (!existsSync(modelPath)) await download(modelBaseUrl + piperVoiceName + '.onnx', modelPath)
    console.log('[voice] Armenian voice is ready.')
  })().catch(error => {
    downloading = undefined
    rmSync(modelPath + '.part', { force: true })
    throw error
  })
  return downloading
}

type Engine = {
  phonemize: (text: string) => string
  run: (ids: number[], lengthScale: number) => Promise<Float32Array>
  map: Record<string, number[]>
  sampleRate: number
}

let engine: Promise<Engine> | undefined
function loadEngine() {
  engine ??= (async (): Promise<Engine> => {
    await ensurePiperModel()
    const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
      phoneme_id_map: Record<string, number[]>
      audio: { sample_rate: number }
      inference: { noise_scale: number, length_scale: number, noise_w: number }
    }
    const espeakModule = '@echogarden/espeak-ng-emscripten'
    const { default: initEspeak } = await import(espeakModule) as { default: () => Promise<any> }
    const espeak = await initEspeak()
    const worker = new espeak.eSpeakNGWorker()
    worker.set_voice('hy')
    const readString = (pointer: number) => new TextDecoder().decode(espeak.HEAPU8.subarray(pointer, espeak.HEAPU8.indexOf(0, pointer)))
    const ort = await import('onnxruntime-web')
    const session = await ort.InferenceSession.create(readFileSync(modelPath))
    const { noise_scale, length_scale, noise_w } = config.inference
    return {
      map: config.phoneme_id_map,
      sampleRate: config.audio.sample_rate,
      phonemize: text => cleanPhonemes(readString(worker.convert_to_phonemes(text, true).ptr)),
      run: async (ids, lengthScale) => {
        const output = await session.run({
          input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
          input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
          scales: new ort.Tensor('float32', Float32Array.from([noise_scale, length_scale * lengthScale, noise_w]), [3]),
        })
        return output[session.outputNames[0]].data as Float32Array
      },
    }
  })().catch(error => {
    engine = undefined
    throw error
  })
  return engine
}

const cache = new Map<string, Buffer>()
let queue: Promise<unknown> = Promise.resolve()

/** Speaks Armenian text with the offline voice and returns a WAV file. */
export function synthesizeArmenian(text: string, speed: 'slow' | 'normal') {
  const key = speed + ':' + text
  const cached = cache.get(key)
  if (cached) return Promise.resolve(cached)
  const job = queue.then(async () => {
    const voice = await loadEngine()
    const pause = new Float32Array(Math.round(voice.sampleRate * 0.25))
    const parts: Float32Array[] = []
    for (const group of sentences(armenianClauses(text))) {
      const phonemes = group.map(clause => voice.phonemize(clause.text) + clause.end).join(' ')
      const ids = phonemesToIds(phonemes, voice.map)
      if (ids.length <= 3) continue
      if (parts.length) parts.push(pause)
      parts.push(await voice.run(ids, speed === 'slow' ? 1.15 : 1))
    }
    const samples = new Float32Array(parts.reduce((total, part) => total + part.length, 0))
    let offset = 0
    for (const part of parts) {
      samples.set(part, offset)
      offset += part.length
    }
    const wav = wavFromSamples(samples, voice.sampleRate)
    cache.set(key, wav)
    if (cache.size > 40) cache.delete(cache.keys().next().value!)
    return wav
  })
  queue = job.catch(() => undefined)
  return job
}

/** Loads the voice in the background so the first message is read quickly. */
export function warmUpPiper() {
  loadEngine().catch(error => console.warn('[voice] Free Armenian voice is not available:', error instanceof Error ? error.message : error))
}
