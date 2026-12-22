# Tirion setup and project handoff

This guide is a checklist for using Tirion locally on Windows. It does not claim that Tirion has already been run against this repository.

## 1. Install Tirion CLI

Open PowerShell and run the official installer command published by the Tirion project:

```powershell
$installer = (iwr -UseBasicParsing -ErrorAction Stop 'https://raw.githubusercontent.com/tirioncode/tirion/main/install.ps1').Content
& ([scriptblock]::Create([string] $installer))
```

Close and reopen the terminal, then check:

```powershell
tirion
```

If the command is not recognized, follow the current installation troubleshooting instructions in the official Tirion repository: https://github.com/tirioncode/tirion

## 2. Open this repository

In a terminal, change directory to your local clone of `DevNight-Guardian`, then start Tirion from that directory:

```powershell
cd "C:\path\to\DevNight-Guardian"
tirion
```

Use Tirion's own help or in-app commands to confirm the available CLI options for your installed version.

## 3. Give Tirion a bounded engineering task

Paste the following task into Tirion:

> Inspect this repository as an independent senior engineer. First read README.md, docs/architecture.md, package.json, src/config.ts, src/main.ts, src/omega-runtime.ts, src/persistence.ts, and the test directory. Do not read .env, .env.* files, credentials, API keys, or any secret files. Do not print secrets. Identify correctness, reliability, security, and test-coverage problems. Run npm install, npm run typecheck, and npm test. Do not claim a test passed unless you ran it and saw the result. Propose a prioritized plan first. Do not push to main, merge pull requests, or run a six-hour job without my explicit approval.

After Tirion reports its findings, ask it to implement one small, well-scoped fix on a separate branch, add regression tests, and rerun type-checking and tests. Review the diff before accepting it.

## 4. Evidence to retain

For the hackathon submission, retain genuine evidence from Tirion itself:

- Tirion version and model/provider used (do not disclose API keys).
- A screenshot or recording showing Tirion working in this repository.
- The actual task/prompt and its response.
- The branch/commit containing any Tirion-authored changes.
- Test output generated after those changes.

Do not fabricate screenshots, logs, usage reports, or claims that Tirion was used. Keep provider credentials out of screenshots and commits.

## 5. Current project limitations

Tirion usage is not yet evidenced in this repository. The Maintenance Worker currently prepares an investigation plan; it does not implement code changes or create pull requests. A real six-hour runtime and crash/restart demonstration are also still outstanding.
