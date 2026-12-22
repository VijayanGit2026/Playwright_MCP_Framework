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
