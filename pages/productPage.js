import { BaseClass } from "./basePage.js";

export class ProductPage extends BaseClass {

    constructor(productPageValue) {
        super(productPageValue);

        this.productPageValue = productPageValue;

        // Product page title
        this.productTitle = this.productPageValue.getByText("Products");

        // Product cards and selected-product controls
        this.productCards = this.productPageValue.locator(".inventory_item");
        this.backpack = this.getProduct("Sauce Labs Backpack");
        this.addToCartBtn = this.backpack.getByRole("button", {
            name: "Add to cart"
        });

        // Product sorting
        this.productSort = this.productPageValue.locator(
            '[data-test="product-sort-container"]'
        );

        // Cart item count and icon
        this.cartBadge = this.productPageValue.locator(
            '[data-test="shopping-cart-badge"]'
        );
        this.cartIcon = this.productPageValue.locator(
            '[data-test="shopping-cart-link"]'
        );

        // Authentication menu
        this.menuButton = this.productPageValue.locator(
            "#react-burger-menu-btn"
        );
        this.logoutLink = this.productPageValue.locator(
            "#logout_sidebar_link"
        );
    }

    getProduct(productName) {
        return this.productCards.filter({
            has: this.productPageValue.getByText(productName, { exact: true })
        });
    }

    async addProductToCart(productName) {
        const product = this.getProduct(productName);
        await this.clickIt(product.getByRole("button", { name: "Add to cart" }));
    }

    async removeProductFromCart(productName) {
        const product = this.getProduct(productName);
        await this.clickIt(product.getByRole("button", { name: "Remove" }));
    }

    async addBackpackToCart() {
        await this.addProductToCart("Sauce Labs Backpack");
    }

    async sortProducts(sortOption) {
        const sortValues = {
            "Name (A to Z)": "az",
            "Name (Z to A)": "za",
            "Price (low to high)": "lohi",
            "Price (high to low)": "hilo",
            az: "az",
            za: "za",
            lohi: "lohi",
            hilo: "hilo"
        };
        const value = sortValues[sortOption];

        if (!value) {
            throw new Error(`Unsupported product sort option: ${sortOption}`);
        }

        await this.productSort.selectOption(value);
    }

    async openProductDetails(productName) {
        const product = this.getProduct(productName);
        await this.clickIt(product.getByText(productName, { exact: true }));
    }

    getProductDetailsTitle(productName) {
        return this.productPageValue.getByText(productName, { exact: true });
    }

    async getCartBadgeCount() {
        if (!(await this.cartBadge.isVisible().catch(() => false))) {
            return 0;
        }

        return Number(await this.cartBadge.innerText());
    }

    async openCart() {
        await this.clickIt(this.cartIcon);
    }

    async logout() {
        await this.clickIt(this.menuButton);
        await this.clickIt(this.logoutLink);
    }
}
