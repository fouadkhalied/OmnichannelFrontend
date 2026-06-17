import { StorageService } from "../storage/storage.service";

export class ApiClient {
    private static async getHeaders(): Promise<HeadersInit> {
        const headers: HeadersInit = {
            "Content-Type": "application/json",
        };

        const token = StorageService.getToken();
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        return headers;
    }

    private static getBaseUrl(): string {
        return import.meta.env.VITE_API_BASE_URL || "";
    }

    static async get<T>(url: string): Promise<T> {
        const response = await fetch(`${this.getBaseUrl()}${url}`, {
            method: "GET",
            headers: await this.getHeaders(),
        });

        return this.handleResponse<T>(response);
    }

    static async post<T>(url: string, body: any): Promise<T> {
        const response = await fetch(`${this.getBaseUrl()}${url}`, {
            method: "POST",
            headers: await this.getHeaders(),
            body: JSON.stringify(body),
        });

        return this.handleResponse<T>(response);
    }

    private static async handleResponse<T>(response: Response): Promise<T> {
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
            const message = payload?.message || "An error occurred";
            throw new Error(message);
        }

        return payload as T;
    }
}
