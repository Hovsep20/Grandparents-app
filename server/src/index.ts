import express from 'express'
import { randomUUID } from 'node:crypto'
import { createSttProvider, defaultSttProviderName } from './voice/stt'
import { LocalSttNotReady, localSttDownloaded, localSttState, warmUpLocalStt } from './voice/stt/local'
import { buildSpeechSsml } from './voice/tts'
import { piperModelDownloaded, synthesizeArmenian, warmUpPiper } from './voice/piper'
import { isFamilyEventType, type FamilyEvent } from '../../shared/data/family-events'

const app = express()
const freeVoiceEnabled = process.env.FREE_ARMENIAN_VOICE !== 'off'
const sttProviderName = defaultSttProviderName(process.env)
const familyEvents: FamilyEvent[] = []
app.get('/api/health', async (_request, response) => {
  let assistantReachable = false
  try {
    const tags = await fetch((process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434') + '/api/tags', { signal: AbortSignal.timeout(1500) })
    if (tags.ok) {
      const payload = await tags.json() as { models?: { name?: string }[] }
      const model = process.env.OLLAMA_MODEL || 'qwen3.5:4b'
      assistantReachable = Boolean(payload.models?.some(item => item.name === model || item.name?.startsWith(model + ':')))
    }
  } catch { /* Ollama is not running. */ }
  response.json({
    status: 'ok',
    sttConfigured: sttProviderName === 'mock' || (sttProviderName === 'openai' && Boolean(process.env.OPENAI_API_KEY)) || (sttProviderName === 'local' && localSttState() === 'ready'),
    sttProvider: sttProviderName,
    speechRecognition: sttProviderName !== 'local' ? sttProviderName
      : localSttState() === 'ready' ? 'local' : localSttState() === 'failed' ? 'local-failed' : localSttDownloaded() ? 'local-loading' : 'local-downloading',
    ttsConfigured: Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
    armenianVoice: process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION ? 'azure' : freeVoiceEnabled ? (piperModelDownloaded() ? 'free' : 'free-downloading') : 'none',
    localAssistant: process.env.OLLAMA_MODEL || 'qwen3.5:4b',
    assistantReachable,
  })
})

app.get('/api/family/events', (_request, response) => response.json(familyEvents))
app.post('/api/family/events', express.json({ limit: '1kb' }), (request, response) => {
  if (!isFamilyEventType(request.body?.type)) return response.status(400).json({ error: 'Unknown family event type.' })
  const suppliedId = request.body?.id
  const id = typeof suppliedId === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(suppliedId) ? suppliedId : randomUUID()
  const event: FamilyEvent = { id, type: request.body.type, createdAt: new Date().toISOString() }
  const existingIndex = familyEvents.findIndex(item => item.id === id)
  if (existingIndex >= 0) familyEvents[existingIndex] = event
  else familyEvents.push(event)
  if (familyEvents.length > 100) familyEvents.splice(0, familyEvents.length - 100)
  return response.status(201).json(event)
})

app.post('/api/stt', express.raw({ type: 'audio/wav', limit: '2mb' }), async (request, response) => {
  if (!Buffer.isBuffer(request.body) || request.body.length < 44) {
    return response.status(400).json({ error: 'A WAV recording is required.' })
  }
  try {
    const language = request.get('X-Tatik-Language') === 'ru' ? 'ru-RU' : 'hy-AM'
    const provider = createSttProvider(sttProviderName, {
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_STT_MODEL || 'gpt-4o-transcribe',
      mockText: process.env.STT_MOCK_TEXT,
    })
    const result = await provider.transcribe(request.body, {
      languageHints: language === 'ru-RU' ? ['ru-RU', 'hy-AM'] : ['hy-AM', 'ru-RU'],
      phraseHints: ['Արամ', 'լույսի վարձ', 'գազի վարձ', 'թոշակ', 'էլեկտրականություն', 'պոլիկլինիկա'],
    })
    return response.json({ ...result, provider: sttProviderName })
  } catch (error) {
    if (error instanceof LocalSttNotReady) return response.status(503).json({ error: error.message })
    if (error instanceof Error && (error.message.includes('required when') || error.message.includes('Unsupported STT_PROVIDER'))) {
      return response.status(503).json({ error: error.message })
    }
    return response.status(502).json({ error: 'Transcription service is unavailable.' })
  }
})

app.post("/api/assistant", express.json({ limit: "4kb" }), async (request, response) => {
  const utterance = typeof request.body?.text === "string" ? request.body.text.trim() : ""
  if (!utterance || utterance.length > 500) {
    return response.status(400).json({ error: "Text must be between 1 and 500 characters." })
  }
  const safeText = utterance.replace(/\d{4,}/g, "[redacted]")
  try {
    const upstream = await fetch((process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434") + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || "qwen3.5:4b",
        stream: false,
        think: false,
        options: { num_predict: 96, temperature: 0.2 },
        format: "json",
        messages: [
          { role: "system", content: `You are Tatik (Տատիկ), a patient voice assistant in a university HCI prototype for older Armenian adults aged 65 and older. The purpose is to help people use everyday digital services with voice or large buttons, and help family support them remotely with the older person's consent.

The six home areas are family calls, simulated bills, reading a paper, medicine reminders, simulated public services, and help. Memory notes and daily check-ins are also planned. Speak in clear, natural Eastern Armenian by default. Understand Armenian, transliterated Armenian, and common Russian words mixed into Armenian. Use short sentences and plain words. Be warm and respectful, never childish. State uncertainty plainly.

The application is a prototype. All payments, bills, pensions, public services, calls, messages, medicines, and family data are simulated. Never say that you completed a call, payment, message, booking, medicine action, or government action. You only classify the request and suggest the next safe step. The interface must show confirmation before any simulated action. Never ask for, store, or repeat passwords, PINs, card numbers, or one-time codes. If the person shares a sequence of four or more digits, do not repeat it. If someone asks about medicine, do not recommend doses. For urgent danger, tell them to use the Help button or contact a trusted person.

Return only a JSON object with keys intent and reply. intent must be one of CALL_CONTACT, PAY_BILL, CHECK_BILL, READ_MESSAGES, READ_PAPER, CHECK_PENSION, MEDICINE_TAKEN, REMEMBER_NOTE, RECALL_NOTE, HELP_SOS, WHAT_TIME, REPEAT, YES, NO, CLARIFY, OTHER. reply must be a short user-facing response in the user's language. For unclear requests choose CLARIFY and ask one short question. Do not include markdown.` },
          { role: "user", content: safeText },
        ],
      }),
      signal: AbortSignal.timeout(90000),
    })
    const payload = await upstream.json() as { message?: { content?: string }; error?: string }
    if (!upstream.ok) return response.status(502).json({ error: payload.error || "Local Qwen model failed." })
    const rawAnswer = (payload.message?.content || "").trim()
    let answer: { intent?: string; reply?: string }
    try {
      answer = JSON.parse(rawAnswer) as { intent?: string; reply?: string }
    } catch {
      return response.status(502).json({ error: "Local Qwen returned an invalid response." })
    }
    const allowedIntents = new Set([
      "CALL_CONTACT", "PAY_BILL", "CHECK_BILL", "READ_MESSAGES", "READ_PAPER", "CHECK_PENSION",
      "MEDICINE_TAKEN", "REMEMBER_NOTE", "RECALL_NOTE", "HELP_SOS", "WHAT_TIME", "REPEAT",
      "YES", "NO", "CLARIFY", "OTHER",
    ])
    if (!answer.reply || !allowedIntents.has(answer.intent || "")) {
      return response.status(502).json({ error: "Local Qwen response failed validation." })
    }
    return response.json({ text: answer.reply, intent: answer.intent })
  } catch {
    return response.status(502).json({ error: "Local Qwen is not responding. Check Ollama on this computer." })
  }
})

const medicineSystemPrompt = (language: 'hy' | 'ru') => `You are the medicine helper inside Tatik, a university HCI prototype for older adults in Armenia. Answer in ${language === 'hy' ? 'clear, simple Eastern Armenian' : 'clear, simple Russian'}, in at most 6 short sentences, warm and respectful.

You may: explain what a medicine is generally used for, common side effects, how it is usually taken (with food, morning), which combinations or illnesses need caution, and simple self-care for common complaints. Use the person's profile below to point out personal risks (allergies, illnesses, their own medicines).

You must never: give or change a dose, tell the person to start or stop a prescribed medicine, diagnose, or promise that something is safe. For any medicine choice say to ask a pharmacist or their doctor. If the question mentions chest pain, trouble breathing, stroke signs (face drooping, speech trouble, weakness on one side), fainting, vomiting blood, very high blood pressure (180/110 or more) or very low sugar, start with: call 103 now. If unsure, say so plainly.

Return only a JSON object {"reply": "..."} with no markdown.`

app.post('/api/medicine-ask', express.json({ limit: '4kb' }), async (request, response) => {
  const question = typeof request.body?.question === 'string' ? request.body.question.trim() : ''
  if (!question || question.length > 500) return response.status(400).json({ error: 'Question must be between 1 and 500 characters.' })
  const language = request.body?.language === 'ru' ? 'ru' : 'hy'
  const list = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').map(item => item.slice(0, 60)).slice(0, 12) : []
  const context = request.body?.context ?? {}
  const profile = [
    `Illnesses: ${list(context.conditions).join(', ') || 'not given'}`,
    `Allergies: ${list(context.allergies).join(', ') || 'none given'}`,
    `Own medicines: ${list(context.medicines).join(', ') || 'none given'}`,
    `Recent diary: ${typeof context.recent === 'string' ? context.recent.slice(0, 200) : 'none'}`,
  ].join('\n')
  try {
    const upstream = await fetch((process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434') + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || 'qwen3.5:4b', stream: false, think: false, format: 'json',
        options: { num_predict: 320, temperature: 0.2 },
        messages: [
          { role: 'system', content: medicineSystemPrompt(language) + '\n\nProfile of the person asking:\n' + profile },
          { role: 'user', content: question.replace(/\d{5,}/g, '[redacted]') },
        ],
      }),
      signal: AbortSignal.timeout(90000),
    })
    const payload = await upstream.json() as { message?: { content?: string }; error?: string }
    if (!upstream.ok) return response.status(502).json({ error: payload.error || 'Local Qwen model failed.' })
    const answer = JSON.parse((payload.message?.content || '').trim()) as { reply?: unknown }
    if (typeof answer.reply !== 'string' || !answer.reply.trim()) return response.status(502).json({ error: 'Local Qwen response failed validation.' })
    return response.json({ text: answer.reply.trim().slice(0, 1500) })
  } catch {
    return response.status(503).json({ error: 'Local Qwen is not responding. The built-in medicine guide still works.' })
  }
})

app.post('/api/tts', express.json({ limit: '4kb' }), async (request, response) => {
  const key = process.env.AZURE_SPEECH_KEY
  const region = process.env.AZURE_SPEECH_REGION
  const text = typeof request.body?.text === 'string' ? request.body.text.trim() : ''
  if (!text || text.length > 1000) return response.status(400).json({ error: 'Text must be between 1 and 1000 characters.' })
  const language = request.body?.language === 'ru' ? 'ru' : 'hy'
  const voiceStyle = request.body?.voice === 'male' ? 'male' : 'female'
  const speed = request.body?.speed === 'normal' ? 'normal' : 'slow'
  if (!key || !region) {
    // No keys: Armenian uses the free offline voice; Russian uses the computer's own voice in the browser.
    if (language !== 'hy' || !freeVoiceEnabled) return response.status(503).json({ error: 'Speech is not configured for this language.' })
    try {
      const wav = await synthesizeArmenian(text, speed)
      response.setHeader('Content-Type', 'audio/wav')
      return response.send(wav)
    } catch (error) {
      console.warn('[voice] Free Armenian voice failed:', error instanceof Error ? error.message : error)
      return response.status(503).json({ error: 'The free Armenian voice is not ready yet.' })
    }
  }
  const ssml = buildSpeechSsml(text, language, voiceStyle, speed)
  try {
    const upstream = await fetch('https://' + region + '.tts.speech.microsoft.com/cognitiveservices/v1', {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      },
      body: ssml,
      signal: AbortSignal.timeout(20000),
    })
    if (!upstream.ok) return response.status(502).json({ error: 'Speech provider failed.' })
    response.setHeader('Content-Type', 'audio/mpeg')
    return response.send(Buffer.from(await upstream.arrayBuffer()))
  } catch {
    return response.status(502).json({ error: 'Speech service is unavailable.' })
  }
})

app.listen(Number(process.env.PORT ?? 8787), '127.0.0.1')
if (freeVoiceEnabled && !(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION)) warmUpPiper()
if (sttProviderName === 'local') warmUpLocalStt()






