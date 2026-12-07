# Contributing Guide

Thanks for your interest in contributing to this project.

## 1. Fork and clone

```bash
git clone https://github.com/YOUR_USERNAME/REPOSITORY_NAME.git
cd REPOSITORY_NAME
```

## 2. Create a branch

Use a clear branch name based on the change type (for example: `feat/...`, `fix/...`, `docs/...`).

```bash
git checkout -b feat/short-description
```

See [GIT_GUIDELINE.md](GIT_GUIDELINE.md) for naming conventions.

## 3. Run tests before opening a PR

From the repository root:

```bash
cargo test
```

If you changed contract behavior, also consider building the WASM:

```bash
stellar contract build
```

## 4. Make focused commits

Keep commits small and scoped to one logical change. Follow the commit message conventions in [GIT_GUIDELINE.md](GIT_GUIDELINE.md).

## 5. Open a pull request

- Open the PR against the main development branch used by this repository.
- Describe the problem, the solution, and any behavior changes.
- Include test evidence (command output or screenshots/video when relevant).
- If the change affects contract behavior, update [docs/CONTRACT_REFERENCE.md](docs/CONTRACT_REFERENCE.md).

## 6. Review checklist (recommended)

- [ ] Tests pass locally (`cargo test`)
- [ ] Docs updated (if needed)
- [ ] No unrelated refactors mixed into the PR
- [ ] Error messages/events/names remain consistent
