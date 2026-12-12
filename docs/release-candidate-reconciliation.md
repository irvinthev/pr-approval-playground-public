# Release candidate reconciliation — v0.2.1

December 12, 2026. Working branch, not release authorization.

## Earlier PR dispositions

| PR | Disposition for this candidate | Rationale and retained work |
|---|---|---|
| #235 | Selective reuse | Retain directional risk links and eight assurance-area links on both root entry pages, adapted to the existing 21-record catalog. No nonexistent R22 target. Explicit partial overlap for packages, correlated review failures, identity compromise and persistent memory. No identifier equivalence or engine unification. |
| #233 | Defer | Proposed R22 and five-theme library expansion are a separate scope change. The current candidate preserves the 21 shared records and existing RR memory scenario; revisit the coverage gap after independent assessment. |
| #234 | Defer with #233 | Focused-detail and typography changes depend on the unmerged 22-record branch. No wholesale library replacement. |
| #227 | Defer | Global SG renaming touches multiple exports, aliases and tests. Preserve FG, WEB15, WB16 and OBJ provenance distinctions; no identifier migration in this release. |
| #215 | Superseded design direction for this release | Older five-chapter replacement conflicts with the current four-page root and retired V2 assessor compatibility route. Retain original branch for history. |
| #212 | Superseded design direction for this release | Teaching-first intent retained in six-step overview; do not restore competing navigation or old simulation container. |
| #213 | Defer | Expandable provision-level source mapping is separate; requires source accuracy and compatibility review. |
| #194 | Defer | Protected deployed-preview workflow involves separate secret-bearing infrastructure. Current static QA is useful but does not validate protected API behavior. No credentials or deployment-protection changes. |

No older PR is merged, closed or deleted by this disposition. Preserve their branch history. Do not merge them wholesale into this candidate.

## Source review — limited to the current methodology rationale

- [NIST AI RMF 1.0 Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/) (2023): MAP 1, MANAGE 1 and 2 support context-specific assessment, deployment decisions, alternatives and response/deactivation. They do not prescribe this six-step method, an AI approval architecture or a universal human-review requirement.
- [NIST December 9, 2026 announcement](https://www.nist.gov/news-events/news/2026/12/nist-drafts-updated-super-intelligence-risk-management-framework-seeks): SI RMF 2.0 is an initial public draft. Retain explicit AI RMF 1.0 references; track the draft separately, do not treat it as final or silently remap existing provisions.
- [NIST SSDF publication status](https://csrc.nist.gov/Projects/ssdf/publications): SP 800-218 v1.1 is final; v1.2 is listed as draft (December 17, 2025). Secure development practices inform the assessment, not proof of an implemented control.
- [GitHub ruleset documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) and [creating rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository): check issuer restrictions and bypass configuration can affect actual enforcement. Inspect effective configuration and alternate routes; feature documentation is not evidence of this project's or any organization's effective controls.
- [SLSA v1.2 verifying artifacts](https://slsa.dev/spec/v1.2/verifying-artifacts): artifact digest, signature, trust roots and expected provenance support lineage claims, not semantic correctness. DR-01 is not a SLSA implementation.

Checked December 12, 2026. This is a targeted rationale/status check, not comprehensive validation of the inherited risk library or all historical citations. The six-step method, pilot requirements and decision record are original project recommendations, not provisions attributed to these sources. No inference of independent reviewer agreement or operating effectiveness.

## Release gate

Candidate must have exact-commit regression results and visual QA, all related reference links validated, public-safe content review, and reproducible experimental evidence before claiming experiment results. Independent practitioner review must be obtained or the release must explicitly remain a working educational draft without claims of independent validation. Full provision-level and historical source checking remains outstanding. Human author reviews final intended scope and authorizes merge/promotion. Main, production aliases, protected services and legacy branches remain unchanged pending that decision.

Current research candidate v0.2.1; historical website labels retained for compatibility. Do not use a higher version number to imply more assurance.
