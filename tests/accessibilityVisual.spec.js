import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import checkoutData from "../testData/checkout.json" with { type: "json" };
import { registerHooks } from "../Hooks/hooks.js";

registerHooks(test);

const inventoryUrl = /\/inventory\.html$/;
const cartUrl = /\/cart\.html$/;
const stepOneUrl = /\/checkout-step-one\.html$/;
const stepTwoUrl = /\/checkout-step-two\.html$/;
const completeUrl = /\/checkout-complete\.html$/;

async function loginWithKeyboard(page) {
  await tabTo(page, "#user-name");
  await page.keyboard.type(userData.valid.username);
  await page.keyboard.press("Tab");
  await page.keyboard.type(userData.valid.password);
  await tabTo(page, "#login-button");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(inventoryUrl);
}

async function tabTo(page, selector, maxTabs = 80) {
  for (let index = 0; index < maxTabs; index += 1) {
    const matches = await page.evaluate(
      (target) => document.activeElement?.matches(target),
      selector
    );
    if (matches) {
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Unable to reach ${selector} with Tab`);
}

async function tabFullCycle(page, maxTabs = 80) {
  const focusedElements = [];
  let cartFocused = false;

  for (let index = 0; index < maxTabs; index += 1) {
    await page.keyboard.press("Tab");
    const active = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      id: document.activeElement?.id,
      dataTest: document.activeElement?.getAttribute("data-test"),
      text: document.activeElement?.textContent?.trim(),
      ariaLabel: document.activeElement?.getAttribute("aria-label")
    }));
    focusedElements.push(active);
    cartFocused =
      active.dataTest === "shopping-cart-link" ||
      cartFocused;
    if (
      index > 20 &&
      active.tag === "BODY" &&
      focusedElements.filter((item) => item.tag === "BODY").length >= 2
    ) {
      break;
    }
  }

  return { focusedElements, cartFocused };
}

async function getClip(page, selector) {
  const box = await page.locator(selector).boundingBox();
  if (!box) {
    throw new Error(`Unable to get bounding box for ${selector}`);
  }
  return box;
}

async function runAxe(page, rules) {
  const builder = new AxeBuilder({ page }).withRules(rules);
  const results = await builder.analyze();
  return results.violations;
}

async function reachCheckoutOverview({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage
}) {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
  await productPage.addBackpackToCart();
  await expect(productPage.cartBadge).toHaveText("1");
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await cartPage.checkout();
  await expect(page).toHaveURL(stepOneUrl);
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();
  await expect(page).toHaveURL(stepTwoUrl);
}

async function runAxeAcrossMainFlow({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  rules
}) {
  const violationsByPage = {};

  violationsByPage.login = await runAxe(page, rules);
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
  violationsByPage.inventory = await runAxe(page, rules);

  await productPage.addBackpackToCart();
  await expect(productPage.cartBadge).toHaveText("1");
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  violationsByPage.cart = await runAxe(page, rules);

  await cartPage.checkout();
  await expect(page).toHaveURL(stepOneUrl);
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();
  await expect(page).toHaveURL(stepTwoUrl);
  violationsByPage.checkoutOverview = await runAxe(page, rules);

  return violationsByPage;
}

test("UI-10a: keyboard-only rest of main flow reaches complete", async ({
  page,
  productPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await loginWithKeyboard(page);

  await tabTo(page, '[data-test="add-to-cart-sauce-labs-backpack"]');
  await page.keyboard.press("Enter");
  await expect(productPage.cartBadge).toHaveText("1");

  await page.goto("/cart.html");
  await expect(page).toHaveURL(cartUrl);
  await tabTo(page, '[data-test="checkout"]');
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(stepOneUrl);

  await tabTo(page, "#first-name");
  await page.keyboard.type(checkoutData.valid.firstName);
  await page.keyboard.press("Tab");
  await page.keyboard.type(checkoutData.valid.lastName);
  await page.keyboard.press("Tab");
  await page.keyboard.type(checkoutData.valid.postalCode);
  await tabTo(page, '[data-test="continue"]');
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(stepTwoUrl);

  await tabTo(page, '[data-test="finish"]');
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(completeUrl);
  await expect(checkoutCompletePage.completeTitle).toBeVisible();
  await expect(checkoutOverviewPage.overviewTitle).toHaveCount(0);
});

test("UI-10b: cart link receives keyboard focus", async ({
  page,
  loginPage,
  productPage
}, testInfo) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
  await expect(productPage.productTitle).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(inventoryUrl);

  const cycle = await tabFullCycle(page);
  testInfo.annotations.push({
    type: "keyboard-cycle",
    description: JSON.stringify(cycle.focusedElements)
  });

  test.fail(true, "cart link skipped by keyboard Tab");
  await expect
    .poll(() => cycle.cartFocused, { timeout: 5000 })
    .toBe(true);
});

test("UI-11a: input focus is visible", async ({ page }, testInfo) => {
  await tabTo(page, "#user-name");
  await expect(page.locator("#user-name")).toBeFocused();
  const caretColor = await page.locator("#user-name").evaluate(
    (input) => getComputedStyle(input).caretColor
  );

  await expect(caretColor).not.toBe("transparent");
  await expect(caretColor).not.toBe("rgba(0, 0, 0, 0)");
  testInfo.annotations.push({
    type: "focus-observation",
    description:
      "No border, outline or shadow change on focus; the text cursor is the only indicator."
  });
});

test("UI-11b: Login button has visible focus", async ({ page }) => {
  await tabTo(page, "#login-button");
  await expect(page.locator("#login-button")).toBeFocused();
  const visibleFocus = await page.locator("#login-button").evaluate(
    (button) => {
      const style = getComputedStyle(button);
      return (
        style.outlineStyle !== "none" ||
        style.boxShadow !== "none"
      );
    }
  );

  test.fail(true, "Login button lacks visible focus");
  await expect
    .poll(() => visibleFocus, {
      timeout: 5000
    })
    .toBe(true);
});

test("UI-12: accessible names and labels", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const violationsByPage = await runAxeAcrossMainFlow({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    rules: [
      "label",
      "button-name",
      "link-name",
      "aria-allowed-attr",
      "aria-valid-attr"
    ]
  });

  await expect(violationsByPage).toEqual({
    login: [],
    inventory: [],
    cart: [],
    checkoutOverview: []
  });
});

test("UI-13: WCAG AA colour contrast", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const violationsByPage = await runAxeAcrossMainFlow({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    rules: ["color-contrast"]
  });

  await expect(violationsByPage).toEqual({
    login: [],
    inventory: [],
    cart: [],
    checkoutOverview: []
  });
});

test("UI-14: checkout error alert and text", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage
}, testInfo) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
  await productPage.addBackpackToCart();
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await cartPage.checkout();
  await expect(page).toHaveURL(stepOneUrl);

  await checkoutPage.continueCheckout();
  await expect(checkoutPage.errorMessage).toHaveAttribute("role", "alert");
  await expect(checkoutPage.errorMessage).toHaveText(
    "Error: First Name is required"
  );
  testInfo.annotations.push({
    type: "accessibility-gap",
    description:
      "First Name, Last Name and Postal Code inputs lack aria-describedby and aria-invalid. The error alert announces the error, but fields are not linked to the error."
  });
});

test("UI-16: standard-user screenshot baselines", async ({
  page,
  browserName,
  loginPage,
  productPage,
  cartPage,
  checkoutPage
}) => {
  test.skip(
    process.platform !== "win32" || browserName !== "chromium",
    "UI-16 snapshots require win32 + chromium"
  );
  await page.setViewportSize({ width: 1440, height: 900 });

  await expect(page).toHaveScreenshot("ui16-login.png", {
    fullPage: true,
    animations: "disabled"
  });

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
  await expect(page).toHaveScreenshot("ui16-inventory.png", {
    fullPage: true,
    animations: "disabled",
    mask: [page.locator('[data-test="footer-copy"]')]
  });

  await productPage.addBackpackToCart();
  await expect(productPage.cartBadge).toHaveText("1");
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await expect(page).toHaveScreenshot("ui16-cart.png", {
    fullPage: true,
    animations: "disabled",
    mask: [page.locator('[data-test="footer-copy"]')]
  });

  await cartPage.checkout();
  await expect(page).toHaveURL(stepOneUrl);
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();
  await expect(page).toHaveURL(stepTwoUrl);
  await expect(page).toHaveScreenshot("ui16-overview.png", {
    fullPage: true,
    animations: "disabled",
    mask: [page.locator('[data-test="footer-copy"]')]
  });
});
