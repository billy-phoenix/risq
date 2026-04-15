import { defineConfig } from '@playwright/test';

export default defineConfig({
  globalSetup: 'auth.setup.js',
  use: {
    baseURL: 'https://ui',
    ignoreHTTPSErrors: true,
  },
  projects: [
    {
      name: 'authentication',
      use: {
        storageState: undefined,
      },
      testMatch: 'auth.test.js',
    },
    {
      name: 'integration',
      use: {
        storageState: 'storageState.json',
      },
      testMatch: 'test.test.js',
    },
  ],
});