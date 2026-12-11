import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSttProvider, type SttProviderName } from '../src/voice/stt'
import { characterErrorCount, wordErrorCount } from '../src/voice/stt/metrics'

const projectRoot = fileURLToPath(new URL('../../', import.meta.url))
const recordingsPath = join(projectRoot, 'data', 'voice-test')
const providerNames = (process.env.STT_BENCHMARK_PROVIDERS || 'mock,openai')
  .split(',').map(name => name.trim()).filter(Boolean)

type Totals = { words: number; wordErrors: number; chars: number; charErrors: number; latency: number; samples: number }

async function run() {
  const files = (await readdir(recordingsPath).catch(() => []))
    .filter(file => file.toLowerCase().endsWith('.wav'))
  if (files.length === 0) {
    console.log(`No consented .wav recordings found in ${recordingsPath}. No WER/CER or latency result was measured.`)
    return
  }

  for (const providerName of providerNames) {
    let provider
    try {
      provider = createSttProvider(providerName, {
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_STT_MODEL || 'gpt-4o-transcribe',
        mockText: process.env.STT_MOCK_TEXT,
      })
    } catch (error) {
      console.log(`${providerName}: skipped (${error instanceof Error ? error.message : 'provider setup failed'})`)
      continue
    }
    const totals: Totals = { words: 0, wordErrors: 0, chars: 0, charErrors: 0, latency: 0, samples: 0 }
    for (const file of files) {
      const audioPath = join(recordingsPath, file)
      const expectedPath = audioPath.replace(/\.wav$/i, '.txt')
      const expected = (await readFile(expectedPath, 'utf8').catch(() => '')).trim()
      if (!expected) {
        console.log(`${providerName}: skipped ${file} (matching .txt transcript missing)`)
        continue
      }
      const audio = await readFile(audioPath)
      const started = performance.now()
      try {
        const result = await provider.transcribe(audio, { languageHints: ['hy-AM', 'ru-RU'] })
        const latency = performance.now() - started
        const wer = wordErrorCount(expected, result.text)
        const cer = characterErrorCount(expected, result.text)
        totals.words += wer.words
        totals.wordErrors += wer.errors
        totals.chars += cer.characters
        totals.charErrors += cer.errors
        totals.latency += latency
        totals.samples++
        console.log(`${providerName} ${file}: WER ${(wer.errors / Math.max(wer.words, 1) * 100).toFixed(1)}%, CER ${(cer.errors / Math.max(cer.characters, 1) * 100).toFixed(1)}%, ${latency.toFixed(0)} ms`)
      } catch (error) {
        console.log(`${providerName} ${file}: failed (${error instanceof Error ? error.message : 'provider error'})`)
      }
    }
    if (totals.samples) {
      console.log(`${providerName} aggregate: WER ${(totals.wordErrors / Math.max(totals.words, 1) * 100).toFixed(1)}%, CER ${(totals.charErrors / Math.max(totals.chars, 1) * 100).toFixed(1)}%, mean ${(totals.latency / totals.samples).toFixed(0)} ms, n=${totals.samples}`)
    }
  }
}

void run()
