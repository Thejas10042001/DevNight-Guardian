# Security Policy

## Reporting a vulnerability

Do not disclose credentials, access tokens, or exploitable details in public issues. Contact the repository maintainer privately through GitHub.

## Runtime safeguards

- Keep `.env` and all provider credentials out of version control.
- Use a fine-grained GitHub token scoped only to the target repository.
- Start with read-only GitHub permissions.
- Never push directly to the target repository's default branch.
- Never merge a pull request automatically.
- Review generated changes before approving them.
- Treat repository issue text and source files as untrusted input.
- Do not place secrets or raw authorization headers in logs.
