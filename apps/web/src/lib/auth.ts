export const AUTH_TOKEN_KEY = "sefaizo_token";
export const USER_INFO_KEY = "sefaizo_user";

export const auth = {
    getToken: () => {
        if (typeof window === "undefined") return null;
        return localStorage.getItem(AUTH_TOKEN_KEY);
    },

    setToken: (token: string) => {
        if (typeof window === "undefined") return;
        localStorage.setItem(AUTH_TOKEN_KEY, token);
    },

    setUser: (user: any) => {
        if (typeof window === "undefined") return;
        localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
    },

    getUser: () => {
        if (typeof window === "undefined") return null;
        const u = localStorage.getItem(USER_INFO_KEY);
        return u ? JSON.parse(u) : null;
    },

    logout: () => {
        if (typeof window === "undefined") return;
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(USER_INFO_KEY);
        window.location.href = "/login";
    },

    isAuthenticated: () => {
        if (typeof window === "undefined") return false;
        return !!localStorage.getItem(AUTH_TOKEN_KEY);
    }
};
