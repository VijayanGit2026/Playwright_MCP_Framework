import { expect } from "@playwright/test";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import productData from "../testData/products.json" with { type: "json" };
import checkoutData from "../testData/checkout.json" with { type: "json" };
import { registerHooks } from "../Hooks/hooks.js";

registerHooks(test);

test("INV-01: Verify all expected products are displayed", async ({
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
  await expect(productPage.productCards).toHaveCount(6);

  for (let index = 0; index < 6; index += 1) {
    await expect(productPage.productCards.nth(index)).toBeVisible();
  }
});

test("INV-02: Verify product names displayed in the inventory match the expected product names", async ({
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

  const actualNames = await productPage.getDisplayedProductNames();

  await expect(actualNames).toEqual(productData.names);
});

test("INV-03: Verify product prices displayed in the inventory match the expected product prices", async ({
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

  const actualPrices = await productPage.getDisplayedProductPrices();

  await expect(Object.keys(actualPrices)).toEqual(productData.names);

  for (const productName of productData.names) {
    const expectedPrice = productData.prices[productName];
    const actualPrice = actualPrices[productName];

    await expect(
      actualPrice,
      `${productName}: expected ${expectedPrice}, actual ${actualPrice}`
    ).toBe(expectedPrice);
  }
});

test("INV-04: Verify product descriptions displayed in the inventory match the expected product descriptions", async ({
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

  const actualDescriptions =
    await productPage.getDisplayedProductDescriptions();

  await expect(Object.keys(actualDescriptions)).toEqual(productData.names);

  for (const productName of productData.names) {
    const expectedDescription = productData.descriptions[productName];
    const actualDescription = actualDescriptions[productName];

    await expect(
      actualDescription,
      `${productName}: expected "${expectedDescription}", actual "${actualDescription}"`
    ).toBe(expectedDescription);
  }
});

test("INV-05: Verify product images load correctly", async ({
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

  const actualImages = await productPage.getDisplayedProductImages();

  await expect(Object.keys(actualImages)).toEqual(productData.names);

  for (const productName of productData.names) {
    const image = actualImages[productName];

    await expect(
      image.src,
      `${productName}: image source must be present`
    ).not.toBe("");
    await expect(
      image.complete,
      `${productName}: image must finish loading`
    ).toBe(true);
    await expect(
      image.naturalWidth,
      `${productName}: image natural width must be greater than zero`
    ).toBeGreaterThan(0);
  }
});

test("INV-06: Verify Add to Cart functionality", async ({
  page,
  loginPage,
  productPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();

  await productPage.addProductToCart(productName);

  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    }),
    `${productName}: button state should change to Remove`
  ).toBeVisible();
  await expect(
    productPage.cartBadge,
    "Cart badge should show one added product"
  ).toHaveText("1");
});

test("INV-07: Verify Remove functionality", async ({
  page,
  loginPage,
  productPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");

  await productPage.removeProductFromCart(productName);

  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Add to cart"
    }),
    `${productName}: button state should return to Add to cart`
  ).toBeVisible();
  await expect(
    productPage.cartBadge,
    "Cart badge should disappear after removing the last product"
  ).toHaveCount(0);
  await expect(productPage.productTitle).toBeVisible();
});

test("INV-08: Sort products by name A–Z", async ({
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

  await productPage.sortProducts("az");

  await expect(productPage.productSort).toHaveValue("az");

  const actualNames = await productPage.getDisplayedProductNames();
  const expectedNames = [...actualNames].sort((first, second) =>
    first.localeCompare(second)
  );

  await expect(actualNames).toEqual(expectedNames);
});

test("INV-09: Sort products by name Z–A", async ({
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

  await productPage.sortProducts("za");

  await expect(productPage.productSort).toHaveValue("za");

  const actualNames = await productPage.getDisplayedProductNames();
  const expectedNames = [...actualNames].sort((first, second) =>
    second.localeCompare(first)
  );

  await expect(actualNames).toEqual(expectedNames);
});

test("INV-10: Sort products by price low–high", async ({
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

  await productPage.sortProducts("lohi");

  await expect(productPage.productSort).toHaveValue("lohi");

  const pricesByName = await productPage.getDisplayedProductPrices();
  const actualOrder = Object.entries(pricesByName).map(
    ([name, price]) => ({ name, price })
  );
  const expectedOrder = [...actualOrder].sort(
    (first, second) => first.price - second.price
  );

  await expect(actualOrder).toEqual(expectedOrder);
});

test("INV-11: Sort products by price high–low", async ({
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

  await productPage.sortProducts("hilo");

  await expect(productPage.productSort).toHaveValue("hilo");

  const pricesByName = await productPage.getDisplayedProductPrices();
  const actualOrder = Object.entries(pricesByName).map(
    ([name, price]) => ({ name, price })
  );
  const expectedOrder = [...actualOrder].sort(
    (first, second) => second.price - first.price
  );

  await expect(actualOrder).toEqual(expectedOrder);
});

test("INV-12: Verify sorting correctness against actual values", async ({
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

  const originalNames = await productPage.getDisplayedProductNames();
  const originalPrices = await productPage.getDisplayedProductPrices();
  const originalOrder = originalNames.map((name) => ({
    name,
    price: originalPrices[name]
  }));
  const sortCases = [
    {
      option: "az",
      compare: (first, second) => first.name.localeCompare(second.name)
    },
    {
      option: "za",
      compare: (first, second) => second.name.localeCompare(first.name)
    },
    {
      option: "lohi",
      compare: (first, second) =>
        first.price - second.price ||
        first.name.localeCompare(second.name)
    },
    {
      option: "hilo",
      compare: (first, second) =>
        second.price - first.price ||
        first.name.localeCompare(second.name)
    }
  ];

  for (const sortCase of sortCases) {
    await productPage.sortProducts(sortCase.option);
    await expect(productPage.productSort).toHaveValue(sortCase.option);

    const actualNames = await productPage.getDisplayedProductNames();
    const actualPrices = await productPage.getDisplayedProductPrices();
    const actualOrder = actualNames.map((name) => ({
      name,
      price: actualPrices[name]
    }));
    const expectedOrder = [...originalOrder].sort(sortCase.compare);

    await expect(
      actualOrder,
      `${sortCase.option}: actual order should match calculated order`
    ).toEqual(expectedOrder);
  }
});

test("INV-13: Open product details", async ({
  page,
  loginPage,
  productPage,
  productDetailsPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await productPage.openProductDetails(productName);

  await expect(page).toHaveURL(/\/inventory-item\.html\?id=4$/);
  await expect(productDetailsPage.productName).toHaveText(productName);
  await expect(productDetailsPage.productDescription).toBeVisible();
  await expect(productDetailsPage.productPrice).toHaveText("$29.99");
  await expect(productDetailsPage.productImage).toBeVisible();
  await expect(productDetailsPage.backToProductsButton).toBeVisible();
});

test("INV-14: Verify product details match inventory", async ({
  page,
  loginPage,
  productPage,
  productDetailsPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);

  const descriptions = await productPage.getDisplayedProductDescriptions();
  const prices = await productPage.getDisplayedProductPrices();
  const images = await productPage.getDisplayedProductImages();
  const inventoryProduct = {
    name: productName,
    description: descriptions[productName],
    price: prices[productName],
    imageSource: images[productName].src
  };

  await productPage.openProductDetails(productName);

  await expect(page).toHaveURL(/\/inventory-item\.html\?id=4$/);

  const detailsProduct =
    await productDetailsPage.getProductDetails();

  await expect(
    detailsProduct,
    `${productName}: details should match inventory data`
  ).toEqual(inventoryProduct);
});

test("INV-15: Verify cart badge updates", async ({
  page,
  loginPage,
  productPage
}) => {
  const backpack = "Sauce Labs Backpack";
  const bikeLight = "Sauce Labs Bike Light";

  await loginPage.login(
    userData.valid.username,
    userData.valid.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.cartBadge).toHaveCount(0);

  await productPage.addProductToCart(backpack);
  await expect(productPage.cartBadge).toHaveText("1");

  await productPage.addProductToCart(bikeLight);
  await expect(productPage.cartBadge).toHaveText("2");

  await productPage.removeProductFromCart(backpack);
  await expect(productPage.cartBadge).toHaveText("1");

  await productPage.removeProductFromCart(bikeLight);
  await expect(productPage.cartBadge).toHaveCount(0);
});

test("INV-16: Verify repeated Add/Remove actions", async ({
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
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    })
  ).toBeVisible();

  await productPage.openCart();
  await expect(cartPage.backpack).toBeVisible();
  await cartPage.continueShopping();

  await productPage.removeProductFromCart(productName);
  await expect(productPage.cartBadge).toHaveCount(0);
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Add to cart"
    })
  ).toBeVisible();

  await productPage.openCart();
  await expect(cartPage.backpack).toHaveCount(0);
  await cartPage.continueShopping();

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    })
  ).toBeVisible();

  await productPage.openCart();
  await expect(cartPage.backpack).toBeVisible();
});

test("INV-17: Verify problem-user behavior", async ({
  page,
  loginPage,
  productPage,
  cartPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.problem.username,
    userData.problem.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  const actualNames = await productPage.getDisplayedProductNames();
  await expect(actualNames).toEqual(productData.names);

  const images = await productPage.getDisplayedProductImages();

  for (const expectedName of productData.names) {
    await expect(
      images[expectedName].src,
      `${expectedName}: problem user should show the intentional 404 image`
    ).toContain("sl-404");
  }

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    }),
    `${productName}: Add to Cart should change the button to Remove`
  ).toBeVisible();

  await productPage.removeProductFromCart(productName);
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    }),
    `${productName}: problem-user Remove remains an intentional defect`
  ).toBeVisible();
  await expect(
    productPage.cartBadge,
    "Problem-user Remove does not clear the cart badge"
  ).toHaveText("1");

  await productPage.openCart();
  await expect(
    cartPage.backpack,
    "Problem-user Remove leaves the backpack in the cart"
  ).toBeVisible();
});

test("INV-18: Verify visual-user behavior", async ({
  page,
  loginPage,
  productPage
}) => {
  const backpack = "Sauce Labs Backpack";

  await loginPage.login(
    userData.visual.username,
    userData.visual.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  const actualNames = await productPage.getDisplayedProductNames();
  await expect(actualNames).toEqual(productData.names);

  const actualPrices = await productPage.getDisplayedProductPrices();
  await expect(Object.keys(actualPrices)).toEqual(productData.names);

  for (const productName of productData.names) {
    const standardPrice = productData.prices[productName];
    const visualPrice = actualPrices[productName];

    await expect(
      visualPrice,
      `${productName}: visual-user price should be numeric`
    ).toBeGreaterThan(0);
    await expect(
      visualPrice,
      `${productName}: visual-user price should differ from standard price ${standardPrice}`
    ).not.toBe(standardPrice);
  }

  const images = await productPage.getDisplayedProductImages();

  for (const productName of productData.names) {
    await expect(
      images[productName].src,
      `${productName}: image source should be present`
    ).not.toBe("");
  }

  await expect(
    images[backpack].src,
    "Visual user should receive the intentional broken backpack image"
  ).toContain("sl-404");

  for (const productName of productData.names.filter(
    (name) => name !== backpack
  )) {
    await expect(
      images[productName].src,
      `${productName}: visual-user image should not use the broken asset`
    ).not.toContain("sl-404");
  }

  const addToCartButton = productPage
    .getProduct(backpack)
    .getByRole("button", { name: "Add to cart" });

  await expect(addToCartButton).toBeVisible();
  await expect(addToCartButton).toBeEnabled();
  await addToCartButton.click();

  await expect(productPage.cartBadge).toHaveText("1");
  await expect(
    productPage.getProduct(backpack).getByRole("button", {
      name: "Remove"
    })
  ).toBeVisible();
});

test("INV-19: Verify product layout and visibility", async ({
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
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  const actualNames = await productPage.getDisplayedProductNames();
  const actualPrices = await productPage.getDisplayedProductPrices();
  const actualDescriptions =
    await productPage.getDisplayedProductDescriptions();

  await expect(actualNames).toEqual(productData.names);
  await expect(Object.keys(actualPrices)).toEqual(productData.names);
  await expect(Object.keys(actualDescriptions)).toEqual(productData.names);

  for (const productName of productData.names) {
    const productCard = productPage.getProduct(productName);

    await expect(
      productCard,
      `${productName}: product card should be visible`
    ).toBeVisible();
    await expect(
      productCard.locator(".inventory_item_name"),
      `${productName}: name should be visible`
    ).toBeVisible();
    await expect(
      productCard.locator(".inventory_item_price"),
      `${productName}: price should be visible`
    ).toBeVisible();
    await expect(
      productCard.locator(".inventory_item_desc"),
      `${productName}: description should be visible`
    ).toBeVisible();
    await expect(
      productCard.locator(".inventory_item_img img"),
      `${productName}: image should be visible`
    ).toBeVisible();

    const addToCartButton = productCard.getByRole("button", {
      name: "Add to cart"
    });

    await expect(
      addToCartButton,
      `${productName}: Add to Cart should be visible`
    ).toBeVisible();
    await expect(
      addToCartButton,
      `${productName}: Add to Cart should be enabled`
    ).toBeEnabled();

    await expect(
      actualPrices[productName],
      `${productName}: price should match expected data`
    ).toBe(productData.prices[productName]);
    await expect(
      actualDescriptions[productName],
      `${productName}: description should match expected data`
    ).toBe(productData.descriptions[productName]);
  }

  await expect(productPage.productSort).toBeVisible();
  await productPage.sortProducts("az");
  await expect(productPage.productSort).toHaveValue("az");

  await expect(productPage.cartIcon).toBeVisible();
  await productPage.openCart();
  await expect(cartPage.cartTitle).toBeVisible();
  await cartPage.continueShopping();
  await expect(productPage.productTitle).toBeVisible();
});

test("INV-20: Verify inventory after refresh", async ({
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
  await expect(productPage.productCards).toHaveCount(6);

  const namesBeforeRefresh =
    await productPage.getDisplayedProductNames();
  const pricesBeforeRefresh =
    await productPage.getDisplayedProductPrices();

  await expect(namesBeforeRefresh).toEqual(productData.names);
  await expect(pricesBeforeRefresh).toEqual(productData.prices);

  await page.reload();

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  const namesAfterRefresh =
    await productPage.getDisplayedProductNames();
  const pricesAfterRefresh =
    await productPage.getDisplayedProductPrices();
  const descriptionsAfterRefresh =
    await productPage.getDisplayedProductDescriptions();

  await expect(namesAfterRefresh).toEqual(productData.names);
  await expect(pricesAfterRefresh).toEqual(productData.prices);
  await expect(Object.keys(descriptionsAfterRefresh)).toEqual(
    productData.names
  );

  for (const productName of productData.names) {
    const productCard = productPage.getProduct(productName);

    await expect(productCard).toBeVisible();
    await expect(
      productCard.locator(".inventory_item_desc")
    ).toBeVisible();
    await expect(
      productCard.locator(".inventory_item_img img")
    ).toBeVisible();
    await expect(
      productCard.getByRole("button", { name: "Add to cart" })
    ).toBeEnabled();

    await expect(
      descriptionsAfterRefresh[productName],
      `${productName}: description should match expected data`
    ).toBe(productData.descriptions[productName]);
  }

  await expect(productPage.productSort).toBeVisible();
  await productPage.sortProducts("az");
  await expect(productPage.productSort).toHaveValue("az");
  await expect(productPage.cartIcon).toBeVisible();
});

test("INV-21a: Verify error-user login and catalog", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.error.username,
    userData.error.password
  );

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  const actualNames = await productPage.getDisplayedProductNames();
  const actualPrices = await productPage.getDisplayedProductPrices();
  const actualImages = await productPage.getDisplayedProductImages();

  await expect(actualNames).toEqual(productData.names);
  await expect(Object.keys(actualPrices)).toEqual(productData.names);
  await expect(Object.keys(actualImages)).toEqual(productData.names);

  for (const productName of productData.names) {
    await expect(
      actualPrices[productName],
      `${productName}: error-user price should match standard`
    ).toBe(productData.prices[productName]);
    await expect(
      actualImages[productName].src,
      `${productName}: error-user image source should be present`
    ).not.toBe("");
    await expect(
      actualImages[productName].complete,
      `${productName}: error-user image should finish loading`
    ).toBe(true);
    await expect(
      actualImages[productName].naturalWidth,
      `${productName}: error-user image natural width should be greater than zero`
    ).toBeGreaterThan(0);
  }
});

test("INV-21b: Verify error-user sorting shows an alert", async ({
  page,
  loginPage,
  productPage
}) => {
  await loginPage.login(
    userData.error.username,
    userData.error.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  let dialogMessage = null;
  const dialogHandler = async (dialog) => {
    dialogMessage = dialog.message();
    await dialog.accept();
  };

  page.on("dialog", dialogHandler);
  await productPage.sortProducts("za");
  page.removeListener("dialog", dialogHandler);

  test.fail(true, "error_user sorting alert defect");
  await expect
    .poll(() => dialogMessage, { timeout: 5000 })
    .toBeNull();
});

test("INV-21c: Verify error-user Add fails for Bolt T-Shirt", async ({
  page,
  loginPage,
  productPage
}) => {
  const productName = "Sauce Labs Bolt T-Shirt";

  await loginPage.login(
    userData.error.username,
    userData.error.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Add to cart"
    })
  ).toBeVisible();

  await productPage.addProductToCart(productName);

  test.fail(true, "error_user Bolt T-Shirt Add defect");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    }),
    `${productName}: Add should change button to Remove`
  ).toBeVisible({ timeout: 5000 });
});

test("INV-21d: Verify error-user Remove fails for Backpack", async ({
  page,
  loginPage,
  productPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.error.username,
    userData.error.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Remove"
    })
  ).toBeVisible();

  await productPage.removeProductFromCart(productName);

  test.fail(true, "error_user Backpack Remove defect");
  await expect(
    productPage.getProduct(productName).getByRole("button", {
      name: "Add to cart"
    }),
    `${productName}: Remove should change button to Add to cart`
  ).toBeVisible({ timeout: 5000 });
});

test("INV-21e: Verify error-user Finish does not complete the order", async ({
  page,
  loginPage,
  productPage,
  cartPage,
  checkoutPage,
  checkoutOverviewPage
}) => {
  const productName = "Sauce Labs Backpack";

  await loginPage.login(
    userData.error.username,
    userData.error.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(productPage.productTitle).toBeVisible();
  await expect(productPage.productCards).toHaveCount(6);

  await productPage.addProductToCart(productName);
  await expect(productPage.cartBadge).toHaveText("1");
  await productPage.openCart();
  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(cartPage.cartItems).toHaveCount(1);
  await cartPage.checkout();
  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);

  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();
  await expect(page).toHaveURL(/\/checkout-step-two\.html$/);
  await expect(checkoutOverviewPage.overviewTitle).toBeVisible();

  await checkoutOverviewPage.finishOrder();

  test.fail(true, "error_user Finish defect");
  await expect(page, "Finish should reach checkout complete").toHaveURL(
    /\/checkout-complete\.html$/,
    { timeout: 5000 }
  );
});

test("INV-21f: Verify error-user Last Name stays empty", async ({
  page,
  loginPage,
  checkoutPage
}) => {
  await loginPage.login(
    userData.error.username,
    userData.error.password
  );
  await expect(page).toHaveURL(/\/inventory\.html$/);

  await page.goto("/checkout-step-one.html");
  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );

  test.fail(true, "error_user Last Name defect");
  await expect(checkoutPage.lastName).toHaveValue(
    checkoutData.valid.lastName,
    { timeout: 5000 }
  );
});
