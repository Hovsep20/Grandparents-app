# Day 8 — Bills and payment undo

- [x] Add four simulated utility bills with AMD amounts and due dates.
- [x] Add spoken, visible read-back with large Yes/No actions before payment.
- [x] Add a daily limit, family-approval lock above the limit, a receipt, and a 10-second undo.
- [x] Save demo payment state in localStorage using the Armenia calendar day; no bank or utility API is called.
- [x] Test amount formatting, daily-limit decisions, day rollover, production build, and TypeScript.

Verification: 24 tests pass and the build/type check succeed. The 20,000 AMD daily limit is demo data chosen so a sequence of sample bills reaches the approval path.
- [ ] Run the changed flow and relevant tests. Record results and blockers.
