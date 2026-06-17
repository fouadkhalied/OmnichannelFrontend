import { ApiClient } from "./api-client";

export class ShopifyRepository {
    static async initiateOauth(shop: string): Promise<void> {
        // According to requirements: {{host}}/api/shopify/oauth/initiate?shop=...
        // The ApiClient will add the token to the header.
        const url = `/api/shopify/oauth/initiate?shop=${encodeURIComponent(shop)}`;

        // Usually, OAuth initiation redirects the browser. 
        // If the backend returns a JSON with redirect URL, we handle it.
        // However, if the user says "send the token with shopify route", they might expect a browser redirect or a fetch call.
        // If it's a fetch call:
        const response = await ApiClient.get<{ url: string }>(url);
        if (response.url) {
            window.location.href = response.url;
        }
    }
}
