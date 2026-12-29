import { expect } from "@playwright/test";

import { test } from "../fixtures/fixtureFile.js";
import userData from "../testData/user.json" with { type: "json" };
import checkoutData from "../testData/checkout.json" with { type: "json" };
import { registerHooks } from "../Hooks/hooks.js";

registerHooks(test);

const stepOneUrl = /\/checkout-step-one\.html$/;
const stepTwoUrl = /\/checkout-step-two\.html$/;
const cartUrl = /\/cart\.html$/;
const firstNameRequired = "Error: First Name is required";
const lastNameRequired = "Error: Last Name is required";
const postalCodeRequired = "Error: Postal Code is required";

test.beforeEach(async ({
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

  await productPage.addBackpackToCart();
  await productPage.openCart();
  await expect(page).toHaveURL(cartUrl);

  await cartPage.checkout();
  await expect(page).toHaveURL(stepOneUrl);
});

test("CHK-01: valid details reach checkout step two", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();

  await expect(page).toHaveURL(stepTwoUrl);
});

test("CHK-02: all fields empty shows first name required", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.continueCheckout();

  await expect(checkoutPage.errorMessage).toHaveText(firstNameRequired);
  await expect(page).toHaveURL(stepOneUrl);
});

test("CHK-03: empty first name shows first name required", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    "",
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();

  await expect(checkoutPage.errorMessage).toHaveText(firstNameRequired);
  await expect(page).toHaveURL(stepOneUrl);
});

test("CHK-04: empty last name shows last name required", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    "",
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueCheckout();

  await expect(checkoutPage.errorMessage).toHaveText(lastNameRequired);
  await expect(page).toHaveURL(stepOneUrl);
});

test("CHK-05: empty postal code shows postal code required", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    ""
  );
  await checkoutPage.continueCheckout();

  await expect(checkoutPage.errorMessage).toHaveText(postalCodeRequired);
  await expect(page).toHaveURL(stepOneUrl);
});

test("CHK-07: error close button removes the error", async ({
  checkoutPage
}) => {
  await checkoutPage.continueCheckout();
  await expect(checkoutPage.errorMessage).toHaveText(firstNameRequired);

  await checkoutPage.closeError();

  await expect(checkoutPage.errorMessage).toBeHidden();
});

test("CHK-08: special characters in all fields reach checkout step two", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    checkoutData.special.firstName,
    checkoutData.special.lastName,
    checkoutData.special.postalCode
  );
  await checkoutPage.continueCheckout();

  await expect(page).toHaveURL(stepTwoUrl);
});

test("CHK-09: numeric names with valid postal code reach checkout step two", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    checkoutData.numeric.firstName,
    checkoutData.numeric.lastName,
    checkoutData.numeric.postalCode
  );
  await checkoutPage.continueCheckout();

  await expect(page).toHaveURL(stepTwoUrl);
});

test("CHK-10: 200 characters in each field reach checkout step two", async ({
  page,
  checkoutPage
}) => {
  const longValue = checkoutData.long.character.repeat(
    checkoutData.long.length
  );

  await checkoutPage.fillCheckoutDetails(
    longValue,
    longValue,
    longValue
  );
  await checkoutPage.continueCheckout();

  await expect(page).toHaveURL(stepTwoUrl);
});

test("CHK-11: spaces only in all fields reach checkout step two", async ({
  page,
  checkoutPage
}) => {
  test.info().annotations.push({
    type: "observed behavior",
    description:
      "Possible defect: spaces-only values are accepted and reach checkout step two."
  });

  await checkoutPage.fillCheckoutDetails(
    checkoutData.spaces.firstName,
    checkoutData.spaces.lastName,
    checkoutData.spaces.postalCode
  );
  await checkoutPage.continueCheckout();

  await expect(page).toHaveURL(stepTwoUrl);
});

test("CHK-12: Cancel returns to cart", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.cancelCheckout();

  await expect(page).toHaveURL(cartUrl);
});

test("CHK-13: after Cancel, backpack is still in cart", async ({
  page,
  checkoutPage,
  cartPage
}) => {
  await checkoutPage.cancelCheckout();
  await expect(page).toHaveURL(cartUrl);

  await expect(cartPage.backpack).toBeVisible();
});

test("CHK-14: fields are empty after Cancel and Checkout again", async ({
  page,
  checkoutPage,
  cartPage
}) => {
  test.info().annotations.push({
    type: "observed behavior",
    description:
      "Observed behavior: checkout fields are cleared after Cancel and Checkout again."
  });

  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.cancelCheckout();
  await expect(page).toHaveURL(cartUrl);

  await cartPage.checkout();
  await expect(page).toHaveURL(stepOneUrl);
  await expect(checkoutPage.firstName).toHaveValue("");
  await expect(checkoutPage.lastName).toHaveValue("");
  await expect(checkoutPage.postalCode).toHaveValue("");
});

test("CHK-15: double-clicking Continue with valid details ends on checkout step two", async ({
  page,
  checkoutPage
}) => {
  await checkoutPage.fillCheckoutDetails(
    checkoutData.valid.firstName,
    checkoutData.valid.lastName,
    checkoutData.valid.postalCode
  );
  await checkoutPage.continueBtn.dblclick({ delay: 0 });

  await expect(page).toHaveURL(stepTwoUrl);
});
