import { setAuthTokenGetter } from "@workspace/api-client-react";

const TOKEN_KEY = "apex_accessToken";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const setupAuth = () => {
  setAuthTokenGetter(getToken);
};
