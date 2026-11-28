import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173/' },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'unitat', testMatch: /unitat\.spec\.js/ },
    { name: 'escriptori', testMatch: /(captures|pagina|temes|riso|editor|guia)\.spec\.js/, use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobil',
      testMatch: /(pagina|riso|guia)\.spec\.js/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
    // la web de la guia i la pàgina de proves, també en Safari d'iPhone i en Firefox
    { name: 'iphone', testMatch: /(pagina|guia)\.spec\.js/, use: { ...devices['iPhone 13'] } },
    { name: 'firefox', testMatch: /(pagina|guia)\.spec\.js/, use: { ...devices['Desktop Firefox'] } },
  ],
});
