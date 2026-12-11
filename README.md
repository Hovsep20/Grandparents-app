# Tatik · Տատիկ

Prototype for an HCI course. All data is simulated.

```sh
npm install
npm run dev
```

Open http://localhost:5173. Express listens on localhost:8787 by default. Use `npm test` and `npm run build` to verify changes.

Open the `docs` folder as a vault in Obsidian for the roadmap, decisions, and defense notes. [Canva UI concepts](https://canva.link/cry50o33evxox9k).

This prototype uses simulated data only. The six feature routes are still placeholders while the voice pipeline is being built.


The microphone records 16 kHz mono audio in memory. It tries the configured server STT provider first, then browser speech recognition, then opens typed input. The server does not save audio.

## Local Qwen assistant and speech setup

Ollama must be running on this computer with `qwen3.5:4b` installed. Tatik sends recognized text to local Ollama for a short, safe reply. Copy `.env.example` to `.env` to enable cloud STT or Azure TTS; keys stay on the server. Without keys, browser speech recognition and typed input remain available. Run `npm run tts:generate` to pre-generate fixed Armenian/Russian phrases after adding Azure Speech credentials. Generated audio is cached by the PWA after it is fetched. Restart the development server after changing environment values.

## Voice troubleshooting

Open **Settings → Voice → Voice check** (Կարգավորումներ → Ձայն → Ձայնի ստուգում). It shows what works on this computer and lets you test the speaker and the microphone.

- **Armenian read-aloud works without any keys.** On the first `npm run dev` the server downloads a free Armenian voice once (Piper `hy_AM-gor-medium`, about 63 MB, needs internet that one time) into `server/models/`. After that it works offline on this computer. If the Voice check says the voice is still downloading, wait a few minutes and press **Test voice**. Russian read-aloud uses the computer's own Russian voice (on a Mac: Milena).
  Optional: for the higher-quality Azure voices, put `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` in `.env`. To turn the free voice off, set `FREE_ARMENIAN_VOICE=off`.
- **Armenian speech recognition also works without keys.** On the first `npm run dev` the server downloads a free Armenian recognizer once (Whisper Small fine-tuned for Armenian, about 410 MB) into `server/models/`, then it works offline. While it downloads, and for Russian speech, the browser's own recognition is used: open the app in **Google Chrome** and allow the microphone for `localhost`. If the message says the microphone works but recognition does not, the browser's recognition service is the problem; the free recognizer takes over once it is ready (see Voice check). Optional: set `OPENAI_API_KEY` for the most accurate cloud recognition.
- **Answers to free questions** need Ollama running with `qwen3.5:4b`. Without it, simple commands still work: the time, "Գրիր Արամին …", Calm Mode and pausing sharing.
