# Day 5 - STT adapters and benchmark

- [x] Add a provider interface, OpenAI adapter, and deterministic mock adapter behind `STT_PROVIDER`.
- [x] Add a benchmark script for WER, CER, and latency using anonymized WAV/transcript pairs.
- [ ] Measure real accuracy when consented recordings from older Armenian speakers exist; do not treat mock data as evidence.
- [x] Route recorded WAV audio to the configured server provider first, then use browser speech recognition and finally the text input when STT is unavailable.
- [x] Run the relevant tests and production build; record results and blockers.

Verification: 16 tests pass and `npm run build` succeeds. The benchmark correctly reports no measured accuracy when there are no consented recordings. Real WER/CER remains open until those recordings exist.
