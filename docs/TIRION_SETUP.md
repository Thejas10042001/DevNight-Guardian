# Tirion setup and project handoff

This guide explains how to use Tirion with this repository. Tirion is an external coding agent; Omega remains the durable agent runtime inside DevNight Guardian. The project instructions for Tirion are in the repository-root `AGENTS.md`.

## Option A: Use GitHub Codespaces from a phone (no local build tools)

GitHub Codespaces runs a Linux development environment in the cloud. You can open its browser editor and terminal from your Redmi; the phone does not compile or host the project.

1. Open https://github.com/Thejas10042001/DevNight-Guardian.
2. Tap the green **Code** button.
3. Open the **Codespaces** tab.
4. If GitHub offers it, tap **Create codespace on main**. Wait for the cloud workspace to finish starting.
5. In Codespaces, open **Terminal → New Terminal**.
6. Install Tirion's Linux CLI using the official installer:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/tirioncode/tirion/main/install.sh | sh
   ```

7. If the terminal says `tirion` is not found, close that terminal and open a new one, then check:

   ```bash
   tirion --version
   ```

8. Start Tirion from the repository folder:

   ```bash
   tirion
   ```

9. Follow Tirion's setup prompts to choose a model provider and model. A provider API key may incur charges according to that provider. Never paste a key into chat, source code, or a GitHub commit. Use Tirion's protected credential setup.
10. Keep the first task read-only: ask Tirion to inspect the project and report findings. Review any proposed edits before accepting them.

Codespaces availability and included usage depend on your GitHub account and current plan. If GitHub does not show a Codespaces option or asks for billing, stop there and tell me; do not enable paid billing without checking first.

## Option B: Use Tirion on a computer

Install Tirion using the official installer for your operating system:

- macOS/Linux: `curl -fsSL https://raw.githubusercontent.com/tirioncode/tirion/main/install.sh | sh`
- Windows PowerShell: see the current instructions at https://www.tirioncode.com/docs/

Open a terminal in the cloned repository and run `tirion`.

## First Tirion task

The root `AGENTS.md` contains project-specific architecture, security boundaries, and review rules. Start with this read-only prompt:

> Inspect DevNight Guardian as an independent senior engineer. Read README.md, docs/architecture.md, package.json, src/config.ts, src/main.ts, src/omega-runtime.ts, src/persistence.ts, and relevant tests. Do not read .env, .env.* files, credentials, API keys, tokens, or secret files. Do not print secrets. Identify correctness, reliability, security, and test-coverage risks. Do not edit files, push commits, open or merge pull requests, or trigger the six-hour workflow. Return a prioritized findings report with file paths and evidence. Do not claim tests ran unless you actually ran them.

Only after reviewing the findings, ask Tirion to implement one small, approved fix on a separate branch, add regression tests, and rerun type-checking and tests. Review the complete diff before accepting it.

## Omega + Tirion responsibilities

- **Omega** runs the application's durable Repository Scout and Maintenance Worker agents.
- **Tirion** is an external engineering agent that can inspect and edit the repository in a developer workspace.
- `AGENTS.md` gives Tirion repository-specific instructions.
- This is a human-supervised handoff, not a direct in-process SDK connection. Do not describe Tirion as running inside the deployed Omega application.

## Evidence to retain

For genuine hackathon evidence, retain:

- Tirion version and model/provider used (never disclose credentials).
- A screenshot or recording showing Tirion working in this repository.
- The actual prompt and Tirion's response.
- The branch/commit containing any Tirion-authored changes.
- Actual type-check and test output after those changes.

Do not fabricate screenshots, logs, usage reports, or claims that Tirion was used.

## Current project limitations

Tirion has not yet been run against this repository, so no Tirion-assisted build evidence exists yet. The Maintenance Worker currently prepares an investigation plan; it does not implement code changes or create pull requests. A real six-hour runtime and crash/restart demonstration are also still outstanding.
