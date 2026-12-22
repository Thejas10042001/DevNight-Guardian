# Tirion setup and project handoff

Tirion is an external coding agent by Sonar. Omega remains the durable agent runtime inside DevNight Guardian. The repository-root `AGENTS.md` gives Tirion project-specific architecture and safety instructions.

## Run Tirion through GitHub Actions (no laptop or Codespaces)

This repository includes a manually triggered, read-only Tirion review workflow at `.github/workflows/tirion-review.yml`. It installs Tirion on a temporary GitHub-hosted runner, asks it to inspect the repository in Ask mode, and saves the real result as a workflow artifact. It does not edit the repository or open pull requests.

### One-time setup on your Redmi

1. Create or use an OpenAI API key from your OpenAI Platform account. API usage may be billed separately from a ChatGPT subscription.
2. Open https://github.com/Thejas10042001/DevNight-Guardian/settings/secrets/actions
3. Under **Repository secrets**, tap **New repository secret**.
4. Set the name to exactly `TIRION_OPENAI_KEY`.
5. Paste the API key into the value field and save it. Never paste the key into chat, a source file, an issue, or a commit.
6. If you do not want API charges, do not add the key and do not run the workflow.

### Start a review

1. Open https://github.com/Thejas10042001/DevNight-Guardian/actions/workflows/tirion-review.yml
2. Tap **Run workflow**.
3. Keep the branch as `main`, then tap the green **Run workflow** button.
4. Open the new run and wait for it to finish.
5. Under **Artifacts**, download `tirion-review-[run-id]`. It contains `tirion-review.md` and the machine-readable result JSON when Tirion completes.

A successful artifact is evidence of a real Tirion run. A failed or skipped run is not successful evidence; read the job log for the actual reason. Do not claim Tirion ran until the workflow has completed successfully and its output has been inspected.

## Cost and credentials

- The GitHub Actions workflow uses a temporary GitHub-hosted Linux runner. It does not require Codespaces.
- Tirion is free software, but the selected model provider may charge for API usage. The workflow requires the `TIRION_OPENAI_KEY` repository secret and will fail early if it is missing.
- The key is passed only as an Actions secret environment variable and referenced by Tirion's user settings. It is never written into the repository.
- Do not reuse a revoked or exposed key. Create a new key if needed and monitor provider usage.

## Omega + Tirion responsibilities

- **Omega** runs the application's durable Repository Scout and Maintenance Worker agents.
- **Tirion** is an external engineering agent. The Actions workflow runs it as a read-only repository reviewer.
- `AGENTS.md` provides project-specific instructions to Tirion.
- This is a CI handoff, not a direct in-process Tirion SDK connection. Do not describe Tirion as running inside the deployed Omega application.
- The current Maintenance Worker prepares an investigation plan; it does not implement code changes or create pull requests.

## Evidence to retain

For genuine hackathon evidence, retain:

- The successful GitHub Actions run URL.
- The Tirion review artifact and its actual findings.
- The session ID and outcome reported by Tirion.
- The workflow job log showing Tirion executed.
- Any later Tirion-authored changes only when a separate, approved workflow actually creates and tests them.

Do not fabricate screenshots, logs, usage reports, or claims that Tirion was used.

## Current limitations

The workflow is configured but has not yet been run. No Tirion execution evidence exists until the user adds the provider secret and manually starts the workflow. The review workflow is intentionally read-only. A separate human-reviewed implementation workflow would be needed before allowing Tirion to modify code.
