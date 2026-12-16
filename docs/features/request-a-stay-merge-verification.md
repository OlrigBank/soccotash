# Request a stay — merge verification

Verified on 16 December 2026 for `feature/refine-request-a-stay` targeting
`development`. The active development ruleset requires a PR, resolved review
threads and the GitHub Actions `validate` check. All PR-triggered workflow suites
were also run locally, beyond the minimum required status.

Checks used clean feature-only checkouts, Node 24.22.1, UTC process time (matching
GitHub Ubuntu runners), and a dedicated disposable PostgreSQL 17 container.
No live calendar, notification or payment provider was used. Existing unrelated
working-tree changes were excluded.

| Check | Final result |
| --- | --- |
| lifecycle | Passed (293) |
| integration | Passed (53) |
| astro-check | Passed |
| build | Passed |
| welcome-history | Passed |
| capture-and-dates | Passed (27) |
| airbnb-import | Passed (7) |
| airbnb-date-integration | Passed (3) |
| reservation-export | Passed (12) |
| reservation-export-integration | Passed (2) |
| pricing-browser | Passed (24) |
| welcome-content | Passed |
| public-experience | Passed (373) |
| booking-browser | Passed (5) |
| admin-booking | Passed (9) |
| booker-accounts | Passed (36) |
| payment-layout | Passed (12) |
| request-journey | Passed (30) |
| payment-completion | Passed (3) |
| public-booking-journey | Passed (9) |
| planner-regression | Passed (3) |

The public suite has seven expected viewport-specific skips; capture/date tests
have one existing guarded skip. Public tests ran at 320 × 800, 390 × 844,
768 × 1024 and 1440 × 900. Existing browser inspection and Lighthouse evidence is
recorded in [the feature record](request-a-stay-panel-trial.md) and
[the payment documentation](../booking-payment-page.md).

Source-contract, footer and stay-summary assertions were updated to exercise the
shared selector and new continuation label. A stale public test server was
avoided by rerunning the complete suite in a separate clean checkout on a fresh
port; the final run passed 373 tests. Runtime application behaviour was unchanged
during merge verification.

Raw local logs: `/tmp/soccotash-merge-results/`; the final matrix summary is
`final-status.json`. This record covers local verification; GitHub checks run
again on the PR commit. No merge or production deployment is included.
