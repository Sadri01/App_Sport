#!/usr/bin/env bash
# Teste supabase/schema.sql sur un PostgreSQL local. Connexion par les variables PG* habituelles.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=sportpotes_test
psql -q -d postgres -c "drop database if exists $DB" -c "drop role if exists anon" -c "drop role if exists authenticated" -c "create database $DB"
for f in tests/sql/stub.sql supabase/schema.sql tests/sql/rules.sql; do
  PGOPTIONS="-c client_min_messages=notice" psql -X -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" 2>&1 >/dev/null | sed -E 's/^.*NOTICE:  //'
done
echo "Base de données : toutes les règles sont vérifiées."
