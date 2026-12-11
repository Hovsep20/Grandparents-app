# Consented voice benchmark recordings

Place each consented, anonymized 16 kHz mono WAV beside a UTF-8 `.txt` file with its expected transcript, using the same filename stem (for example `P01_C01.wav` and `P01_C01.txt`). Use participant codes only. Do not add names or other identifying data.

Run from the project root with `node --import tsx server/scripts/benchmark-stt.ts`. The default benchmark checks `mock,openai`; set `STT_BENCHMARK_PROVIDERS` to a comma-separated list to choose adapters. OpenAI audio is transmitted to the configured provider, so only run it on recordings with informed consent. Mock results are pipeline checks, not accuracy evidence.
