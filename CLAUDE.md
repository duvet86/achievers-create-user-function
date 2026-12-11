# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Azure Functions app (Node, programming model v4, TypeScript) that receives form submissions for the Achievers Club (volunteer/mentor and student expressions of interest) and writes them into a MySQL database. It also checks Microsoft Entra ID (Azure AD) via Microsoft Graph so that duplicate mentors are rejected.

## Commands

- `npm run build`: `tsc` compiles into `dist/` (the entry point is `dist/src/index.js`)
- `npm start`: cleans, builds, then `func start` (needs Azure Functions Core Tools)
- `npm run dev`: `tsc -w` and `func start` run together
- `npm run lint`: ESLint with type-aware rules (`consistent-type-imports`, `no-floating-promises`, `require-await`, etc. are errors)
- `npm run format`: Prettier
- There are no tests: `npm test` is a placeholder.

Local configuration is read from `.env` through `dotenv` (see `.env.example`: Graph/MSAL credentials plus `DATABASE_*`). `auth.ts` and `dbContext.ts` call `tiny-invariant` on these variables when the module loads, so a missing variable crashes the startup of the whole function host, not just one request.

## Architecture

- `src/index.ts` registers every HTTP function with `app.http(...)`. A function name (and so its route) can differ from its handler name: for example, `create-user` maps to `createMentor`.
- `src/services/<feature>/` contains one folder per form type. `create-<x>.ts` is the HTTP handler: it parses the JSON body, runs the checks and returns `HTTP_STATUS_CODES`. `create-<x>.dbcontext.ts` does all of the SQL inside a single transaction.
- `src/services/dbContext.ts` opens a new `mysql2/promise` connection for each call (there is no pool). The dbcontext functions use `beginTransaction`/`commit`/`rollback` and `destroy()` in `finally`. All SQL is raw and parameterised (`?`). The tables are `Volunteer`, `VolunteerSkill`, `EoIProfile`, `Reference`, `Chapter`, `Skill`, `EoiStudentProfile`, `StudentGuardian` and `StudentTeacher`. The schema is not in this repo.
- `src/services/auth.ts` gets a client-credentials token through MSAL and wraps Graph `/v1.0` GET/POST requests. `azure-graph-api.ts` builds user lookup and invitation on top of it.
- `src/models/` holds two kinds of types. Form types (`UserForm`, `StudentForm`) are keyed by **the form's question text taken word for word**, including trailing spaces, colons and newlines. `DB*` types describe table rows. If a question in the upstream form changes, its key has to change to match exactly. Example payloads are in `src/data/*_exaple_formdata.json`.
- The dbcontext code maps chapters and skills by comparing the form answer text with `Chapter.name` (trimmed, case-insensitive) and `Skill.label`. If no chapter matches, the mentor gets the first chapter.

## Module resolution gotcha

Imports use `~/src/...`. In `tsconfig.json`, `~` maps to the repo root. At runtime, `module-alias` (registered at the top of `index.ts`, with `_moduleAliases` in `package.json`) maps `~` to `dist`. Both resolve correctly only because the compiled output lives at `dist/src/...`, so keep `rootDir: "."`.

## Deployment

Each push to `main` deploys automatically to the Azure Function App `achievers` (Production slot) through `.github/workflows/main_achievers.yml`, which runs install, build and `npm prune --production`.
