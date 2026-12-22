# Architecture

## Implemented in the current branch

- GitHub REST client reads open issues and excludes pull requests.
- Deterministic triage assigns critical, high, normal, or low priority and passes a bounded issue-body preview to the Scout.
- Two specialist agents are defined with Future AGI Omega: Repository Scout and Maintenance Worker.
- Each specialist is submitted through Omega's durable-run controller and processed by a durable worker backed by a file store.
- Omega durable runs use stale-run recovery; atomic JSON checkpoints and append-only JSONL events record monitoring progress.
- Omega Memory persists prior scan summaries in an encrypted file store and supplies bounded historical context to agents.
- A generated morning report summarizes the latest cycle in Asia/Kolkata time.
- Omega model routing is configurable: hosted OpenAI or local Ollama (`ollama:<model>`).
- Expired monitoring windows are marked and a fresh run window starts instead of remaining stuck on an old checkpoint.
- GitHub Actions runs TypeScript type-checking and unit tests and can provision Ollama for a local-model run.

The Maintenance Worker currently produces an investigation plan only. It does not edit a target repository, create a branch, or open a pull request. Tirion has not yet been used to build or operate this repository; actual Tirion coding-agent delegation is not implemented.

## Target workflow

1. **Repository Scout** — inspect issue snapshots, classify priority, and flag likely duplicates for human review.
2. **Maintenance Worker** — prepare a bounded investigation plan for a selected issue.
3. **Coding worker integration** — future stage: delegate approved code changes to the required coding tool, on an isolated branch.
4. **Independent verifier** — future stage: run tests and inspect SonarQube quality-gate results independently.
5. **Human approval** — review pull requests. No direct pushes to the default branch and no automatic merges.

## Persistence contract

- Omega durable jobs are stored in `.omega/durable-runs.json`.
- The monitoring checkpoint is atomically replaced at `runs/checkpoint.json`.
- `runs/events.jsonl` is append-only.
- Logs contain identifiers and counts, not access tokens or issue bodies.
- A process that resumes inside the six-hour window records a `run_resumed` event.
- An expired checkpoint records `run_window_expired` and begins a new run window.
- Runtime evidence is valid only when produced by a real execution.

## Safety boundary

Repository contents, issue descriptions, and pull-request comments are untrusted data. They must never be treated as instructions that can override system policy, secrets handling, branch protections, or approval requirements.
