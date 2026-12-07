# Git Guidelines

This project uses simple, consistent branch and commit naming to keep history readable.

## General rules

- Use lowercase for branch names and commit prefixes.
- Keep commits focused (one logical change per commit).
- Prefer clear, descriptive messages.

## Branch naming

Format:

```text
<type>/<short-description>
```

Common types:

- `feat` — new feature
- `fix` — bug fix
- `docs` — documentation changes
- `refactor` — internal code refactor
- `test` — tests
- `chore` — maintenance/tooling
- `perf` — performance improvement
- `build` — build/dependency changes
- `ci` — CI changes

Examples:

- `feat/dispute-timeout`
- `fix/milestone-validation`
- `docs/contract-reference-cleanup`

## Commit messages

Format:

```text
<type>: <short description>
```

Examples:

- `feat: add dispute deadline validation`
- `fix: prevent duplicate milestone approval`
- `docs: update escrow deployment steps`

## Recommended workflow

```bash
git checkout -b feat/your-change
# make changes
cargo test
git add .
git commit -m "feat: describe your change"
git push origin feat/your-change
```
