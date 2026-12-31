# Customer Lead Storage Migration & Rollback Strategy

## Current State
- `koala-properties-store` (`BLOB_READ_WRITE_TOKEN`) was provisioned with `access: "public"`.
- New leads (`POST /api/leads`) are stored as **individual immutable AES-256-GCM encrypted records** under `koala/leads/entries/<timestamp>-<uuid>.json` (or in a separate private Blob store with `access: "private"` when `PRIVATE_BLOB_READ_WRITE_TOKEN` is configured), eliminating the single-file read-modify-write concurrency race and the 200-lead slice truncation while keeping PII unreadable without `ADMIN_SESSION_SECRET` / `LEADS_ENCRYPTION_KEY`.
- Legacy records in `koala/leads.json` remain preserved and merged read-only during authenticated `GET /api/leads`.

## Proposed Private Storage Upgrade (Requires Explicit Approval)
1. **Option A — Private Vercel Blob Store (`PRIVATE_BLOB_READ_WRITE_TOKEN`):**
   - Create a second Vercel Blob store with `--access private`.
   - Copy all entries from `koala/leads.json` + `koala/leads/entries/*` into the private store.
   - Verify record counts and spot-check decrypted payloads match 100% before removing legacy `koala/leads.json`.
2. **Option B — Neon Postgres (`DATABASE_URL` via Vercel Marketplace):**
   - Apply [db/schema.sql](../db/schema.sql).
   - Export a JSON snapshot of existing leads (`GET /api/leads` with owner cookie) to an encrypted local backup.
   - Run an idempotent `INSERT INTO leads ... ON CONFLICT (id) DO NOTHING` backfill script against a staging copy first, verify row counts & fields match, then run against production Postgres.

## Rollback Strategy
1. Keep the legacy `koala/leads.json` / `koala/leads/entries/*` backup untouched for 30 days after cutover.
2. In case of any storage issue after cutover, unset `PRIVATE_BLOB_READ_WRITE_TOKEN` (or revert deployment to checkpoint `31ef8ca` / branch prior to cutover) and no submitted records are lost because dual-read merges legacy + entry blobs.
