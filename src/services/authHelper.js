/**
 * Helper Autentikasi Frontend & Manajemen JWT Token
 */
const TOKEN_KEY = 'nk_auth_token';
const USER_KEY = 'nk_auth_user';

export const authHelper = {
  setSession: (token, user) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {}
  },

  getToken: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  getUser: () => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  clearSession: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem('nk_admin_session');
      sessionStorage.removeItem('nk_owner_session');
      sessionStorage.removeItem('nk_kitchen_session');
    } catch {}
  },

  getAuthHeaders: () => {
    const token = authHelper.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
};
