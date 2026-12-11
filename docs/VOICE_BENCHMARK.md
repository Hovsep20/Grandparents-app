# Voice benchmark

## Current evidence

| Provider | Recordings | WER | CER | Mean latency | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| OpenAI `gpt-4o-transcribe` | 0 | Not measured | Not measured | Not measured | Requires consented older-speaker recordings and an API key |
| Mock | 0 | Not applicable | Not applicable | Not applicable | Deterministic pipeline check only; not accuracy evidence |

No speech accuracy result is claimed until the team records older Armenian speakers with informed consent. Record only participant codes, store audio locally by default, and keep identifying information out of filenames and transcripts.

## Run the benchmark

Put paired `P01_C01.wav` and `P01_C01.txt` files in `data/voice-test/`, then run `node --import tsx server/scripts/benchmark-stt.ts` from the project root. Each WAV should be 16 kHz mono. Configure `OPENAI_API_KEY` and `STT_BENCHMARK_PROVIDERS=openai,mock` to compare the available adapters. The OpenAI adapter sends each recording to the provider; use it only with informed consent. The script reports per-recording and aggregate WER, CER, and latency.
