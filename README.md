# DevNight Guardian AI

Autonomous, safety-first GitHub repository maintenance with durable agent workflows.

> **Status:** The implementation is on `main`. GitHub issue scanning, deterministic triage, two Omega durable agents, local checkpoint persistence, model routing (OpenAI or Ollama), tests, and a six-hour workflow are present. A real six-hour run, successful SonarQube quality gate, and Tirion-assisted build evidence are not yet verified.

## Current capabilities

- Read open issues from a configured GitHub repository.
- Exclude pull requests from issue triage.
- Classify issues into critical, high, normal, and low priority.
- Persist scan progress through atomic checkpoints and Omega durable runs.
- Retain prior scan context with Omega Memory and generate a morning report.
- Append timestamped JSONL runtime events.
- Resume the polling cycle after a process restart.
- Run TypeScript type-checking and unit tests in GitHub Actions.
- A six-hour GitHub Actions runtime workflow supports OpenAI or a locally provisioned Ollama model and records console output, checkpoints, events, and reports as a downloadable workflow artifact.

## Planned agent workflow

- **Repository Scout:** inspect issues, classify priority, and flag likely duplicates for human review.
- **Maintenance Worker:** inspect relevant repository files through read-only tools and prepare a precise fix plan for human review.
- **Verifier (planned):** independently run tests and inspect the SonarQube quality-gate result.
- **Human approval:** review and approve pull requests. The system must never push directly to `main` or merge automatically.

The Maintenance Worker currently produces an investigation plan; it does not edit code or open pull requests. Tirion is an external coding agent guided by the repository-root [AGENTS.md](AGENTS.md); it is not an in-process Omega SDK. You can use Tirion from a cloud Linux workspace through GitHub Codespaces without installing build tools on your phone. See [Tirion setup](docs/TIRION_SETUP.md) and [architecture](docs/architecture.md).

## Requirements

- Node.js 22.18 or newer
- npm
- A GitHub fine-grained token with read-only access to the target repository
- A model provider. The default is OpenAI (`openai:gpt-6.3-astra`), but Omega also supports local Ollama models (`ollama:<model>`).

### Why might an API key be required?

DevNight Guardian uses Omega to run its AI agents. Omega needs a language model to analyse repository issues and prepare maintenance plans. The selected model route determines whether an API key is needed:

- **OpenAI route:** `openai:gpt-6.3-astra` uses `OPENAI_API_KEY`. This is an external API and may incur usage charges.
- **Local Ollama route:** `ollama:<model>` uses an Ollama server and does not require an OpenAI API key. The model runs on the machine or runner hosting Ollama; available memory and compute limit which models are practical.

The credentials have separate jobs:

- `GITHUB_TOKEN`: reads issues and permitted repository files from GitHub.
- `OPENAI_API_KEY`: authenticates OpenAI model calls only; it is not required when using local Ollama.

Never put API keys in the README, source code, commits, screenshots, or chat. For GitHub Actions, save an OpenAI key as the repository Actions secret named `OPENAI_API_KEY`, entering only the key value—not `OPENAI_API_KEY=`, quotes, or extra spaces.

## Local setup

1. Clone this repository and install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure:

   - `GITHUB_TOKEN`
   - `TARGET_REPOSITORY` (owner/name; the example defaults to the public `psf/requests` repository)
   - `APP_REPOSITORY`
   - `OMEGA_MODEL` for the Omega agents (default: `openai:gpt-6.3-astra`)
   - For OpenAI, set `OPENAI_API_KEY`; alternatively, install Ollama locally, pull a tool-capable model such as `qwen2.5:3b`, and set `OMEGA_MODEL=ollama:qwen2.5:3b`. The local model option does not need an OpenAI key.

3. Configure SonarQube Cloud after creating the project and connecting the GitHub repository. In GitHub repository Settings → Secrets and variables → Actions, add secret `SONAR_TOKEN` and variables `SONAR_ORGANIZATION` and `SONAR_PROJECT_KEY`. The Sonar workflow skips analysis until all three are configured; once configured, it waits for the quality gate.

4. Run checks:

   ```bash
   npm run typecheck
   npm test
   ```

5. To run the unattended agent workflow, open **Actions → Six-hour Guardian Runtime → Run workflow**. Choose the target repository and model route:
   - `openai:gpt-6.3-astra`: requires a valid, newly rotated `OPENAI_API_KEY` repository secret.
   - `ollama:qwen2.5:3b`: the workflow installs Ollama and pulls the model; no OpenAI key is required. This uses the GitHub-hosted runner's CPU/RAM and should be evaluated for tool-call quality before relying on it.
   
   The workflow uses the built-in read-only `GITHUB_TOKEN` to inspect the public target repository and is configured for up to six hours. Download its artifact to inspect logs and reports. A successful start or short run is not six-hour evidence.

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

The six-hour runtime workflow is configured but has not yet been executed. Real unattended-run logs, crash-recovery evidence, and a passing SonarQube quality gate must come from actual runs; no evidence is fabricated. The repository includes Tirion project instructions and a Codespaces setup guide, but Tirion has not yet been run against this repository. A genuine Tirion session and its build evidence are still required; this documentation alone does not prove Tirion usage.

## License

MIT. See [LICENSE](LICENSE).
