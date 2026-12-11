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
