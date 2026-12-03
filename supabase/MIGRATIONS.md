# Supabase migrations

This application shares a Supabase project with the marketplace. New migrations
for either application belong only in the marketplace repository's
`supabase/migrations/` directory. Do not add new migration files here.

The existing files in this directory are retained as historical source copies.
Use the marketplace repository as the Supabase CLI workdir when inspecting or
applying migrations. See the marketplace repository's
`supabase/MIGRATION_WORKFLOW.md` for the shared workflow and safety checks.
