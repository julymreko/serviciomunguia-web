// Test runner config (M05-01-CV-01, PD-62): Vitest + Workers pool, local D1 only.
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-pool-workers';

export default defineConfig(async () => {
  const migrations = await readD1Migrations('./migrations');
  const source = './docs/coverage-migration/source';
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            TEST_COVERAGE_CSV: readFileSync(`${source}/zonas-cobertura-sm-normalizado.csv`, 'utf8'),
            TEST_COVERAGE_ZONES: readFileSync(`${source}/sm-coverage-zones.json`, 'utf8'),
          },
        },
      }),
    ],
    test: {
      include: ['test/**/*.test.mjs'],
      setupFiles: ['./test/setup.mjs'],
      // Both files reset and reseed COVERAGE_DB; run them sequentially.
      fileParallelism: false,
    },
  };
});
