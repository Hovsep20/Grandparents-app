# Tatik — 20 working days

Each day ends with a runnable demo, tests for changed behavior, and a note in DECISIONS.md for material choices.

## Day 1 — Scaffold, tokens, bilingual Home and routes

- [x] Keep six bilingual tiles in fixed order and test translated labels/design limit.
- [ ] Manually verify tap sizes, route navigation, and mock API on the target browser.

## Day 2 — Recorder and input fallbacks

- [x] Test silence timeout and WAV encoding; keyboard and permission fallback are implemented.
- [ ] Manually verify tap/hold, keyboard, and microphone denial.

## Day 3 — Armenian normalization and contact slots

- [x] Test punctuation, transliterated/mixed utterances, and Armenian number parsing.
- [ ] Verify contact-slot matching with the intended contact phrases.

## Day 4 — Intent rules and dialogue

- [x] Validate Qwen intent labels and response shape.
- [ ] Build/run a 100+ utterance intent corpus and verify dialogue state transitions; current workspace has no such test set.

## Day 5 — STT adapters and benchmark

- [x] Wire the provider chain and benchmark tools; real WER/CER/latency remain pending consented recordings.

## Day 6 — Armenian TTS and accessibility

- [x] Implement accessible repeat, voice/speed preferences, dynamic Azure speech, and fixed audio generation; Azure playback smoke test awaits credentials.

## Day 7 — Family calls and voice messages

- [x] Implement the simulated call and voice-message flows; Android permission smoke test remains.

## Family chat (demo)

- [x] Group and per-contact chats with text, quick replies, stickers, photo, video and voice; confirm, undo, read-aloud and simulated replies are tested.
- [ ] Verify camera/gallery picker and voice recording on Android; review sticker and quick-reply wording with older users.
- [x] Family tools: write-by-voice command parser (Armenian, Russian, Latin), speed-call favourites (max 2), "I'm fine" check-in with undo, birthday reminder with one-tap greeting.
- [ ] Test the write-by-voice command with real recognised speech from older speakers.

## Day 8 — Bills and payment undo

- [x] Implement four simulated bills, read-back, family approval threshold, and undo; route remains fully simulated.

## Day 9 — Family dashboard and synchronization

- [x] Add consent-based dashboard and category-only sync; pairing and approval actions remain future tasks.

## Day 10 — Scam Shield

- [x] Add weighted rules, 15 localized examples, an amber warning, safe sample outcomes, and consented family alerts.

## Day 11 — Calm Mode

- [x] Implement home/voice triggers, 20-second cancelable countdown, family alert, and release acknowledgement.
- [ ] Manually verify full family flow across two devices.

## Day 12 — Camera and OCR

- [x] Add six language-labeled samples and browser TextDetector language hints.
- [ ] Verify live Armenian, Russian, and English OCR; no OCR engine is bundled and browser support is unconfirmed.

## Day 13 — Document summaries

- [x] Test deterministic summary fallback, low-confidence handling, and safe medicine wording.
- [ ] Review with older readers and real documents.

## Day 14 — Medicine and simulated services

- [x] Test reminder timing and implement missed alerts plus simulated appointment undo.
- [ ] Verify timed reminders on Android; there is no OS-level alarm.

## Day 15 — SOS, check-in and Memory Log

- [x] Test progress/noon privacy rules, private-memory refusal, and the visible sharing pause control.
- [ ] Review with older readers.

## Day 16 — Demo controls and presenter view

- [x] Add four presenter scenarios and a confirmed reset that preserves private notes.
- [ ] Rehearse the scenarios and manually verify reset on the presentation device.

## Day 17 — Study logging and consent

- [x] Test consent/code gating, active timer behavior, and category-only touch/voice/navigation logging.
- [ ] Run a real consented session and check device behavior.

## Day 18 — SUS, study charts and CSV

- [x] Test SUS score calculation, aggregate metrics, and coded CSV export.
- [ ] Review wording/export with participants.

## Day 19 — Android, offline and accessibility audit

- [x] Add 360–430 px/tablet breakpoints and reduced-motion support; run build/type/service-worker checks.
- [ ] Run Lighthouse/Playwright and visual Android/tablet review; those tools/devices are unavailable here.

## Day 20 — Defense rehearsal and delivery

- [x] Document a reproducible five-minute walkthrough and measured/unmeasured limitations.
- [ ] Rehearse live and capture real screenshots on the presentation device.


## Keyless voice

- [x] Speak Armenian without API keys using a free offline Piper voice, downloaded once.
- [x] Show the free voice status in Settings → Voice → Voice check.
- [x] Recognise Armenian speech without API keys with a free local Whisper model (browser recognition as backup).
- [ ] Measure local recognition accuracy on real recordings of older speakers and tune the command parser for its mistakes.
- [ ] Have native-speaking older adults rate the free voice's clarity against Azure.

## Payments for older adults

- [x] Summary with balance and Listen; bills sorted by due date with plain dates and due-soon badge.
- [x] Unusual-amount warning, working family approval above the daily limit, receipts with Send to family, earlier months.
- [x] Voice commands for pay (opens confirm), how much to pay, and card balance.
- [ ] Test with older adults whether the unusual-amount warning and the approval wait are understood.

## Medicine and health

- [x] Health page (illnesses, allergies, own medicines with times and pills left, doctor, problems) and a daily diary (feeling, blood pressure, pulse, sugar, symptoms).
- [x] Today hub with connected suggestions, dose marking with undo, missed-dose alert to family, and a Home badge.
- [x] Simulated pharmacy search: nearest open, cheapest, reserve or deliver, send to family, restock pills.
- [x] Medicine helper: offline guide with personal warnings and emergency signs, plus a short local Qwen answer.
- [x] Voice commands for readings, "I took my medicine", where to buy, and medicine questions.
- [ ] Have a pharmacist or doctor review the medicine texts, interaction rules and advice thresholds.
- [ ] Test with older adults whether the suggestions are understood and the dose buttons are used correctly.

