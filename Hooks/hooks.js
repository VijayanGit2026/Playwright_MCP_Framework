
import { test } from "../fixtures/fixtureFile.js";
import { logger } from "../utils/loggerUtils.js";
import { config } from "../config/configReader.js";

export function registerHooks(test) {
  // Suite setup
  test.beforeAll(async () => {
    logger("========== TEST SUITE STARTED ==========");
  });

  // Navigate to the application before every test
  test.beforeEach(async ({ page }) => {
    const loginUrl = new URL("/", config.baseUrl).toString();

    logger(`Navigation started: ${loginUrl}`);

    try {
      const response = await page.goto(loginUrl, {
        waitUntil: "domcontentloaded",
        timeout: 30000
      });

      logger(`Current URL: ${page.url()}`);
      logger(
        `Navigation response: ${response ? response.status() : "No response"}`
      );

      if (!response) {
        throw new Error("Navigation returned no HTTP response.");
      }

      if (!response.ok()) {
        throw new Error(
          `Application navigation failed with HTTP ${response.status()}`
        );
      }

      await page.locator("#user-name").waitFor({
        state: "visible",
        timeout: 15000
      });

      logger("Login page is ready.");
    } catch (error) {
      logger(`Navigation setup failed: ${error.message}`);
      logger(`Page URL at failure: ${page.url()}`);
      throw error;
    }
  });

  // Capture failure evidence
  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === testInfo.expectedStatus) {
      return;
    }

    logger(`Test failed: ${testInfo.title}`);

    if (page.isClosed()) {
      logger("Page is closed. Failure screenshot skipped.");
      return;
    }

    try {
      await page.screenshot({
        path: testInfo.outputPath("failure.png"),
        fullPage: true,
        timeout: 15000
      });

      logger("Failure screenshot captured.");
    } catch (error) {
      logger(`Screenshot capture failed: ${error.message}`);
    }
  });

  // Suite teardown
  test.afterAll(async () => {
    logger("========== TEST SUITE ENDED ==========");
  });
}
