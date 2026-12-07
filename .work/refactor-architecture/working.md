# Current Task

## Goal

* Move the React/Vite app to `front/`, isolate player data API code and UI-independent analysis logic in `backend/`, and run Markov analysis in a browser Web Worker while preserving existing repository and result behavior.

## Plan

* [x] Map frontend imports, player repository operations, authentication/RLS, and current analysis inputs/results.
* [x] Move `@apps` into `front/` and update Vite, TypeScript, and entry paths without changing existing app interfaces.
* [x] Add a player API server boundary using existing dependencies and frontend adapter that forwards the current user token and preserves existing Supabase RLS.
* [x] Extract analysis functions to `backend/analysis` and connect them through a typed Web Worker client with latest-request handling.
* [x] Run the production build and available focused checks; record any environment-dependent API integration limits.

## Progress

* Reviewed the task document and repository rules. Existing task document has user changes; preserved and updated execution status.
* Production build succeeded; player API server startup succeeded; anonymous player write returned 401 in a service-level check.
* Full TypeScript check remains blocked by existing missing dependencies and type errors. Live Supabase integration remains pending an API host and network access.

## Decisions

* No database schema or dependency changes.
* Keep Supabase as storage and use the caller's access token at the API boundary so existing RLS remains authoritative.
* Keep GitHub Pages static asset base and public assets at repository root unless build evidence requires a path change.

## Pending

* Production API host is not provided; GitHub Pages deployment now reads the optional `VITE_PLAYERS_API_URL` secret.

## Issues

* Hosting for the player API is unspecified; implement a local Node entry point and configurable frontend API base, and document that a remote host must be supplied for production use.
* Existing player season + team relation writes are multiple requests and cannot be made atomic without a DB change.

## Change Log

* 2026-12-07: Initial execution checklist created from the requested architecture task.
* 2026-12-07: Completed app relocation, player API boundary, and Worker integration; recorded build and integration limits.
