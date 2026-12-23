import { BaseClass } from "./basePage.js";

export class ProductDetailsPage extends BaseClass {
  constructor(productDetailsPageValue) {
    super(productDetailsPageValue);

    this.productDetailsPageValue = productDetailsPageValue;

    this.productName = this.productDetailsPageValue.locator(
      ".inventory_details_name"
    );
    this.productDescription = this.productDetailsPageValue.locator(
      ".inventory_details_desc"
    );
    this.productPrice = this.productDetailsPageValue.locator(
      ".inventory_details_price"
    );
    this.productImage = this.productDetailsPageValue.locator(
      ".inventory_details_img"
    );
    this.backToProductsButton = this.productDetailsPageValue.locator(
      '[data-test="back-to-products"]'
    );
  }

  async backToProducts() {
    await this.clickIt(this.backToProductsButton);
  }

  async getProductDetails() {
    const name = (await this.productName.textContent()).trim();
    const description = (
      await this.productDescription.textContent()
    ).trim();
    const priceText = (await this.productPrice.textContent()).trim();
    const priceMatch = priceText.match(/^\$(\d+\.\d{2})$/);

    if (!priceMatch) {
      throw new Error(`Invalid product details price: ${priceText}`);
    }

    const price = Number(priceMatch[1]);

    if (!Number.isFinite(price)) {
      throw new Error(`Unable to parse product details price: ${priceText}`);
    }

    const imageSource = await this.productImage.evaluate(
      (element) => element.src
    );

    return {
      name,
      description,
      price,
      imageSource
    };
  }
}
