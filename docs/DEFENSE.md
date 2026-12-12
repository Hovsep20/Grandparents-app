# Tatik · HCI defense

[[ROADMAP|20-day plan]] · [[DECISIONS|Design decisions]] · [Canva UI concepts](https://canva.link/cry50o33evxox9k)

## Frontend and backend

- **app** contains the React home, language and text-size settings, and PWA shell.
- **shared** contains Armenian and Russian strings, tile order, and accessibility tokens.
- **server** contains the Express mock API entry point.

## Five-minute walkthrough

1. **Home (30 sec):** show the six large choices, language switch, and voice entry. Explain that typed input is the fallback when microphone access is unavailable.
2. **Scam Shield (60 sec):** open Help, choose a suspicious SMS sample, and point out the weighted explanation. The sample is simulated; the prototype does not block real senders.
3. **Calm Mode (60 sec):** return Home, open Calm Mode, start the 20-second countdown, and cancel it. For the family demo, enable sharing first, let a countdown finish, then press the family release action in `/family`.
4. **Document reader (60 sec):** select one of six Armenian/Russian/English samples, create the deterministic summary, and show the low-confidence and medicine wording. Try camera OCR only if the browser exposes `TextDetector` and camera permission is available.
5. **Bills and care (60 sec):** demonstrate the payments summary (Listen), the unusual water bill warning, a simulated bill read-back/undo, the daily limit → Aram approval → pay flow, and the appointment undo. In Medicine, show the suggestions, mark a dose taken (and undo), find metformin and reserve it, and ask "Կարո՞ղ եմ իբուպրոֆեն խմել" to show personal warnings. State clearly that no payment, pharmacy order or real appointment is created and that the medicine helper is not medical advice.
6. **Study/export (60 sec):** show the consent screen, enter a coded ID such as `P-2048`, run a short session, finish it, complete the SUS questions, and download the CSV.

## Reproducible setup

From the `Tatik` project folder, run `npm run dev`, then open `http://localhost:5173`. The assistant service requires its configured local Ollama model. Keep camera and microphone permissions optional; the demo provides manual input fallbacks.

## Measured and unmeasured results

- Latest automated run: production build succeeds, all 87 Vitest tests pass, TypeScript check passes, and the service-worker script parses.
- Payments, pharmacy stock and reservations, family calls, SOS, appointments, and family alerts are simulated. No real-world action is performed.
- The medicine catalogue (19 medicines) and its interaction rules were written for the demo and have not been reviewed by a pharmacist or doctor.
- No consented older-adult recordings or usability-study sessions are included. STT accuracy, SUS outcomes, and task success rates are not measured.
- OCR uses the browser `TextDetector` only when present. This project does not bundle an OCR engine; multilingual live recognition has not been verified.
- Missed-dose detection and the noon check-in run only while their app page is open (the Home badge updates while the app is open). The service worker caches the app shell, but server API features do not work offline.
- Lighthouse/Playwright, Android permission behavior, 360–430 px visual review, tablet review, and a live defense rehearsal remain to be run on the target devices.

## Screenshot checklist

Capture the real app on the presentation device after confirming that demo labels and sample data are visible: Home, Scam Shield warning, Calm Mode countdown, document summary, appointment undo, and presenter scenario grid. Do not present generated mockups as product screenshots.


[[ARCHITECTURE|Architecture diagrams]]
