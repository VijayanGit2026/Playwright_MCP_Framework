import { expect } from "@playwright/test";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import { registerHooks } from "../Hooks/hooks.js";
import { config } from "../config/configReader.js";

registerHooks(test);

const invalidCredentialsMessage =
  "Epic sadface: Username and password do not match any user in this service";

test("LOG-01: login with valid standard user credentials", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.cartBadge).toHaveCount(0);
});

const requiredFieldCases = [
  {
    id: "LOG-04",
    name: "both fields empty",
    username: "",
    password: "",
    message: "Epic sadface: Username is required"
  },
  {
    id: "LOG-05",
    name: "empty username",
    username: "",
    password: userData.valid.password,
    message: "Epic sadface: Username is required"
  },
  {
    id: "LOG-06",
    name: "empty password",
    username: userData.valid.username,
    password: "",
    message: "Epic sadface: Password is required"
  }
];

for (const scenario of requiredFieldCases) {
  test(`${scenario.id}: login with ${scenario.name}`, async ({
    page,
    loginPage
  }) => {
    await loginPage.login(scenario.username, scenario.password);

    await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
    await expect(
      await loginPage.getErrorMessage()
    ).toBe(scenario.message);
  });
}

const invalidCredentialCases = [
  {
    id: "LOG-02",
    name: "invalid username",
    username: userData.invalidUsername.username,
    password: userData.invalidUsername.password
  },
  {
    id: "LOG-03",
    name: "invalid password",
    username: userData.invalidPassword.username,
    password: userData.invalidPassword.password
  },
  {
    id: "LOG-07",
    name: "locked-out user",
    username: userData.lockedOut.username,
    password: userData.lockedOut.password,
    message: "Epic sadface: Sorry, this user has been locked out."
  }
];

for (const scenario of invalidCredentialCases) {
  test(`${scenario.id}: login with ${scenario.name}`, async ({
    page,
    loginPage
  }) => {
    await loginPage.login(scenario.username, scenario.password);

    await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
    await expect(
      await loginPage.getErrorMessage()
    ).toBe(scenario.message ?? invalidCredentialsMessage);
  });
}

test("LOG-14: access inventory without login", async ({
  page,
  loginPage
}) => {
  await page.goto("/inventory.html");

  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
  await expect(loginPage.userInput).toBeVisible();
  await expect(
    await loginPage.getErrorMessage()
  ).toBe(
    "Epic sadface: You can only access '/inventory.html' when you are logged in."
  );
});

test("LOG-13: login after logout", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);

  await productPage.logout();

  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
  await expect(loginPage.userInput).toBeVisible();

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
});

test("LOG-08: problem user logs in and reaches inventory", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.problem.username,
    userData.problem.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
});

test("LOG-09: performance glitch user reaches inventory within current timeouts", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.performanceGlitch.username,
    userData.performanceGlitch.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
});

test("LOG-11: error close button removes the error", async ({
  page,
  loginPage
}) => {
  await loginPage.login(
    userData.invalidUsername.username,
    userData.invalidUsername.password
  );

  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
  await expect(loginPage.errorMessage).toHaveText(
    invalidCredentialsMessage
  );

  await loginPage.errorCloseButton.click();

  await expect(loginPage.errorMessage).toBeHidden();
});

test("LOG-12: password field is masked", async ({ loginPage }) => {
  await expect(loginPage.passInput).toHaveAttribute("type", "password");
});

test("LOG-15: browser back after logout does not restore inventory", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);

  await productPage.logout();
  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());

  await page.goBack({ waitUntil: "domcontentloaded" });

  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
  await expect(loginPage.userInput).toBeVisible();
  await expect(loginPage.errorMessage).toHaveText(
    "Epic sadface: You can only access '/inventory.html' when you are logged in."
  );
});

test("LOG-16: valid username and password with leading or trailing spaces are rejected", async ({
  page,
  loginPage
}) => {
  await loginPage.login(
    ` ${userData.valid.username} `,
    userData.valid.password
  );

  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
  await expect(loginPage.errorMessage).toHaveText(
    invalidCredentialsMessage
  );

  await loginPage.errorCloseButton.click();
  await expect(loginPage.errorMessage).toBeHidden();

  await loginPage.login(
    userData.valid.username,
    ` ${userData.valid.password} `
  );

  await expect(page).toHaveURL(new URL("/", config.baseUrl).toString());
  await expect(loginPage.errorMessage).toHaveText(
    invalidCredentialsMessage
  );
});

test("LOG-17: double-clicking Login with valid credentials ends on inventory with no error", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.userInput.fill(userData.valid.username);
  await loginPage.passInput.fill(userData.valid.password);
  await loginPage.lgnBtn.dblclick({ delay: 0 });

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(loginPage.errorMessage).toHaveCount(0);
});

test("LOG-18: malicious input shows credentials error and does not log in", async ({
  page,
  loginPage
}) => {
  const maliciousInputs = [
    "<script>alert(1)</script>",
    "' OR '1'='1"
  ];

  for (const maliciousInput of maliciousInputs) {
    await loginPage.login(
      maliciousInput,
      userData.valid.password
    );

    await expect(page).toHaveURL(
      new URL("/", config.baseUrl).toString()
    );
    await expect(loginPage.errorMessage).toHaveText(
      invalidCredentialsMessage
    );

    await loginPage.errorCloseButton.click();
    await expect(loginPage.errorMessage).toBeHidden();
  }
});

test("LOG-20: page reload after login keeps the user on inventory", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);

  await page.reload();

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
});
