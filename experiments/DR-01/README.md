# DR-01: Historical decision reconstruction

This is the original synthetic protocol and runner with byte-identical original result and execution-log records, retained in the release review branch. The source and protocol hashes were recorded before the initial local execution, not independently timestamped or preregistered. The separate original ZIP contains the full generated packet set and original evidence manifest. The generated packets are not tracked here; the runner reproduces them.

## Reproduce in an isolated working copy

Tested with Python 3.13.5 and cryptography 46.0.4 (see environment.txt). Obtain the dependency through your approved package source. Do not install or run experimental code in a production environment. From a temporary copy of this directory:

```sh
sha256sum -c preexecution.sha256
python run.py > reproduced.log
sha256sum -c expected-generated.sha256
cmp execution.log reproduced.log
```

The runner overwrites results.json and generates packets.json. It should exit successfully and reproduce 14/14 expected vectors, 70 individual assertion results. Original results.json and execution.log are tracked as references; expected-generated.sha256 records the original output hashes. The original ZIP SHA-256 is a41674a4568dd4ca97ee65ff0845829947c13af4ecac299acbf09657978b98d0.

## What this does and does not establish

Role-specific Ed25519 signatures are actually verified with deliberately public, deterministic fixture keys. Never use these keys outside this synthetic exercise. All identities, timestamps, roles, contexts, source/artifact hashes and observations are synthetic. Digests are hashes of labels, not executable artifacts. Role separation is simulated, not independently administered.

The weak comparator accepts a provider approval flag and validation reference without signature checks; 13/14 fixtures satisfy it. The structured comparator evaluates minimum record, historical authority, execution linkage, reconciliation of a finite supplied population, and business outcome. Three cases have no contradicted or insufficient axes, including D08 with no execution. These deliberately constructed counts are not a real-world detection rate or a statistical comparison of humans and AI.

D09 is a legitimate recorded denial followed by execution; authority assesses the decision criteria and does not endorse the executed action. D12 invalid provider signature leaves provider-dependent claims insufficient; separate synthetic billing evidence may support the limited outcome observation. D10 shows that authority and lineage can be supported even when outcome is wrong.

The outcome checker compares values but does not validate target/decision identity beyond the one-target fixture. Malformed schemas, wrong-target association, replay, clock trust, validation quality, mapping authority, context semantics and key administration require additional challenge before any practical reuse. Matching finite supplied events does not prove real population completeness. The same author constructed the fixtures, expected outcomes and evaluator; no independent validation or live agent, production systems, real build or confidential material. This is not a SLSA implementation, production verifier, certification or assurance opinion.
