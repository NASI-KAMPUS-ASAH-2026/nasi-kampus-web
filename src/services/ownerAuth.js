// Pengelolaan sesi portal pemilik Nasi Kampus Samarinda
import { authHelper } from './authHelper';

const KEY = 'nk_owner_session';

export const ownerAuth = {
  isAuthenticated: () => {
    const user = authHelper.getUser();
    const token = authHelper.getToken();
    return Boolean((token && user?.role === 'owner') || sessionStorage.getItem(KEY) === '1');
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
