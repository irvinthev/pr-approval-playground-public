# PE-01 remediation evidence — 30 December 2026

Status: isolated research candidate, not independently validated, not merged or deployed.

## Baseline and scope
Parent branch research/pe-01-evidence-contract at 8fd4a4c7f8188a15453f03bcb4d2e42198494ed7. Its original README.md and run.cjs remain unmodified, preserving expected 7/12 original and 12/12 comparator results. Run that comparator against the original branch, not the remediated engine. Candidate code/test revision ecd2315b583f612fe915561a493bfee1e4f181ae. The test fixture is fictional; no real model inference, external access, production permissions, or organization data.

The central technical evaluator now requires exact Boolean true for CI and repository eligibility, validates the raw evidence again at the resolver, and rejects a non-Boolean favorable technical summary. The scenario factory provides explicit known fictional defaults. Decision adapter preserves explicitly passed malformed values rather than coercing them to favorable flags/review labels; omission remains a deliberate fictional scenario default. Connected case passes the same revision-bound evaluated values through to the resolver. No claim about real-world evidence authenticity, issuer integrity, or complete operational authorization.

## Observed results
Node v24.24.0, read-only executor. Exact source fetched via GitHub connector and executed in an in-memory CommonJS module harness (no checked-out repository or full CI). Baseline run.cjs: independently re-executed 7/12 actual baseline matches, 12/12 strict comparator. Remediated actual engine: 12/12 frozen vectors match, including five baseline unexpected favorable results (string/numeric CI; absent/null/string repository allowlist) now blocked. Existing financial engine (11 tests) and decision engine (8 tests) suites: 19/19 passed. Added tests/financial-evidence-contract.test.js: 4/4 suites passed (original 12 vectors, invalid raw evidence and forged summary, malformed adapter values, connected-case legitimate/stale evidence). All four committed code/test files were fetched from the branch and confirmed byte-identical to the candidate tested. The in-memory harness is not the full CI run described below; no independent oracle, new blind cases, or practitioner validation.

## Reproduction and release gate
From this branch checkout, run:
```sh
node --test tests/financial-engine.test.js tests/decision-engine.test.js tests/financial-evidence-contract.test.js
```
## Full repository regression
GitHub Actions push run https://github.com/irvinthev/pr-approval-playground-public/actions/runs/52835996662 checked out exact code/test head ecd2315b583f612fe915561a493bfee1e4f181ae. JavaScript syntax checks passed; `node --test tests/*.test.js tests/*.test.mjs` returned 440/440 passing, 0 failures, 0 cancelled, 0 skipped, 0 todo. The job log explicitly records the four PE-01 subtests as passing (119–122). This is a complete run of the configured regression suite for the candidate commit, not an independent assessment or proof of production enforcement. Documentation added after that code/test head does not change runtime files.

Before any promotion, compare to current main, complete visual/interaction checks where applicable and independently challenge the evidence and assumptions. Static search and targeted route review are not proof of exhaustive caller coverage. Distinguish malformed explicit evidence from known synthetic defaults. No production control effectiveness or AI efficacy claim. Do not merge or publish without authorization.
