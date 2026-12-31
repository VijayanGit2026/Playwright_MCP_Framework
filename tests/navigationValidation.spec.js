import { expect } from "@playwright/test";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import navigationData from "../testData/navigation.json" with {
  type: "json"
};
import { registerHooks } from "../Hooks/hooks.js";
import { config } from "../config/configReader.js";

registerHooks(test);

const loginUrl = new URL("/", config.baseUrl).toString();
const inventoryUrl = /\/inventory\.html$/;
const cartUrl = /\/cart\.html$/;

async function login(page, loginPage) {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
}

async function getProductButtonTexts(productPage, products) {
  const buttonTexts = {};

  for (const productName of products) {
    buttonTexts[productName] = await productPage
      .getProduct(productName)
      .locator("button")
      .textContent();
  }

  return buttonTexts;
}

test("NAV-01: side menu opens and shows All Items, About, Logout and Reset App State", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await productPage.openMenu();

  await expect(productPage.allItemsLink).toBeVisible();
  await expect(productPage.allItemsLink).toHaveText("All Items");
  await expect(productPage.aboutLink).toBeVisible();
  await expect(productPage.aboutLink).toHaveText("About");
  await expect(productPage.logoutLink).toBeVisible();
  await expect(productPage.logoutLink).toHaveText("Logout");
  await expect(productPage.resetAppStateLink).toBeVisible();
  await expect(productPage.resetAppStateLink).toHaveText("Reset App State");
});

test("NAV-02: close button hides the menu", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await productPage.openMenu();
  await expect(productPage.allItemsLink).toBeVisible();

  await productPage.closeMenu();
  await expect(productPage.allItemsLink).toBeHidden();
  await expect(productPage.aboutLink).toBeHidden();
  await expect(productPage.logoutLink).toBeHidden();
  await expect(productPage.resetAppStateLink).toBeHidden();
});

test("NAV-03: Logout returns to the login page", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await productPage.logout();

  await expect(page).toHaveURL(loginUrl);
  await expect(loginPage.userInput).toBeVisible();
});

test("NAV-04: Reset App State clears cart badge and cart; report product button behavior", async ({
  page,
  loginPage,
  productPage,
  cartPage
}, testInfo) => {
  await login(page, loginPage);
  const products = navigationData.twoItems;

  for (const productName of products) {
    await productPage.addProductToCart(productName);
  }
  await expect(productPage.cartBadge).toHaveText("2");

  const buttonsBeforeReset = await getProductButtonTexts(
    productPage,
    products
  );
  await expect(buttonsBeforeReset).toEqual({
    "Sauce Labs Backpack": "Remove",
    "Sauce Labs Bike Light": "Remove"
  });

  await productPage.openMenu();
  await productPage.resetAppState();

  await expect(productPage.cartBadge).toHaveCount(0);
  const buttonsImmediatelyAfterReset = await getProductButtonTexts(
    productPage,
    products
  );
  await expect(buttonsImmediatelyAfterReset).toEqual({
    "Sauce Labs Backpack": "Remove",
    "Sauce Labs Bike Light": "Remove"
  });

  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await expect(cartPage.cartItems).toHaveCount(0);

  await page.goBack({ waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(inventoryUrl);
  await page.reload();
  await expect(page).toHaveURL(inventoryUrl);

  const buttonsAfterReload = await getProductButtonTexts(
    productPage,
    products
  );
  await expect(buttonsAfterReload).toEqual({
    "Sauce Labs Backpack": "Add to cart",
    "Sauce Labs Bike Light": "Add to cart"
  });
  await expect(productPage.cartBadge).toHaveCount(0);

  testInfo.annotations.push({
    type: "observed-behavior",
    description:
      "Before Reset App State, both product buttons showed Remove. Immediately after reset, badge and cart cleared but both buttons still showed Remove. After reload, both buttons showed Add to cart."
  });
});

test("NAV-05: About link href points to saucelabs.com", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await productPage.openMenu();

  await expect(productPage.aboutLink).toHaveAttribute(
    "href",
    /^https?:\/\/(?:www\.)?saucelabs\.com\/?/
  );
});

test("NAV-06: browser Back and Forward between inventory and cart show correct pages", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  await login(page, loginPage);
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await expect(cartPage.cartTitle).toBeVisible();

  await page.goBack({ waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(inventoryUrl);
  await expect(productPage.productTitle).toBeVisible();

  await page.goForward({ waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(cartUrl);
  await expect(cartPage.cartTitle).toBeVisible();
});

test("NAV-07: protected pages without login redirect to login with access error", async ({
  page,
  loginPage
}) => {
  for (const path of navigationData.protectedPaths) {
    await page.goto(path);
    await expect(page).toHaveURL(loginUrl);
    await expect(loginPage.userInput).toBeVisible();
    await expect(loginPage.errorMessage).toHaveText(
      `Epic sadface: You can only access '${path}' when you are logged in.`
    );
  }
});

test("NAV-08: after adding an item, reload keeps user logged in and cart badge", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await productPage.addProductToCart(navigationData.twoItems[0]);
  await expect(productPage.cartBadge).toHaveText("1");

  await page.reload();
  await expect(page).toHaveURL(inventoryUrl);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.cartBadge).toHaveText("1");
});

test("NAV-09: after logout, direct access to /cart.html is blocked", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await productPage.logout();
  await expect(page).toHaveURL(loginUrl);

  await page.goto("/cart.html");
  await expect(page).toHaveURL(loginUrl);
  await expect(loginPage.userInput).toBeVisible();
  await expect(loginPage.errorMessage).toHaveText(
    "Epic sadface: You can only access '/cart.html' when you are logged in."
  );
});

test("NAV-10: after login the inventory page is shown", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);
});

test("NAV-11: open and close the menu five times; it still works", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);

  for (let cycle = 0; cycle < 5; cycle += 1) {
    await productPage.openMenu();
    await expect(productPage.allItemsLink).toBeVisible();
    await productPage.closeMenu();
    await expect(productPage.allItemsLink).toBeHidden();
  }
});
