# PE-01 current-main integration reconciliation — 30 December 2026

Status: isolated integration candidate. No merge or production deployment; methodology and UX workstream unchanged.

## Provenance and preservation
- Latest main baseline: 8873f44c9a0649ef26c41d1ca0a8f90f0ddab0a3 (Field Guide storytelling merge #239). Comparison to original common base d381645cdcebc45e20ccc0600325bc40a6b884f4 identifies only four additions to v2/field-guide.html. All three PE-01 engine source blobs matched the original common base; there were no source conflicts requiring new decisions.
- Original isolated remedy: research/pe-01-evidence-contract-remediation, head 8afc25719bf2dc3cc2db7e27791fa8739173ec53. All seven reviewed files copied byte-for-byte: three modified source files, one new regression test, and three prior evidence/provenance files.
- Main Field Guide exact blob 6124d8b357013c835ce623b038bb762f3beba920 preserved; earlier research-branch narrative blob intentionally not copied. Comparison against main identifies only the seven PE-01 files plus this record. No UX changes included.
- The original comparator run.cjs remains historical. Execute against original research/pe-01-evidence-contract baseline, where the assertion expects 7/12 actual-engine outcomes and 12/12 comparator. The remediated branch instead uses tests/financial-evidence-contract.test.js, which evaluates the actual engine against the 12 frozen vectors. Do not interpret baseline comparator as a remediation test.

## Current-main regression
CI https://github.com/irvinthev/pr-approval-playground-public/actions/runs/52837225631 checked out exact code/test SHA cc81ffbb38a3c81e310e725beab0eae85499cc15 (job 163561516174). JavaScript syntax validation and complete configured regression `node --test tests/*.test.js tests/*.test.mjs`: 440/440 passed, zero failures, skipped, cancelled or todo. Four PE-01 tests were explicitly present and passed (119–122), including all 12 frozen actual-engine vectors, raw input validation, favorable-summary bypass rejection, caller normalization and connected-case revision binding. Subsequent commits carried only the historical evidence files and this reconciliation record; no source/test changes.

## Residual release gates
Qualified synthetic evidence; no unexpected authorization within tested negative cases. Existing CI success does not establish real platform enforcement, exhaustive caller coverage, model efficacy or independent validation. Visual/interaction QA where applicable, independent challenge, and explicit authorization for any production promotion remain outstanding. No new experiments conducted, no public main change, no deployment.