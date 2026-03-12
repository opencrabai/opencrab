# Contributing to OpenCrab

Thank you for your interest in contributing! This document provides a quick start for new contributors.

## Getting started
1. Fork the repo and clone it locally.
2. Run `pnpm install` at the root to bootstrap all workspaces.
3. Use `pnpm dev:web` to start the frontend, or `pnpm dev` for turbo-powered development of all packages.

## Branching and commits
- Create feature branches from `main` (or `develop` if you adopt a branching strategy).
- Use conventional commit messages (`feat:`, `fix:`, `docs:`, etc.) or run `git cz` if available.
- Push branches to your fork and open a Pull Request against the main repository.

## Documentation
- Keep the `docs/` directory up to date. Add or modify markdown files there.
- When making design or architecture changes, update `docs/develop.md` accordingly.
- Title PRs touching documentation with `docs:` prefix.

## Testing & quality
- Add tests alongside new code in the appropriate workspace (e.g. `apps/web`).
- Linting is enforced via `pnpm lint` (turbo pipeline). Fix issues before merging.

## Communication
- Open an issue for non-trivial features or design discussions before starting work.
- Leave clear descriptions in PRs, and reference related issues.

Thanks again!