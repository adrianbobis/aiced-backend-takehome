# Notes

## RLS approach

Tenant isolation for `notes` is enforced entirely in Postgres Row-Level Security, not in the API route. Both policies key off `memberships`: a `SELECT` is allowed when `auth.uid()` has a row for the note's `group_id`, and an `INSERT` is allowed only when the caller is a member of the target group and `author_id` matches `auth.uid()`. That second check prevents creating notes in another tenant or attributing them to someone else. The API uses `createUserClient` so every request runs as the signed-in user with the anon key and their JWT; the route never filters by `group_id` in application code. Tests seed committed rows as the DB owner, then assert cross-tenant reads and inserts fail under the `authenticated` role with real JWT claims.

## How I used AI

I used Cursor (Claude) as a pair-programming assistant throughout the take-home. It read the README and existing `documents` migration/API to match repo conventions, then drafted `0002_notes.sql`, `app/api/notes/route.ts`, and `tests/notes.test.ts` in the same style as the starter code. I reviewed each change—especially the RLS `EXISTS` subqueries on `memberships` and setting `author_id` from the session on POST rather than trusting the request body. AI also ran `pnpm db:reset` and `pnpm test` to verify migrations and tenant isolation. This file was written with AI help to summarize the approach for submission.
