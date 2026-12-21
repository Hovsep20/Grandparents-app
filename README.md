<p align="center">
  <img src=".github/readme/banner.jpg" alt="Tatik · Տատիկ: source code of a voice-first app for older adults in Armenia" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-183a2c?style=flat-square&logo=react&logoColor=white" alt="React 18">
  <img src="https://img.shields.io/badge/TypeScript-5-183a2c?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Vite-6-183a2c?style=flat-square&logo=vite&logoColor=white" alt="Vite 6">
  <img src="https://img.shields.io/badge/Express-5-183a2c?style=flat-square&logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/tests-87%20passing-2f6b40?style=flat-square&logo=vitest&logoColor=white" alt="87 tests passing">
  <img src="https://img.shields.io/badge/PWA-installable-c98a3b?style=flat-square" alt="PWA">
  <img src="https://img.shields.io/badge/languages-Armenian%20%C2%B7%20Russian-c98a3b?style=flat-square" alt="Armenian and Russian">
</p>

<p align="center">
  <a href="#-screens">Screens</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-api">API</a> ·
  <a href="#-project-structure">Structure</a> ·
  <a href="#-tests">Tests</a> ·
  <a href="#-privacy-and-safety">Privacy</a>
</p>

---

**Tatik** (Տատիկ, "Grandma" in Armenian) is the working prototype of our Human–Computer Interaction course project. It is a voice-first Progressive Web App that helps older adults in Armenia stay in touch with family, pay bills, manage medicines, read official papers, book services and recognise phone scams, with big buttons, spoken answers and a family safety net.

> 📚 **Full project report** (research, survey, interviews, personas, 5 Whys, features, prototype documentation and pitch film): **[VSV2069/Tatik_HCI](https://github.com/VSV2069/Tatik_HCI)**

> [!NOTE]
> All data in this prototype is simulated. No real payments, pharmacy orders, calls or messages are made, and every screen is marked as a demo.

## 📱 Screens

<p align="center">
  <img src=".github/readme/screens.jpg" alt="Home, Family, Bills confirmation, Scam Shield warning, Calm Mode and Family dashboard screens" width="100%">
</p>
<p align="center">
  <img src=".github/readme/screens2.jpg" alt="Medicine reminders, document reader, services, presenter mode, usability study console and settings screens" width="100%">
</p>
<p align="center"><sub>Screenshots of this code running locally (<code>npm run dev</code>), Armenian interface, 400 px phone width.</sub></p>

## ✨ Features

| | Feature | What it does | Code |
|:---:|---|---|---|
| 🏠 | **Home** | Six fixed tiles, greeting card, Calm Mode button and a voice bar that is always at the bottom | [`app/src/main.tsx`](app/src/main.tsx) |
| 👨‍👩‍👧 | **Family** | One-tap calls, missed-call card, voice messages with confirmation | [`FamilyCalls.tsx`](app/src/features/FamilyCalls.tsx) |
| 🧾 | **Bills** | Bills read aloud, explicit **Yes / No** before paying, daily limit and undo | [`Bills.tsx`](app/src/features/Bills.tsx) |
| 💊 | **Medicine** | Morning, afternoon and evening reminders, missed-dose alerts | [`CareFlows.tsx`](app/src/features/CareFlows.tsx) · [`reminders.ts`](shared/care/reminders.ts) |
| 📄 | **Read a document** | Camera or typed text, a plain summary that keeps the original lines and marks low confidence | [`DocumentReader.tsx`](app/src/features/DocumentReader.tsx) · [`summarize.ts`](shared/documents/summarize.ts) |
| 🏛 | **Services** | Book a demo doctor visit or a ride to the clinic | [`CareFlows.tsx`](app/src/features/CareFlows.tsx) |
| 🛟 | **Scam Shield** | Weighted rules (code request, pension "error", relative in danger, blocked card…) with a threshold of 4; full-screen warning with **Call Aram** and **Block the number** | [`ScamShield.tsx`](app/src/features/ScamShield.tsx) · [`rules.ts`](shared/scam/rules.ts) |
| 🫶 | **Calm Mode** | Opens from a button or distress phrases; 20-second countdown, then a family alert if sharing is on | [`CalmMode.tsx`](app/src/features/CalmMode.tsx) |
| 📊 | **Family dashboard** | Relatives see only event categories, never amounts, texts or recordings; synchronised across tabs | [`FamilyDashboard.tsx`](app/src/features/FamilyDashboard.tsx) · [`familySync.ts`](app/src/services/familySync.ts) |
| 🎤 | **Voice** | Record on demand, speech recognition with fallbacks, Armenian / Russian speech output | [`app/src/voice/`](app/src/voice) · [`server/src/voice/`](server/src/voice) |
| 🎬 | **Presenter mode** | Four demo scenarios for the defence, with a reset | [`PresenterView.tsx`](app/src/features/PresenterView.tsx) |
| 🧪 | **Usability study** | Consent, coded participants, touch / voice / navigation logging, SUS score and CSV export | [`StudyConsole.tsx`](app/src/features/StudyConsole.tsx) · [`metrics.ts`](shared/study/metrics.ts) |
| ⚙️ | **Settings** | Armenian ↔ Russian, bigger text, hold-to-talk, voice and speed, pause family sharing | [`app/src/main.tsx`](app/src/main.tsx) |

## 🏗 Architecture

```mermaid
flowchart LR
    U(["Older adult<br>touch or voice"]) --> PWA

    subgraph PWA["React PWA · app/"]
        HOME["Home · 6 tiles"] --> FEAT["Features<br>Family · Bills · Medicine<br>Documents · Services · Scam Shield"]
        VOICE["Voice input<br>recorder · recognizer"]
        CALM["Calm Mode"]
        STORE[("Zustand<br>local preferences")]
    end

    SHARED["shared/<br>strings hy · ru<br>design tokens<br>scam rules · care logic"] -.-> PWA

    PWA -->|/api| API

    subgraph API["Express server · server/ · 127.0.0.1:8787"]
        STT["/api/stt"]
        ASSIST["/api/assistant"]
        TTS["/api/tts"]
        FAM["/api/family/events"]
    end

    ASSIST --> OLLAMA[("Ollama<br>qwen3.5:4b<br>local")]
    STT --> STTP["STT provider<br>OpenAI or mock"]
    TTS --> AZ["Azure neural voices<br>hy-AM · ru-RU"]
    FAM --> DASH["Family dashboard"]

    style PWA fill:#fffaf0,stroke:#183a2c,color:#183a2c
    style API fill:#e5eddf,stroke:#183a2c,color:#183a2c
    style SHARED fill:#fae5ba,stroke:#c98a3b,color:#183a2c
```

### Voice pipeline and fallbacks

Voice never works alone: every step has a fallback, and nothing is paid or sent without a confirm screen.

```mermaid
flowchart TD
    A["🎤 Tap or hold the microphone"] --> B["Record 16 kHz mono in memory"]
    B --> C{"Server STT<br>configured?"}
    C -->|yes| D["/api/stt · audio is not saved"]
    C -->|no| E{"Browser speech<br>recognition?"}
    D --> F["Normalize Armenian / Russian text"]
    E -->|yes| F
    E -->|no| G["⌨️ Typed input opens"]
    G --> F
    F --> H{"Command?"}
    H -->|time · pause sharing · calm words| I["Handled on the device"]
    H -->|other question| J["/api/assistant · local Qwen"]
    I --> K["🔊 Large text + speech"]
    J --> K
    K --> L{"Speech output"}
    L --> M["Cached phrase audio"]
    L --> N["/api/tts · Azure"]
    L --> O["Device voice"]
```

## 🚀 Quick start

Requirements: **Node.js 22.9+** (the dev script uses `--env-file-if-exists`). Optional: **[Ollama](https://ollama.com)** for the local assistant.

```sh
git clone https://github.com/Hovsep20/Grandparents-app.git
cd Grandparents-app
npm install
npm run dev
```

Open **http://localhost:5173**. The Express API listens on **127.0.0.1:8787** and Vite proxies `/api` to it.

**Local assistant (optional).** Start Ollama and install the model:

```sh
ollama pull qwen3.5:4b
```

**Cloud speech (optional).** Copy `.env.example` to `.env` and add keys for OpenAI speech recognition or Azure text-to-speech. Keys stay on the server. Without keys, browser speech recognition and typed input still work. Restart the dev server after changing `.env`.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Express API and Vite dev server together |
| `npm test` | Runs all Vitest tests |
| `npm run build` | Production build of the PWA |
| `npm run preview` | Serves the production build |
| `npm run tts:generate` | Pre-generates fixed Armenian / Russian phrases (needs Azure keys) |

### App routes

| Route | Screen |
|---|---|
| `/` | Home |
| `/elder/family` · `/elder/bills` · `/elder/paper` · `/elder/medicine` · `/elder/services` · `/elder/help` | The six home sections |
| `/family` | Family dashboard (the relative's view) |
| `/admin` | Presenter mode |
| `/study` | Usability study console |
| `/settings` | Settings |

## 🔌 API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Server status |
| `POST` | `/api/stt` | Speech to text from a WAV recording (max 2 MB, not stored) |
| `POST` | `/api/assistant` | Short, safe answer from the local Qwen model |
| `POST` | `/api/tts` | Armenian or Russian speech (Azure neural voices) |
| `GET` · `POST` | `/api/family/events` | Read or publish family dashboard events |

## 🗂 Project structure

```
Grandparents-app/
├── app/                    React PWA (Vite root)
│   ├── public/             manifest, service worker, icons
│   └── src/
│       ├── main.tsx        routes, home, settings, preferences
│       ├── features/       Bills, FamilyCalls, ScamShield, CalmMode, DocumentReader,
│       │                   CareFlows, FamilyDashboard, PresenterView, Study… + tests
│       ├── services/       familySync, studyLogger
│       └── voice/          recorder, recognizer, VoiceInput, sayText + tests
├── server/
│   ├── src/                Express API, STT adapters (OpenAI, mock), TTS
│   └── scripts/            benchmark-stt, generate-audio
├── shared/                 code used by both app and server
│   ├── strings/            Armenian and Russian texts, voice phrases
│   ├── scam/               scam rules and 15 sample messages
│   ├── care/ · documents/  medicine reminders, wellbeing, document summaries
│   ├── data/               demo bills, family, events
│   ├── study/              study metrics and types
│   └── design-tokens.ts    tap sizes, text sizes, colours
├── data/voice-test/        place for consented benchmark recordings
└── docs/                   Obsidian vault: roadmap, decisions, architecture, defence, issues
```

## 🧪 Tests

**87 tests in 19 files pass** (`npm test`, checked on 21 December 2026). They cover bills and undo, Scam Shield rules, Calm Mode, medicine reminders, wellbeing check-ins, document summaries, family sync, voice normalization, privacy commands, the recorder, STT and TTS adapters, presenter mode, demo reset, study logging and SUS metrics.

Speech recognition accuracy has **not** been measured yet: it needs consented recordings of older Armenian speakers. See [`docs/VOICE_BENCHMARK.md`](docs/VOICE_BENCHMARK.md).

## 🔒 Privacy and safety

| Rule | How the code does it |
|---|---|
| Sharing is opt-in | Family sharing is **off by default** and can be paused by voice («Դադարեցրու կիսումը») or in Settings |
| Minimal sharing | The dashboard receives event categories only, never amounts, message texts or recordings |
| No stored audio | Recordings stay in memory; the server does not save audio |
| Local AI | The assistant runs on the local machine through Ollama |
| Keys stay on the server | `.env` is git-ignored; only `.env.example` is committed |
| Forgiving actions | Explicit Yes / No before paying, undo after actions, cancellable Calm Mode countdown |
| Honest demo | All data is simulated and marked "demo" |

## 🎨 Design rules

| Rule | Value |
|---|---|
| Tap targets | at least **72 px**; home tiles at least **150 px** |
| Choices per screen | at most **6** (Hick's law) |
| Text | body **22 px**, headings **32 px**, optional bigger text |
| Colours | ink `#183a2c` on paper `#fffaf0`; amber for attention; terracotta only for emergency |
| Languages | Eastern Armenian by default, Russian in one tap |

Design tokens: [`shared/design-tokens.ts`](shared/design-tokens.ts) · UI concepts: [Canva](https://canva.link/cry50o33evxox9k) · Planning notes: open [`docs/`](docs) as an Obsidian vault ([roadmap](docs/ROADMAP.md), [decisions](docs/DECISIONS.md), [architecture](docs/ARCHITECTURE.md), [defence](docs/DEFENSE.md)).

---

<p align="center">
  <img src=".github/readme/logo.svg" width="48" alt="Tatik logo"><br>
  <b>Tatik · Տատիկ</b><br>
  <i>Independence, without depending on others.</i><br>
  <sub>Human–Computer Interaction course project · 2026 · <a href="https://github.com/VSV2069/Tatik_HCI">Project report</a></sub>
</p>
