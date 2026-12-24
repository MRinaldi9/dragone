/// <reference types="vitest" />
import angular from '@analogjs/vite-plugin-angular';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vite';
import { coverageConfigDefaults } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const isHeadless = process.env['VITEST_VSCODE'] === 'true' || process.env['CI'] === 'true';
  return {
    cacheDir: '../../../node_modules/.vite',
    define: {
      'import.meta.vitest': mode !== 'production'
    },
    plugins: [angular()],
    resolve: {
      tsconfigPaths: true
    },
    root: './projects/dragone/ui',
    test: {
      browser: {
        enabled: true,
        headless: isHeadless,
        instances: [{ browser: 'chromium' }],
        provider: playwright(),
        screenshotFailures: !isHeadless,
        viewport: { height: 1080, width: 1920 }
      },
      coverage: {
        enabled: true,
        exclude: [
          ...coverageConfigDefaults.exclude,
          'public-api.ts',
          '**/*.stories.ts',
          '**/public-api.ts',
          '**/*.js',
          '**/*.css'
        ],
        reporter: ['lcov', 'html', 'text-summary'],
        reportsDirectory: '../../../coverage/dragone'
      },
      css: true,
      // Inputs tests read at runtime that `--changed` cannot see through the import graph:
      // the global CSS layer (imported only through CSS `@import`), the lockfile and the
      // tsconfigs. The first three entries are Vitest's defaults, which this option replaces.
      forceRerunTriggers: [
        '**/package.json',
        '**/vitest.config.*',
        '**/vite.config.*',
        '**/pnpm-lock.yaml',
        '**/pnpm-workspace.yaml',
        '**/tsconfig*.json',
        '**/projects/dragone/ui/src/**/*.css'
      ],
      globals: true,
      include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
      setupFiles: ['./test-setup.ts']
    }
  };
});
