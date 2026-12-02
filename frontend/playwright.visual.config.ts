import { defineConfig, devices } from '@playwright/test';

// Скриншотные тесты историй Storybook. Перед запуском: npm run build-storybook.
// PW_CHROMIUM_PATH позволяет указать уже установленный Chromium вместо скачивания.
export default defineConfig({
  testDir: './visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  reporter: [['list']],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  use: {
    baseURL: 'http://localhost:6007',
    ...devices['Desktop Chrome'],
    viewport: { width: 800, height: 600 },
    launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: 'npx vite preview --outDir storybook-static --port 6007 --strictPort',
    url: 'http://localhost:6007/iframe.html',
    reuseExistingServer: !process.env.CI,
  },
});
