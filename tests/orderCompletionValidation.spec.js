import { expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import checkoutData from "../testData/checkout.json" with { type: "json" };
import orderCompletionData from "../testData/orderCompletion.json" with {
  type: "json"
};
import { registerHooks } from "../Hooks/hooks.js";

registerHooks(test);

const inventoryUrl = /\/inventory\.html$/;
const cartUrl = /\/cart\.html$/;
const stepOneUrl = /\/checkout-step-one\.html$/;
const stepTwoUrl = /\/checkout-step-two\.html$/;
const completeUrl = /\/checkout-complete\.html$/;

async function reachOverview({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  products,
  login = true
}) {
  if (login) {
    await loginPage.login(
      userData.valid.username,
      userData.valid.password
    );
    await expect(page).toHaveURL(inventoryUrl);
  }

  for (const productName of products) {
    await productPage.addProductToCart(productName);
  }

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

async function completeOrder({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage,
  products,
  login = true
}) {
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products,
    login
  });
  await checkoutOverviewPage.finishOrder();
  await expect(page).toHaveURL(completeUrl);
  await expect(checkoutCompletePage.completeTitle).toBeVisible();
}

test("ORD-01: Finish reaches /checkout-complete.html", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });
});

test("ORD-02: shows Thank you for your order!", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  await expect(checkoutCompletePage.thankYouMessage).toHaveText(
    "Thank you for your order!"
  );
});

test("ORD-03: confirmation image is visible and loaded, and title is Checkout: Complete!", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  await expect(checkoutCompletePage.completeTitle).toHaveText(
    "Checkout: Complete!"
  );
  await expect(checkoutCompletePage.confirmationImage).toBeVisible();
  await expect(checkoutCompletePage.confirmationImage).toHaveJSProperty(
    "complete",
    true
  );
  await expect
    .poll(async () =>
      checkoutCompletePage.confirmationImage.evaluate(
        (image) => image.naturalWidth
      )
    )
    .toBeGreaterThan(0);
});

test("ORD-04: cart badge is gone and the cart is empty", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  await expect(checkoutCompletePage.cartBadge).toHaveCount(0);
  await checkoutCompletePage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await expect(cartPage.cartItems).toHaveCount(0);
});

test("ORD-05: Back Home returns to /inventory.html", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  await checkoutCompletePage.backHome();
  await expect(page).toHaveURL(inventoryUrl);
});

test("ORD-06: after completion, direct /checkout-step-two.html shows observed empty overview", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}, testInfo) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  testInfo.annotations.push({
    type: "observed-behavior",
    description:
      "Direct navigation to /checkout-step-two.html after completion rendered Checkout: Overview with no cart items, $0 item total, $0.00 tax, $0.00 total, and Finish/Cancel controls."
  });

  await page.goto("/checkout-step-two.html");
  await expect(page).toHaveURL(stepTwoUrl);
  await expect(checkoutOverviewPage.overviewTitle).toHaveText(
    "Checkout: Overview"
  );
  await expect(checkoutOverviewPage.overviewItems).toHaveCount(0);
  await expect(checkoutOverviewPage.itemTotal).toHaveText("Item total: $0");
  await expect(checkoutOverviewPage.tax).toHaveText("Tax: $0.00");
  await expect(checkoutOverviewPage.total).toHaveText("Total: $0.00");
  await expect(checkoutOverviewPage.finishBtn).toBeVisible();
  await expect(checkoutOverviewPage.cancelBtn).toBeVisible();
});

test("ORD-07: complete a second order in the same session", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  await checkoutCompletePage.backHome();
  await expect(page).toHaveURL(inventoryUrl);
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.secondOrderItems,
    login: false
  });
});

test("ORD-08: complete an order with three products", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.threeItems
  });
});

test("ORD-09: double-clicking Finish ends on the complete page", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products: orderCompletionData.firstOrderItems
  });

  await checkoutOverviewPage.finishBtn.dblclick();
  await expect(page).toHaveURL(completeUrl);
  await expect(checkoutCompletePage.completeTitle).toBeVisible();
});

test("ORD-10: overview Cancel to cart checkout again then complete", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}) => {
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products: orderCompletionData.cancelFlowItems
  });

  await checkoutOverviewPage.cancelOrder();
  await expect(page).toHaveURL(inventoryUrl);
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await expect(cartPage.cartItemNames).toHaveText(
    orderCompletionData.cancelFlowItems
  );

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
});

test("ORD-11: generated PDF downloads, is named .pdf, is not empty and starts with %PDF", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage,
  checkoutCompletePage
}, testInfo) => {
  await completeOrder({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    products: orderCompletionData.firstOrderItems
  });

  const download = await checkoutCompletePage.generatePdf();
  const suggestedFilename = download.suggestedFilename();
  const fileName = suggestedFilename
    .split(/[\\/]/)
    .pop()
    .replace(/[^a-zA-Z0-9._-]/g, "_");

  expect(fileName).toMatch(/\.pdf$/i);

  const downloadPath = testInfo.outputPath(fileName);
  await download.saveAs(downloadPath);
  const downloadedFile = await readFile(downloadPath);

  expect(downloadedFile.length).toBeGreaterThan(0);
  expect(downloadedFile.subarray(0, 4).toString("ascii")).toBe("%PDF");
});
