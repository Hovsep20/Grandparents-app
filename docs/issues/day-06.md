# Day 6 — Armenian TTS and accessibility

- [x] Add slow/normal speech and male/female voice settings in Armenian and Russian.
- [x] Add a repeat button, visible text fallback, server-side Azure SSML, and fixed-phrase pre-generation script.
- [x] Cache fixed audio assets when available; do not cache dynamic speech containing names or amounts.
- [ ] Generate fixed audio and smoke-test Azure playback after credentials are configured.
- [x] Run unit tests, production build, TypeScript check, and service-worker syntax check.

Verification: 19 tests pass, the production build and TypeScript check succeed, and `app/public/sw.js` passes `node --check`. No Azure credentials are configured, so actual Azure playback and generated audio remain unverified.
