// Applies D1 migrations to the local (miniflare) COVERAGE_DB before tests.
import { env } from 'cloudflare:workers';
import { applyD1Migrations } from 'cloudflare:test';

await applyD1Migrations(env.COVERAGE_DB, env.TEST_MIGRATIONS);
