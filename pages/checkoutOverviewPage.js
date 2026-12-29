import { BaseClass } from "./basePage.js";

export class CheckoutOverviewPage extends BaseClass {

    constructor(checkoutOverviewPageValue) {
        super(checkoutOverviewPageValue);

        this.checkoutOverviewPageValue = checkoutOverviewPageValue;

        this.overviewTitle = this.checkoutOverviewPageValue.getByText(
            "Checkout: Overview"
        );

        this.backpack = this.checkoutOverviewPageValue.getByText(
            "Sauce Labs Backpack"
        );

        this.overviewItems = this.checkoutOverviewPageValue.locator(
            ".cart_item"
        );
        this.overviewItemNames = this.checkoutOverviewPageValue.locator(
            ".inventory_item_name"
        );
        this.overviewItemPrices = this.checkoutOverviewPageValue.locator(
            ".inventory_item_price"
        );
        this.itemTotal = this.checkoutOverviewPageValue.locator(
            ".summary_subtotal_label"
        );
        this.tax = this.checkoutOverviewPageValue.locator(
            ".summary_tax_label"
        );
        this.total = this.checkoutOverviewPageValue.locator(
            ".summary_total_label"
        );

        this.finishBtn = this.checkoutOverviewPageValue.getByRole("button", {
            name: "Finish"
        });
        this.cancelBtn = this.checkoutOverviewPageValue.getByRole("button", {
            name: "Cancel"
        });
    }

    async finishOrder() {
        await this.clickIt(this.finishBtn);
    }

    async cancelOrder() {
        await this.clickIt(this.cancelBtn);
    }

    getOverviewItem(productName) {
        return this.overviewItems.filter({
            has: this.checkoutOverviewPageValue.getByText(productName, {
                exact: true
            })
        });
    }
}
