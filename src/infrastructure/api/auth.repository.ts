import { ApiClient } from "./api-client";
import { StorageService } from "../storage/storage.service";
import { AuthResponse } from "../storage/storage.service";

export class AuthRepository {
    static async login(email: string, password: string): Promise<AuthResponse> {
        const response = await ApiClient.post<AuthResponse>("/api/auth/login", {
            email,
            password,
        });

        if (response.token) {
            StorageService.setToken(response.token);
        }
        if (response.user) {
            StorageService.setUser(response.user);
        }

        return response;
    }
}
