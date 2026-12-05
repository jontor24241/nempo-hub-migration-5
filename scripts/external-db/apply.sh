#!/usr/bin/env bash
# Applies the structure and starting content to a self-managed Supabase database.
# Usage: SUPABASE_DB_URL="postgresql://postgres.<ref>:<password>@<host>:5432/postgres" scripts/external-db/apply.sh
# Safe to repeat: nothing is deleted and existing rows are never overwritten.
set -euo pipefail
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL to the database connection string (Session pooler) first}"
dir="$(cd "$(dirname "$0")/../../database/external" && pwd)"
echo "Applying 01-schema.sql"
psql "$SUPABASE_DB_URL" --no-psqlrc --quiet --set ON_ERROR_STOP=1 --single-transaction --file "$dir/01-schema.sql"
# The seed files carry their own transactions, so this one is not wrapped again.
echo "Applying 02-seed.sql"
psql "$SUPABASE_DB_URL" --no-psqlrc --quiet --set ON_ERROR_STOP=1 --file "$dir/02-seed.sql"
echo "Database ready."
