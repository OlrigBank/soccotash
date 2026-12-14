# Pre-merge verification — 14 December 2026

All workflows triggered by a pull request into development have passing local
equivalents for the current application and test changes. Hosted GitHub checks
must still run when the pull request is opened. No pull request, merge or
deployment was performed as part of this verification.

## Target and isolation

Branch: `feature/refine-landing-page`, committed HEAD `3c4217f`, plus the current
uncommitted booking-panel and test changes. Fetching development found
`c53653d` (PR #197), whose tracked file contents match that committed HEAD.
Consequently no development-only file changes are missing from the test base.

Tests ran in separate checkouts under `/tmp`, with PostgreSQL 17 in a dedicated
container on loopback port 5549 and separate disposable databases per suite.
No application `.env` or customer credentials were copied. The running Docker
development application and its database were not used for test mutations.
Node 22.23.4 matched `.node-version`; the Airbnb workflow was additionally run
under its explicit Node 24.22.1 requirement. UTC matched the GitHub runner's
system timezone; browser tests retained their configured British locale and
Europe/London timezone. Existing installed dependencies were reused through
symlinks; dependency manifests and lockfiles were not changed.

## Results

| PR check or suite | Result |
| --- | --- |
| Booking lifecycle | 293 passed |
| PostgreSQL integration | 53 passed |
| Astro check and production build | Passed on Node 22 and 24; zero errors/warnings, three existing hints |
| Welcome history and contact validation | Passed |
| Welcome edited/empty/invalid content and print builds | Passed |
| Full public experience | 367 passed, five existing viewport-specific skips |
| Controlled booking regression | Five passed |
| Administrator booking creation | Nine passed |
| Booker accounts | 36 passed across four widths |
| Payment layout | Six passed |
| Request journey | 30 passed |
| Payment completion | Three passed |
| Public booking journey | Nine passed |
| Holiday planner | Three passed |
| Airbnb capture and review dates | 27 passed; one existing private-evidence case skipped |
| Airbnb guided importer | Seven passed on both Node 22 and 24 |
| Airbnb date integration | Three passed |
| Reservation export unit and integration commands | Both passed |
| Historical pricing and export browser workflows | 24 passed on both Node 22 and 24 |
| Git whitespace validation | Passed |

The five public skips cover desktop-only hero assertions on narrower screens
and mobile-only disclosure assertions on wider screens. The Airbnb skip requires
private historical evidence available only in the owner checkout; it is also
absent from an ordinary clean GitHub checkout. No tests were removed, disabled
or newly skipped to achieve a passing result.

The live smoke workflow is manual/branch-triggered, not a development PR check.
The reservation-analysis workflow has path filters; none of those paths changed,
so it does not trigger for this work.

## Corrections found by the full run

- Updated the older bespoke continuation tests to wait for the prepared state
  and activate the single primary button instead of the removed duplicate link.
  Account, public booking and negotiated-offer coverage was retained.
- Updated source-contract assertions for the approved mobile grid and removal
  of the repeated compact bespoke introduction.
- The guided-import terminal test assumed a clearing escape sequence existed.
  `TERM=dumb` deliberately emits none, making `slice(-1)` inspect only the last
  character. The fixture now checks both dumb and xterm modes and verifies the
  label after the latest redraw, including while typing. Importer behaviour and
  secret-input protection were not changed.
- Booking and planner Playwright server commands now use Astro's `--ignore-lock`.
  This keeps agent-launched test servers in the foreground, under Playwright's
  ownership, instead of Astro auto-detaching them. The configured local port and
  CI's refusal to reuse an existing server remain in force.

An initial integration run in the host's local timezone exposed a pre-existing
planner DATE conversion mismatch. The full integration suite passed when rerun
in UTC, matching GitHub. Application date handling was not changed. Interrupted
account runs also left a fixture server occupying its port; that test-only
process was stopped before the successful fresh-database rerun.

## Evidence

Detailed logs, traces and reports remain locally in:

- `/tmp/soccotash-premerge-results/`
- `/tmp/soccotash-airbnb24-results/`
- `/tmp/soccotash-booking-rerun-results/`
- `/tmp/soccotash-premerge-20261214/test-results/`
- `/tmp/soccotash-airbnb24-20261214/test-results/`

Initial failed/interrupted logs are retained alongside successful reruns rather
than overwritten as evidence of a clean first pass. The final gate summary is
`/tmp/soccotash-premerge-results/final-gates.json`.
