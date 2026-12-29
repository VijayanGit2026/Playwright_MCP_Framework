import { expect } from "@playwright/test";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import productData from "../testData/products.json" with { type: "json" };
import checkoutData from "../testData/checkout.json" with { type: "json" };
import overviewData from "../testData/checkoutOverview.json" with {
  type: "json"
};
import { registerHooks } from "../Hooks/hooks.js";

registerHooks(test);

const stepTwoUrl = /\/checkout-step-two\.html$/;
const inventoryUrl = /\/inventory\.html$/;
const cartUrl = /\/cart\.html$/;
const completeUrl = /\/checkout-complete\.html$/;

function toCents(price) {
  return Math.round(price * 100);
}

function calculateTotals(products) {
  const itemTotalCents = products.reduce(
    (total, productName) =>
      total + toCents(productData.prices[productName]),
    0
  );
  const taxCents = Math.round((itemTotalCents * 8) / 100);
  const finalTotalCents = itemTotalCents + taxCents;

  return {
    itemTotalCents,
    taxCents,
    finalTotalCents
  };
}

function formatMoney(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function expectedPriceTexts(products) {
  return products.map(
    (productName) => formatMoney(toCents(productData.prices[productName]))
  );
}

async function reachOverview({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  products,
  removeFromCart = []
}) {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );
  await expect(page).toHaveURL(inventoryUrl);

  for (const productName of products) {
    await productPage.addProductToCart(productName);
  }

  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);

  for (const productName of removeFromCart) {
    await cartPage.removeCartItem(productName);
  }

  await cartPage.checkout();
  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);

  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();
  await expect(page).toHaveURL(stepTwoUrl);
}

async function assertTotals(checkoutOverviewPage, products) {
  const totals = calculateTotals(products);

  await expect(checkoutOverviewPage.itemTotal).toHaveText(
    `Item total: ${formatMoney(totals.itemTotalCents)}`
  );
  await expect(checkoutOverviewPage.tax).toHaveText(
    `Tax: ${formatMoney(totals.taxCents)}`
  );
  await expect(checkoutOverviewPage.total).toHaveText(
    `Total: ${formatMoney(totals.finalTotalCents)}`
  );
}

test("OVR-01: selected items appear in the overview", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  await expect(checkoutOverviewPage.overviewItems).toHaveCount(
    products.length
  );
  for (const productName of products) {
    await expect(
      checkoutOverviewPage.getOverviewItem(productName)
    ).toBeVisible();
  }
});

test("OVR-02: item names match", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  await expect(checkoutOverviewPage.overviewItemNames).toHaveText(products);
});

test("OVR-03: item prices match", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  await expect(checkoutOverviewPage.overviewItemPrices).toHaveText(
    expectedPriceTexts(products)
  );
});

test("OVR-04: item total equals the sum of prices", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  const totals = calculateTotals(products);
  await expect(checkoutOverviewPage.itemTotal).toHaveText(
    `Item total: ${formatMoney(totals.itemTotalCents)}`
  );
});

test("OVR-05: tax is correct", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  const totals = calculateTotals(products);
  await expect(checkoutOverviewPage.tax).toHaveText(
    `Tax: ${formatMoney(totals.taxCents)}`
  );
});

test("OVR-06: final total equals item total plus tax", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  const totals = calculateTotals(products);
  await expect(checkoutOverviewPage.total).toHaveText(
    `Total: ${formatMoney(totals.finalTotalCents)}`
  );
});

test("OVR-07: all totals correct for one item", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.oneItem;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  await assertTotals(checkoutOverviewPage, products);
});

test("OVR-08: all totals correct for three items", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.threeItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  await assertTotals(checkoutOverviewPage, products);
});

test("OVR-09: removing one cart item excludes it from totals", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.twoItems;
  const removedProduct = "Sauce Labs Bike Light";
  const expectedProducts = products.filter(
    (productName) => productName !== removedProduct
  );

  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products,
    removeFromCart: [removedProduct]
  });

  await expect(checkoutOverviewPage.overviewItemNames).toHaveText(
    expectedProducts
  );
  await assertTotals(checkoutOverviewPage, expectedProducts);
});

test("OVR-10: Cancel returns to inventory", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products: overviewData.oneItem
  });

  await checkoutOverviewPage.cancelOrder();
  await expect(page).toHaveURL(inventoryUrl);
});

test("OVR-11: after Cancel, cart still has the items", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.twoItems;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  await checkoutOverviewPage.cancelOrder();
  await expect(page).toHaveURL(inventoryUrl);
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);
  await expect(cartPage.cartItemNames).toHaveText(products);
});

test("OVR-12: Finish reaches checkout complete", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products: overviewData.oneItem
  });

  await checkoutOverviewPage.finishOrder();
  await expect(page).toHaveURL(completeUrl);
});

test("OVR-13: all products displayed total equals independently calculated total", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const products = overviewData.allProducts;
  await reachOverview({
    page,
    loginPage,
    productPage,
    cartPage,
    checkoutPage,
    products
  });

  const totals = calculateTotals(products);
  await expect(checkoutOverviewPage.total).toHaveText(
    `Total: ${formatMoney(totals.finalTotalCents)}`
  );
});
