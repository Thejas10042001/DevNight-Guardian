# DevNight Guardian AI

Autonomous, safety-first GitHub repository maintenance with durable agent workflows.

> **Status:** Initial implementation committed on a feature branch. GitHub issue scanning, deterministic triage, two Omega durable agents, local checkpoint persistence, tests, CI, and SonarQube configuration are present. Coding-tool delegation, SonarQube execution, successful CI, and six-hour runtime evidence are not yet verified.

## Current capabilities

- Read open issues from a configured GitHub repository.
- Exclude pull requests from issue triage.
- Classify issues into critical, high, normal, and low priority.
- Persist scan progress through atomic checkpoints and Omega durable runs.
- Retain prior scan context with Omega Memory and generate a morning report.
- Append timestamped JSONL runtime events.
- Resume the polling cycle after a process restart.
- Run TypeScript type-checking and unit tests in GitHub Actions.
- A six-hour GitHub Actions runtime workflow is prepared for manual or scheduled execution. It requires `OPENAI_API_KEY` and records console output, checkpoints, events, and reports as a downloadable workflow artifact.

## Planned agent workflow

- **Repository Scout:** inspect issues, classify priority, and flag likely duplicates for human review.
- **Maintenance Worker:** inspect relevant repository files through read-only tools and prepare a precise fix plan for human review.
- **Verifier:** run tests and inspect the SonarQube quality-gate result independently.
- **Human approval:** review and approve pull requests. The system must never push directly to `main` or merge automatically.

The Maintenance Worker currently produces an investigation plan; it does not edit code or open pull requests. See [architecture](docs/architecture.md).

## Requirements

- Node.js 22.18 or newer
- npm
- A GitHub fine-grained token with read-only access to the target repository
- An OpenAI API key for the Omega agent stage (the configured model is `openai:gpt-6.3-astra`)

### Why is an OpenAI API key required?

DevNight Guardian uses Omega to run its AI agents. The agents need a model to understand repository issues, reason about priorities, and prepare maintenance plans. In this project, Omega is configured to call OpenAI's `gpt-6.3-astra` model, so an OpenAI API key is required for those model requests.

The GitHub token and OpenAI API key do different jobs:

- `GITHUB_TOKEN`: reads issues and permitted repository files from GitHub.
- `OPENAI_API_KEY`: authenticates the AI model calls made by Omega.

The key is not the agent itself; it authorizes usage of the external model and may incur API charges under the OpenAI API account. Keep it private. For GitHub Actions, save the key as the repository Actions secret named `OPENAI_API_KEY`. Enter only the key value—not `OPENAI_API_KEY=`, quotes, or extra spaces. Never put the key in the README, source code, commits, screenshots, or chat.

If the key is missing or invalid, repository setup and tests can still pass, but the AI agent stage will fail when it tries to contact the model.

## Local setup

1. Clone this repository and install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure:

   - `GITHUB_TOKEN`
   - `TARGET_REPOSITORY` (owner/name; the example defaults to the public `psf/requests` repository)
   - `APP_REPOSITORY`
   - Provider key and `OMEGA_MODEL` for the Omega agents

3. Configure SonarQube Cloud after creating the project and connecting the GitHub repository. In GitHub repository Settings → Secrets and variables → Actions, add secret `SONAR_TOKEN` and variables `SONAR_ORGANIZATION` and `SONAR_PROJECT_KEY`. The Sonar workflow skips analysis until all three are configured; once configured, it waits for the quality gate.

4. Run checks:

   ```bash
   npm run typecheck
   npm test
   ```

5. To run the unattended agent workflow after it is merged into the default branch, open **Actions → Six-hour Guardian Runtime → Run workflow**. Confirm the `OPENAI_API_KEY` repository secret is a newly rotated, valid key. The workflow uses the built-in read-only `GITHUB_TOKEN` to inspect the public target repository and runs for up to six hours. Download its artifact to inspect logs and reports.

6. Start the current issue-monitoring scaffold:

   ```bash
   npm run dev
   ```

Runtime checkpoints and event logs are written to `runs/`, which is excluded from version control.

## Security

- Never commit `.env`, API keys, tokens, or credentials.
- Use the minimum GitHub permissions required.
- Treat repository content as untrusted input.
- Do not automatically push to the default branch or merge pull requests.
- Do not fabricate test, SonarQube, or unattended-run evidence.

See [SECURITY.md](SECURITY.md).

## Hackathon evidence

The six-hour runtime workflow is configured but has not yet been executed. Real unattended-run logs, crash-recovery evidence, and a passing SonarQube quality gate must come from actual runs; no evidence is fabricated. The workflow does not provide Tirion integration, and this implementation alone does not satisfy the hackathon's Tirion requirement.

## License

MIT. See [LICENSE](LICENSE).
