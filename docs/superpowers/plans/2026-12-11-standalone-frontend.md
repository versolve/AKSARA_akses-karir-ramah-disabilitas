# Standalone Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Build a standalone Vercel frontend for the existing Laravel application.

**Architecture:** A static entry loads the first Inertia page and mounts the current React UI. Vercel routes dynamic data, forms, and downloads to Laravel on the same public origin. PHP and Wayfinder run during packaging.

**Tech Stack:** Laravel 13, PHP 8.3+, React 19, Inertia 3, Vite, Node 22, Vercel Build Output API.

**Spec:** [Standalone Frontend](../specs/2026-12-11-standalone-frontend-design.md)

## Global Constraints

- Reuse pages, Vite assets, sessions, roles, and existing Laravel endpoints.
- Package only artifacts intentionally served to the public.
- Use the checked-out `feat/standalone-frontend` branch.

## Review Focus

- Auth redirects and generated URLs retain the configured frontend origin.
- Bootstrap without an asset version succeeds. An ordinary stale Inertia version still reloads.
- Session rotation leaves JSON mutations with a valid CSRF token.
- Form submissions, OAuth callbacks, uploads, and downloads reach Laravel.
- Packaged files exclude environment files, development files, and uploaded documents.

## Task 1: Bootstrap protocol and session

- [x] Add `tests/Feature/StandaloneFrontendTest.php` covering the first page, guest redirect, a stale client version, role denial, and rejection of an unconfigured origin.
- [x] Run `php artisan test --compact --filter=StandaloneFrontendTest` and confirm bootstrap fails before the implementation.
- [x] Add frontend-origin middleware before the web session. Read only the configured `STANDALONE_FRONTEND_URL` when the proxy header matches it. Accept a first Inertia GET tagged `X-Prosera-Bootstrap: 1` without a version.
- [x] Add `csrfHeaders()` in `resources/js/lib/csrf.ts` and switch existing manual CSRF header callers to the session's current XSRF cookie, with Blade's token as fallback.
- [x] Run the focused Laravel tests and existing authentication and role tests.

## Task 2: Static shell and artifact

- [x] Verify missing bootstrap and packaging support with the initial failing frontend tests. Run the routing, CSRF, and artifact tests with `node --experimental-strip-types --test frontend/standalone.test.mjs`.
- [x] Add `frontend/index.html` and `frontend/start.js`. Fetch the initial page, preserve its route in browser history, then mount the existing compiled client.
- [x] Add `frontend/prepare-vercel.mjs` and a `build:frontend` command that packages the existing Vite build under `.vercel/output`. Generate uncached rewrites for backend traffic and a document fallback for direct navigation.
- [x] Document the build, backend environment, and Vercel deployment in `README.md`.
- [x] Run the frontend tests, standalone build, existing type-check and PHP tests. Smoke-test the shell and a protected route through a local proxy using the packaged route configuration.

## Verification

- Four frontend tests and 24 focused Laravel tests passed. The artifact built successfully.
- Edge loaded the protected deep link, submitted the React login form, and rendered the seeker dashboard. The HTTP smoke test also covered validation, role denial, logout, and the direct Laravel entry point.
- The full PHP suite reported the same 26 failures as the branch baseline. TypeScript reported the same 46 diagnostics.
- Live verification requires the configured Vercel and ArenHost origins.
