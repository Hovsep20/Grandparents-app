# Day 9 — Family dashboard and synchronization

- [x] Add a family dashboard with mock check-in/medicine status, event feed, and visible privacy explanation.
- [x] Keep sharing off by default; add a visible elder-controlled toggle and Armenian/Russian voice pause/resume commands.
- [x] Sync event categories over BroadcastChannel on one device and a five-second server poll across devices.
- [x] Keep event payloads to allow-listed categories and timestamps; never send audio, transcripts, amounts, or contact names.
- [ ] Add pairing/setup wizard and family-side approval actions in later milestones.
- [x] Test event validation, voice privacy commands, build, TypeScript, and service-worker syntax.

Verification: 26 tests pass and the build/type checks succeed. Two-device polling still needs a manual browser/device check.
- [ ] Run the changed flow and relevant tests. Record results and blockers.
