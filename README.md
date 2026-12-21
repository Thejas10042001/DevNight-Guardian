# DevNight Guardian AI

Autonomous, safety-first GitHub repository maintenance with durable agent workflows.

> **Status:** Initial scaffold. Runtime, provider integration, SonarQube validation, and unattended-run evidence are not yet implemented or verified.

## Goals

- Inspect a configured public GitHub repository and summarize open issues.
- Coordinate specialist maintenance agents using Future AGI Omega.
- Delegate code changes to a coding worker and validate changes before proposing them.
- Persist workflow progress so interrupted work can resume safely.
- Never push directly to `main` or merge pull requests automatically.
- Produce timestamped, append-only run evidence and a morning report.

## Safety principles

1. Read-only repository inspection by default.
2. Changes are isolated to a dedicated branch.
3. Pull requests require human review; no automatic merges.
4. Never log tokens or commit credentials.
5. Never claim a six-hour run, test, or quality gate passed unless it actually did.

## Planned stack

- Node.js 22.18+
- TypeScript
- Future AGI Omega (`@future-agi/omega-core`)
- GitHub REST API
- SonarQube Cloud

## Setup

The application is under active development. Setup instructions will be added after the runtime and configuration are implemented.

## Hackathon evidence

Real unattended-run logs, crash-recovery evidence, test output, and SonarQube status will be added only after those checks have been executed.

## License

MIT. See [LICENSE](LICENSE).
