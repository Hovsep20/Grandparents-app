import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fixedVoicePhrases } from '../../shared/strings/voice-phrases'
import { buildSpeechSsml } from '../src/voice/tts'

const key = process.env.AZURE_SPEECH_KEY
const region = process.env.AZURE_SPEECH_REGION
if (!key || !region) {
  console.error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in .env to generate offline phrase audio.')
  process.exitCode = 1
} else {
  const appPublic = fileURLToPath(new URL('../../app/public/', import.meta.url))
  for (const language of Object.keys(fixedVoicePhrases) as Array<keyof typeof fixedVoicePhrases>) {
    const directory = join(appPublic, 'audio', language)
    await mkdir(directory, { recursive: true })
    for (const [id, phrase] of Object.entries(fixedVoicePhrases[language])) {
      for (const style of ['female', 'male'] as const) {
        for (const speed of ['slow', 'normal'] as const) {
          const ssml = buildSpeechSsml(phrase, language, style, speed)
          const result = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
            method: 'POST',
            headers: {
              'Ocp-Apim-Subscription-Key': key,
              'Content-Type': 'application/ssml+xml',
              'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
            },
            body: ssml,
          })
          if (!result.ok) throw new Error(`Azure TTS failed for ${language}/${id}/${style}/${speed} (${result.status}).`)
          const filename = `${id}-${style}-${speed}.mp3`
          await writeFile(join(directory, filename), Buffer.from(await result.arrayBuffer()))
          console.log(`Generated ${language}/${filename}`)
        }
      }
    }
  }
}
