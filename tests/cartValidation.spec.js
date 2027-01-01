import { expect } from "@playwright/test";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import productData from "../testData/products.json" with { type: "json" };
import { registerHooks } from "../Hooks/hooks.js";

registerHooks(test);

test("CART-01: Add one product to cart", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.addProductToCart(productName);

  await expect(
    productPage.cartBadge,
    "Cart badge should show one added product"
  ).toHaveText("1");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    }),
    `${productName}: Add to Cart should change the button state`
  ).toBeVisible();

  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartTitle).toBeVisible();
  await expect(
    cartPage.backpack,
    `${productName}: selected product should appear in the cart`
  ).toBeVisible();
});

test("CART-02: Add multiple products to cart", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productNames = [
    "Sauce Labs Backpack",
    "Sauce Labs Bike Light"
  ];

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of productNames) {
    await productPage.addProductToCart(productName);
  }

  await expect(
    productPage.cartBadge,
    "Cart badge should show two added products"
  ).toHaveText("2");

  for (const productName of productNames) {
    await expect(
      productPage.getProduct(productName).getByRole("button", {
        name: "Remove"
      }),
      `${productName}: button state should change to Remove`
    ).toBeVisible();
  }

  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartTitle).toBeVisible();
  await expect(cartPage.cartItems).toHaveCount(2);

  for (const productName of productNames) {
    await expect(
      cartPage.getCartItem(productName),
      `${productName}: selected product should appear in the cart`
    ).toBeVisible();
  }
});

test("CART-03: Remove product from cart", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.addProductToCart(productName);
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.getCartItem(productName)).toBeVisible();

  await cartPage.removeCartItem(productName);

  await expect(
    cartPage.getCartItem(productName),
    `${productName}: removed product should no longer appear in the cart`
  ).toHaveCount(0);
  await expect(
    cartPage.cartItems,
    "Cart should be empty after removing the only product"
  ).toHaveCount(0);

  await cartPage.continueShopping();
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Add to cart"
    }),
    `${productName}: inventory button should return to Add to cart`
  ).toBeVisible();
});

test("CART-04: Verify cart item count", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productNames = [
    "Sauce Labs Backpack",
    "Sauce Labs Bike Light"
  ];

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of productNames) {
    await productPage.addProductToCart(productName);
  }

  await expect(productPage.cartBadge).toHaveText("2");
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(
    cartPage.cartItems,
    "Cart should contain exactly two items"
  ).toHaveCount(2);
  await expect(
    cartPage.cartBadge,
    "Cart badge should remain synchronized with the cart item count"
  ).toHaveText("2");
});

test("CART-05: Verify cart product names", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const expectedNames = [
    "Sauce Labs Backpack",
    "Sauce Labs Bike Light"
  ];

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of expectedNames) {
    await productPage.addProductToCart(productName);
  }

  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(expectedNames.length);

  const actualNames = await cartPage.getCartItemNames();

  await expect(actualNames).toEqual(expectedNames);
});

test("CART-06: Verify cart product prices", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const expectedNames = [
    "Sauce Labs Backpack",
    "Sauce Labs Bike Light"
  ];

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of expectedNames) {
    await productPage.addProductToCart(productName);
  }

  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(expectedNames.length);

  const actualPrices = await cartPage.getCartItemPrices();

  await expect(Object.keys(actualPrices)).toEqual(expectedNames);

  for (const productName of expectedNames) {
    await expect(
      actualPrices[productName],
      `${productName}: expected ${productData.prices[productName]}, actual ${actualPrices[productName]}`
    ).toBe(productData.prices[productName]);
  }
});

test("CART-07: Add and remove the same product repeatedly", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");
  await productPage.openCart();
  await expect(cartPage.getCartItem(productName)).toBeVisible();

  await cartPage.removeCartItem(productName);
  await expect(cartPage.cartItems).toHaveCount(0);
  await cartPage.continueShopping();

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Add to cart"
    })
  ).toBeVisible();

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");
  await productPage.openCart();
  await expect(cartPage.getCartItem(productName)).toBeVisible();

  await cartPage.removeCartItem(productName);
  await expect(cartPage.cartItems).toHaveCount(0);
  await expect(cartPage.cartBadge).toHaveCount(0);
});

test("CART-08: Navigate from inventory to cart", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.cartIcon).toBeVisible();

  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartTitle).toBeVisible();
  await expect(cartPage.continueShoppingBtn).toBeVisible();
});

test("CART-09: Navigate from cart to inventory", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.openCart();
  await expect(page).toHaveURL(/\/cart\.html$/);

  await cartPage.continueShopping();

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);
});

test("CART-10: Verify cart state after navigation", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");

  await productPage.openCart();
  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.getCartItem(productName)).toBeVisible();

  await cartPage.continueShopping();
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.cartBadge).toHaveText("1");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    })
  ).toBeVisible();

  await productPage.openCart();
  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.getCartItem(productName)).toBeVisible();
});

test("CART-11: Checkout with empty cart", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(0);
  await expect(cartPage.checkoutBtn).toBeVisible();
  await expect(cartPage.checkoutBtn).toBeEnabled();

  await cartPage.checkout();

  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
  await expect(checkoutPage.checkoutTitle).toHaveText(
    "Checkout: Your Information"
  );
});

test("CART-12: Verify cart state after browser refresh", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.addProductToCart(productName);
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.getCartItem(productName)).toBeVisible();
  await expect(cartPage.cartBadge).toHaveText("1");

  await page.reload();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartTitle).toBeVisible();
  await expect(cartPage.cartItems).toHaveCount(1);
  await expect(cartPage.getCartItem(productName)).toBeVisible();
  await expect(cartPage.cartBadge).toHaveText("1");
});

test("CART-13: Verify cart state after logout and login", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");

  await productPage.logout();
  await expect(page).toHaveURL(/\/$/);
  await expect(loginPage.userInput).toBeVisible();

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(
    productPage.cartBadge,
    "Logout and login retains the stale cart badge"
  ).toHaveText("1");

  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartTitle).toBeVisible();
  await expect(
    cartPage.getCartItem(productName),
    "Cart retains the backpack after logout and login"
  ).toBeVisible();
  await expect(
    cartPage.cartBadge,
    "Cart badge remains synchronized after logout and login"
  ).toHaveText("1");
});

test("CART-14: Verify product removal updates badge and cart", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const removedProduct = "Sauce Labs Backpack";
  const remainingProduct = "Sauce Labs Bike Light";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.addProductToCart(removedProduct);
  await productPage.addProductToCart(remainingProduct);
  await expect(productPage.cartBadge).toHaveText("2");

  await productPage.openCart();
  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(2);

  await cartPage.removeCartItem(removedProduct);

  await expect(cartPage.getCartItem(removedProduct)).toHaveCount(0);
  await expect(cartPage.getCartItem(remainingProduct)).toBeVisible();
  await expect(cartPage.cartItems).toHaveCount(1);
  await expect(cartPage.cartBadge).toHaveText("1");

  await cartPage.continueShopping();
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(
    productPage.getProduct(removedProduct).getByRole("button", {
      name: "Add to cart"
    })
  ).toBeVisible();
  await expect(
    productPage.getProduct(remainingProduct).getByRole("button", {
      name: "Remove"
    })
  ).toBeVisible();
  await expect(productPage.cartBadge).toHaveText("1");
});

test("CART-15: Verify cart after adding all products", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of productData.names) {
    await productPage.addProductToCart(productName);
  }

  await expect(productPage.cartBadge).toHaveText("6");
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(6);
  await expect(cartPage.cartBadge).toHaveText("6");

  const actualNames = await cartPage.getCartItemNames();
  await expect(actualNames).toEqual(productData.names);
});

test("CART-16: Verify cart after removing all products", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of productData.names) {
    await productPage.addProductToCart(productName);
  }

  await expect(productPage.cartBadge).toHaveText("6");
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(6);

  for (const productName of productData.names) {
    await cartPage.removeCartItem(productName);
  }

  await expect(cartPage.cartItems).toHaveCount(0);
  await expect(cartPage.cartBadge).toHaveCount(0);

  await cartPage.continueShopping();
  await expect(page).toHaveURL(/\/inventory\.html$/);

  for (const productName of productData.names) {
    await expect(
      productPage.getProduct(productName).getByRole("button", {
        name: "Add to cart"
      }),
      `${productName}: button should return to Add to cart`
    ).toBeVisible();
  }

  await expect(productPage.cartBadge).toHaveCount(0);
});

test("CART-17: Verify cart contents remain consistent", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const expectedNames = productData.names.slice(0, 3);

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  await expect(productPage.productNames).toHaveText(productData.names);
  const inventoryNames = await productPage.getDisplayedProductNames();
  const inventoryPrices = await productPage.getDisplayedProductPrices();

  await expect(inventoryNames).toEqual(productData.names);

  for (const productName of expectedNames) {
    await productPage.addProductToCart(productName);
  }

  await expect(productPage.cartBadge).toHaveText("3");
  await productPage.openCart();

  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(3);
  await expect(cartPage.cartBadge).toHaveText("3");

  const cartNames = await cartPage.getCartItemNames();
  const cartPrices = await cartPage.getCartItemPrices();

  await expect(cartNames).toEqual(expectedNames);
  await expect(Object.keys(cartPrices)).toEqual(expectedNames);

  for (const productName of expectedNames) {
    await expect(
      cartPrices[productName],
      `${productName}: cart price should match inventory price`
    ).toBe(inventoryPrices[productName]);
  }
});
