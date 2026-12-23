import { BaseClass } from "./basePage.js";

export class CartPage extends BaseClass {
  constructor(cartPageValue) {
    super(cartPageValue);

    this.cartPageValue = cartPageValue;

    this.cartTitle = this.cartPageValue.getByText("Your Cart");

    this.cartItems = this.cartPageValue.locator(".cart_item");
    this.cartItemNames = this.cartPageValue.locator(
      ".inventory_item_name"
    );
    this.cartBadge = this.cartPageValue.locator(
      '[data-test="shopping-cart-badge"]'
    );

    this.backpack = this.cartPageValue
      .locator(".cart_item")
      .filter({ hasText: "Sauce Labs Backpack" });

    this.checkoutBtn = this.cartPageValue.getByRole("button", {
      name: "Checkout",
    });

    this.continueShoppingBtn = this.cartPageValue.locator(
      '[data-test="continue-shopping"]'
    );
  }

  async checkout() {
    await this.clickIt(this.checkoutBtn);
  }

  async continueShopping() {
    await this.clickIt(this.continueShoppingBtn);
  }

  getCartItem(productName) {
    return this.cartItems.filter({
      has: this.cartPageValue.getByText(productName, { exact: true })
    });
  }

  async getCartItemNames() {
    return await this.cartItemNames.allTextContents();
  }

  async getCartItemPrices() {
    const cartItems = await this.cartItems.all();
    const pricesByName = {};

    for (const cartItem of cartItems) {
      const productName = (
        await cartItem.locator(".inventory_item_name").textContent()
      ).trim();
      const priceText = (
        await cartItem.locator(".inventory_item_price").textContent()
      ).trim();
      const priceMatch = priceText.match(/^\$(\d+\.\d{2})$/);

      if (!priceMatch) {
        throw new Error(
          `Invalid cart price text for ${productName}: ${priceText}`
        );
      }

      const price = Number(priceMatch[1]);

      if (!Number.isFinite(price)) {
        throw new Error(
          `Unable to parse cart price for ${productName}: ${priceText}`
        );
      }

      pricesByName[productName] = price;
    }

    return pricesByName;
  }

  async removeCartItem(productName) {
    await this.clickIt(
      this.getCartItem(productName).getByRole("button", {
        name: "Remove"
      })
    );
  }
}

