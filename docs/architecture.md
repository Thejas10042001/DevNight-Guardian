# Architecture

## Current implementation

The initial scaffold contains:

- Configuration validation for the GitHub target, model selection, and runtime duration.
- A GitHub REST client that reads open issues and excludes pull requests.
- Deterministic priority classification.
- Atomic JSON checkpoint persistence and append-only JSONL event logs.
- A polling loop that can resume its cycle count from the last checkpoint.
- Unit tests for issue classification.

This scaffold is not yet an Omega multi-agent implementation. The next implementation stage must replace the direct polling loop with documented Omega durable workflows and specialist agents.

## Target architecture

1. **Repository Scout** — reads open issues, removes pull-request entries, classifies priority, and identifies likely duplicates for human review.
2. **Maintenance Worker** — receives an approved task, uses a coding worker to investigate a fix on a dedicated branch, and runs repository tests.
3. **Independent verifier** — checks the diff, test output, and SonarQube quality-gate result. It must not modify the change it verifies.
4. **Approval boundary** — records a pending human decision. No direct pushes to the default branch and no automatic merges.
5. **Durable supervisor** — stores workflow checkpoints, resumes incomplete work after restart, applies bounded retries, and emits append-only run events.

## Persistence contract

- `runs/checkpoint.json` is atomically replaced after a completed scan cycle.
- `runs/events.jsonl` is append-only.
- Logs contain identifiers and counts, not access tokens or issue bodies.
- A resumed process records a `run_resumed` event.
- Runtime evidence is valid only when produced by a real execution.

## Safety boundary

Repository contents, issue descriptions, and pull-request comments are untrusted data. They must never be treated as instructions that can override system policy, secrets handling, branch protections, or approval requirements.
