import { BaseClass } from "./basePage.js";

export class CheckoutCompletePage extends BaseClass {

    constructor(checkoutCompletePageValue) {
        super(checkoutCompletePageValue);

        this.checkoutCompletePageValue = checkoutCompletePageValue;

        this.completeTitle = this.checkoutCompletePageValue.getByText(
            "Checkout: Complete!"
        );

        this.thankYouMessage = this.checkoutCompletePageValue.getByText(
            "Thank you for your order!"
        );

        this.confirmationImage = this.checkoutCompletePageValue.getByRole(
            "img",
            {
                name: "Pony Express"
            }
        );

        this.cartBadge = this.checkoutCompletePageValue.locator(
            '[data-test="shopping-cart-badge"]'
        );
        this.cartIcon = this.checkoutCompletePageValue.locator(
            '[data-test="shopping-cart-link"]'
        );

        this.backHomeBtn = this.checkoutCompletePageValue.getByRole("button", {
            name: "Back Home"
        });

        this.generatePdfBtn = this.checkoutCompletePageValue.getByRole("button", {
            name: /Generate PDF order/i
        });
    }

    async generatePdf() {
        const downloadPromise =
            this.checkoutCompletePageValue.waitForEvent("download");

        await this.clickIt(this.generatePdfBtn);

        return await downloadPromise;
    }

    async backHome() {
        await this.clickIt(this.backHomeBtn);
    }

    async openCart() {
        await this.clickIt(this.cartIcon);
    }
}
