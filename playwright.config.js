
import { defineConfig, devices } from "@playwright/test";
import { config } from "./config/configReader.js";

const isCI = process.env.CI === "true";

export default defineConfig({
  // Test location
  testDir: "./tests",

  // Execution settings
  timeout: 60000,

  expect: {
    timeout: 20000
  },

  fullyParallel: false,
  workers: 2,

  forbidOnly: isCI,
  retries: isCI ? 2 : 0,

  // Test output
  outputDir: "test-results",

  // Browser projects
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"]
      }
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"]
      }
    },
    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"]
      }
    }
  ],

  // Reporting
  reporter: [
    ["list"],
    ["html", {
      outputFolder: "playwright-report",
      open: "never"
    }],
    ["allure-playwright"]
  ],

  // Shared browser settings
  use: {
    baseURL: config.baseUrl,

    headless: true,

    actionTimeout: 10000,
    navigationTimeout: 30000,

    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "retain-on-failure"
  }
});
