import { expect } from "@playwright/test";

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

async function login(page, loginPage) {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);
}

async function addBackpackAndCheckBadge(page, productPage) {
  await productPage.addBackpackToCart();
  await expect(page).toHaveURL(inventoryUrl);
  await expect(productPage.cartBadge).toHaveText("1");
}

function overlaps(first, second, tolerance = 1) {
  return !(
    first.right <= second.left + tolerance ||
    second.right <= first.left + tolerance ||
    first.bottom <= second.top + tolerance ||
    second.bottom <= first.top + tolerance
  );
}

function inside(inner, outer, tolerance = 1) {
  return (
    inner.left >= outer.left - tolerance &&
    inner.top >= outer.top - tolerance &&
    inner.right <= outer.right + tolerance &&
    inner.bottom <= outer.bottom + tolerance
  );
}

async function getLayoutMetrics(page) {
  return await page.evaluate(() => {
    const rectValue = (value) => {
      return {
        left: value.left,
        top: value.top,
        right: value.right,
        bottom: value.bottom,
        width: value.width,
        height: value.height
      };
    };
    const rect = (element) => rectValue(element.getBoundingClientRect());
    const clipped = (element) =>
      element.scrollWidth > element.clientWidth + 1 ||
      element.scrollHeight > element.clientHeight + 1;

    const brand = document.querySelector(".app_logo");
    const brandRange = document.createRange();
    brandRange.selectNodeContents(brand);
    const menu = document.querySelector("#react-burger-menu-btn");
    const cart = document.querySelector('[data-test="shopping-cart-link"]');
    const cards = [...document.querySelectorAll(".inventory_item")].map(
      (card) => ({
        name: card.querySelector(".inventory_item_name")?.textContent.trim(),
        card: rect(card),
        nameRect: rect(card.querySelector(".inventory_item_name")),
        descriptionRect: rect(
          card.querySelector(".inventory_item_desc")
        ),
        priceRect: rect(card.querySelector(".inventory_item_price")),
        buttonRect: rect(card.querySelector("button")),
        nameClipped: clipped(card.querySelector(".inventory_item_name")),
        descriptionClipped: clipped(
          card.querySelector(".inventory_item_desc")
        ),
        priceClipped: clipped(card.querySelector(".inventory_item_price")),
        buttonClipped: clipped(card.querySelector("button"))
      })
    );

    return {
      viewportWidth: window.innerWidth,
      bodyScrollWidth: document.body.scrollWidth,
      documentClientWidth: document.documentElement.clientWidth,
      brand: rectValue(brandRange.getBoundingClientRect()),
      menu: rect(menu),
      cart: rect(cart),
      cards
    };
  });
}

test("UI-04: inventory usable on mobile, tablet and desktop", async ({
  page,
  loginPage,
  productPage
}) => {
  const viewports = [
    { name: "mobile", width: 390, height: 844, columns: 1 },
    { name: "tablet", width: 768, height: 1024, columns: 1 },
    { name: "desktop", width: 1440, height: 900, columns: 2 }
  ];

  await login(page, loginPage);

  for (const viewport of viewports) {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height
    });
    await expect(page).toHaveURL(inventoryUrl);
    await expect(productPage.productTitle).toBeVisible();
    await expect(productPage.menuButton).toBeVisible();
    await expect(productPage.cartIcon).toBeVisible();
    await expect(productPage.productCards).toHaveCount(6);

    const metrics = await getLayoutMetrics(page);
    await expect(
      metrics.bodyScrollWidth,
      `${viewport.name}: body should not overflow horizontally`
    ).toBeLessThanOrEqual(metrics.documentClientWidth + 1);

    const cardLefts = metrics.cards.map((card) => card.card.left);
    const columns = new Set(cardLefts.map((left) => Math.round(left))).size;
    await expect(
      columns,
      `${viewport.name}: expected ${viewport.columns} product columns`
    ).toBe(viewport.columns);

    const removeButton = productPage
      .getProduct("Sauce Labs Backpack")
      .getByRole("button", { name: "Remove" });
    if (await removeButton.isVisible().catch(() => false)) {
      await productPage.removeProductFromCart("Sauce Labs Backpack");
      await expect(productPage.cartBadge).toHaveCount(0);
    }

    await productPage.addBackpackToCart();
    await expect(productPage.cartBadge).toHaveText("1");
  }
});

test("UI-05: no unexpected console or page errors through checkout", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}, testInfo) => {
  const appErrors = [];
  const thirdPartyErrors = [];
  const knownUnloadError =
    "Permissions policy violation: unload is not allowed in this document.";
  const appOrigin = new URL(page.url()).origin;

  const consoleHandler = (message) => {
    if (message.type() !== "error") {
      return;
    }

    const text = message.text();
    const location = message.location();
    const sourceUrl = location.url ?? "";
    const sourceOrigin = sourceUrl
      ? new URL(sourceUrl, appOrigin).origin
      : appOrigin;

    if (sourceOrigin !== appOrigin) {
      thirdPartyErrors.push(`${sourceUrl}: ${text}`);
      return;
    }

    if (text === knownUnloadError) {
      return;
    }

    appErrors.push(`${sourceUrl}: ${text}`);
  };
  const pageErrorHandler = (error) => {
    appErrors.push(`pageerror: ${error.message}`);
  };

  page.on("console", consoleHandler);
  page.on("pageerror", pageErrorHandler);

  await login(page, loginPage);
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
  await checkoutOverviewPage.finishOrder();
  await expect(page).toHaveURL(completeUrl);
  await expect(checkoutCompletePage.completeTitle).toBeVisible();

  page.removeListener("console", consoleHandler);
  page.removeListener("pageerror", pageErrorHandler);

  testInfo.annotations.push({
    type: "known-console-error",
    description: knownUnloadError
  });
  if (thirdPartyErrors.length > 0) {
    testInfo.annotations.push({
      type: "third-party-console-error",
      description: thirdPartyErrors.join("\n")
    });
  }

  await expect(appErrors).toEqual([]);
});

test("UI-06: key elements do not overlap or clip", async ({
  page,
  loginPage,
  productPage
}) => {
  await login(page, loginPage);
  await page.setViewportSize({ width: 390, height: 844 });

  await expect(page.locator(".app_logo")).toBeVisible();
  const metrics = await getLayoutMetrics(page);
  await expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(
    metrics.documentClientWidth + 1
  );
  await expect(overlaps(metrics.brand, metrics.menu, 1)).toBe(false);
  await expect(overlaps(metrics.brand, metrics.cart, 1)).toBe(false);
  await expect(overlaps(metrics.menu, metrics.cart, 1)).toBe(false);

  for (const card of metrics.cards) {
    await expect(
      inside(card.nameRect, card.card, 1),
      `${card.name}: name should stay within card`
    ).toBe(true);
    await expect(
      inside(card.descriptionRect, card.card, 1),
      `${card.name}: description should stay within card`
    ).toBe(true);
    await expect(
      inside(card.priceRect, card.card, 1),
      `${card.name}: price should stay within card`
    ).toBe(true);
    await expect(
      inside(card.buttonRect, card.card, 1),
      `${card.name}: button should stay within card`
    ).toBe(true);
    await expect(card.descriptionClipped).toBe(false);
    await expect(card.priceClipped).toBe(false);
    await expect(card.buttonClipped).toBe(false);
  }

  await expect(productPage.productCards).toHaveCount(6);
});

test("UI-07b: visual-user red T-shirt button stays inside its card", async ({
  page,
  loginPage
}) => {
  await loginPage.login(
    userData.visual.username,
    userData.visual.password
  );
  await expect(page).toHaveURL(inventoryUrl);
  await page.setViewportSize({ width: 390, height: 844 });

  test.fail(true, "visual_user red T-shirt button layout defect");
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const card = [...document.querySelectorAll(".inventory_item")].find(
            (item) =>
              item
                .querySelector(".inventory_item_name")
                ?.textContent.trim() ===
              "Test.allTheThings() T-Shirt (Red)"
          );
          const button = card?.querySelector("button");
          if (!card || !button) {
            return false;
          }

          const cardRect = card.getBoundingClientRect();
          const buttonRect = button.getBoundingClientRect();
          return (
            buttonRect.left >= cardRect.left - 1 &&
            buttonRect.top >= cardRect.top - 1 &&
            buttonRect.right <= cardRect.right + 1 &&
            buttonRect.bottom <= cardRect.bottom + 1
          );
        }),
      { timeout: 5000 }
    )
    .toBe(true);
});
