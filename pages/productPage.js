import { BaseClass } from "./basePage.js";

export class ProductPage extends BaseClass {

    constructor(productPageValue) {
        super(productPageValue);

        this.productPageValue = productPageValue;

        // Product page title
        this.productTitle = this.productPageValue.getByText("Products");

        // Product cards and selected-product controls
        this.productCards = this.productPageValue.locator(".inventory_item");
        this.productNames = this.productPageValue.locator(
            ".inventory_item_name"
        );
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
        this.closeMenuButton = this.productPageValue.locator(
            "#react-burger-cross-btn"
        );
        this.allItemsLink = this.productPageValue.locator(
            "#inventory_sidebar_link"
        );
        this.aboutLink = this.productPageValue.locator(
            "#about_sidebar_link"
        );
        this.logoutLink = this.productPageValue.locator(
            "#logout_sidebar_link"
        );
        this.resetAppStateLink = this.productPageValue.locator(
            "#reset_sidebar_link"
        );
    }

    getProduct(productName) {
        return this.productCards.filter({
            has: this.productPageValue.getByText(productName, { exact: true })
        });
    }

    async getDisplayedProductNames() {
        return await this.productNames.allTextContents();
    }

    async getDisplayedProductPrices() {
        const productCards = await this.productCards.all();
        const pricesByName = {};

        for (const productCard of productCards) {
            const productName = (
                await productCard.locator(".inventory_item_name").textContent()
            ).trim();
            const priceText = (
                await productCard.locator(".inventory_item_price").textContent()
            ).trim();
           
            const priceMatch = priceText.match(/^\$(\d+(?:\.\d{1,2})?)$/);

            if (!priceMatch) {
                throw new Error(
                    `Invalid price text for ${productName}: ${priceText}`
                );
            }

            const price = Number(priceMatch[1]);

            if (!Number.isFinite(price)) {
                throw new Error(
                    `Unable to parse price for ${productName}: ${priceText}`
                );
            }

            pricesByName[productName] = price;
        }

        return pricesByName;
    }

    async getDisplayedProductDescriptions() {
        await this.productCards.first().waitFor({ state: "visible" });

        const productCards = await this.productCards.all();
        const descriptionsByName = {};

        for (const productCard of productCards) {
            const productName = (
                await productCard.locator(".inventory_item_name").textContent()
            ).trim();
            const description = (
                await productCard.locator(".inventory_item_desc").textContent()
            ).trim();

            descriptionsByName[productName] = description;
        }

        return descriptionsByName;
    }

    async getDisplayedProductImages() {
        const productCards = await this.productCards.all();
        const imagesByName = {};

        for (const productCard of productCards) {
            const productName = (
                await productCard.locator(".inventory_item_name").textContent()
            ).trim();
            const image = productCard.locator(".inventory_item_img img");
            const imageProperties = await image.evaluate(async (element) => {
                if (!element.complete) {
                    await new Promise((resolve, reject) => {
                        element.addEventListener("load", resolve, {
                            once: true
                        });
                        element.addEventListener(
                            "error",
                            () => reject(new Error("Product image failed to load")),
                            { once: true }
                        );
                    });
                }

                return {
                    src: element.src,
                    complete: element.complete,
                    naturalWidth: element.naturalWidth
                };
            });

            imagesByName[productName] = imageProperties;
        }

        return imagesByName;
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

    async openMenu() {
        await this.clickIt(this.menuButton);
    }

    async closeMenu() {
        await this.clickIt(this.closeMenuButton);
    }

    async resetAppState() {
        await this.clickIt(this.resetAppStateLink);
    }

    async logout() {
        await this.clickIt(this.menuButton);
        await this.clickIt(this.logoutLink);
    }
}
