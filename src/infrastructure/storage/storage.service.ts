export interface User {
    id: string;
    email: string;
    organizationId: string;
    storeId: string;
}

export interface AuthResponse {
    token: string;
    user: User;
}

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";

export class StorageService {
    static setToken(token: string): void {
        localStorage.setItem(TOKEN_KEY, token);
    }

    static getToken(): string | null {
        return localStorage.getItem(TOKEN_KEY);
    }

    static setUser(user: User): void {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    static getUser(): User | null {
        const user = localStorage.getItem(USER_KEY);
        return user ? JSON.parse(user) : null;
    }

    static clear(): void {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }
}
