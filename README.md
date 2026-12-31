# Playwright_MCP_Framework

A JavaScript (ES modules) Playwright automation framework for SauceDemo, using the Page Object Model, reusable fixtures and hooks, reporting, CI and Playwright MCP.

## Features

- Page Object Model, fixtures and lifecycle hooks
- Login, inventory, cart, checkout, order completion and navigation tests
- Layout, accessibility (axe-core) and screenshot comparison checks
- PDF download verification
- HTML and Allure reporting
- GitHub Actions on pull requests and pushes to `main`
- Jenkins pipeline with SCM polling, a daily 9 AM IST run and email notifications
- Playwright MCP integration

## Test Status

As of 31 December 2026, the Jenkins Chromium run reports **123 passed**. This includes 8 expected failures (`test.fail`) that record known defects:

| ID | Defect |
|---|---|
| INV-21b to 21f | `error_user`: sorting alert, Add, Remove, Finish and Last Name failures |
| UI-07b | `visual_user`: a product button is outside its card |
| UI-10b | The cart link cannot be reached with the keyboard |
| UI-11b | The Login button has no visible focus |

## Prerequisites

- Node.js 20.10 or newer, and npm
- Visual Studio Code
- Zoo Code extension (for MCP integration)

## Installation

```bash
npm ci
npx playwright install chromium
```

## Environment Configuration

The default application URL is `https://www.saucedemo.com`. To use another one, copy `.env.example` to `.env` and set:

```dotenv
BASE_URL=https://www.saucedemo.com
```

## Running Tests

Chromium is the configured and verified browser. Firefox and WebKit are planned.

```bash
npm run test:chromium                       # full suite
npm run test:headed                         # visible browser
npm run test:list                           # list tests
npx playwright test --grep "LOG-" --project=chromium   # one flow
```

Screenshot baselines (UI-16) exist for Windows and Chromium only; the test is skipped elsewhere. Update them only after reviewing an intended UI change.

## Reports

```bash
npm run report            # Playwright HTML report
npm run allure:generate   # build the Allure report
npm run allure:open       # open it
```

## MCP Configuration

The root `.mcp.json` file configures the Playwright browser and test MCP servers. Open this folder as the VS Code workspace and install dependencies before starting them.

## Project Structure

```text
Playwright_MCP_Framework/
├── .github/workflows/
├── config/
├── fixtures/
├── Hooks/
├── pages/
├── testData/
├── tests/
├── utils/
├── Jenkinsfile
├── package.json
└── playwright.config.js
```

## Notes

- Do not commit `.env`, private tokens or passwords other than SauceDemo's public demo password.
- Do not commit `node_modules` or generated reports.