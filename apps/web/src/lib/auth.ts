import { AuthUser } from "./types";

export const AUTH_TOKEN_KEY = "sefaizo_token";
export const USER_INFO_KEY = "sefaizo_user";

export const auth = {
    getToken: (): string | null => {
        if (typeof window === "undefined") return null;
        return localStorage.getItem(AUTH_TOKEN_KEY);
    },

    setToken: (token: string): void => {
        if (typeof window === "undefined") return;
        localStorage.setItem(AUTH_TOKEN_KEY, token);
    },

    setUser: (user: AuthUser): void => {
        if (typeof window === "undefined") return;
        localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
    },

    getUser: (): AuthUser | null => {
        if (typeof window === "undefined") return null;
        const u = localStorage.getItem(USER_INFO_KEY);
        return u ? (JSON.parse(u) as AuthUser) : null;
    },

    logout: (): void => {
        if (typeof window === "undefined") return;
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(USER_INFO_KEY);
        window.location.href = "/login";
    },

    isAuthenticated: (): boolean => {
        if (typeof window === "undefined") return false;
        return !!localStorage.getItem(AUTH_TOKEN_KEY);
    },
};
