// Pengelolaan sesi portal Tim Dapur Nasi Kampus Samarinda
import { authHelper } from './authHelper';

const KEY = 'nk_kitchen_session';

export const kitchenAuth = {
  isAuthenticated: () => {
    const user = authHelper.getUser();
    const token = authHelper.getToken();
    return Boolean((token && (user?.role === 'kitchen' || user?.role === 'owner')) || sessionStorage.getItem(KEY) === '1');
  },
  login: (token, user) => {
    sessionStorage.setItem(KEY, '1');
    if (token && user) authHelper.setSession(token, user);
  },
  logout: () => {
    sessionStorage.removeItem(KEY);
    authHelper.clearSession();
  },
};
