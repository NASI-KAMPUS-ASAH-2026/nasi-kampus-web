// Layanan Manajemen Akun Admin & Tim Dapur (Khusus Owner)
import { authHelper } from './authHelper';

const API_BASE = '/api';

function extractErrorMessage(data, fallback) {
  return data?.message || data?.errors?.[0]?.message || fallback;
}

export async function getUsers(filter = {}) {
  const params = new URLSearchParams();
  if (filter.q) params.set('q', filter.q);
  if (filter.role && filter.role !== 'all') params.set('role', filter.role);
  if (filter.status && filter.status !== 'all') params.set('status', filter.status);

  const res = await fetch(`${API_BASE}/users?${params.toString()}`, {
    headers: { ...authHelper.getAuthHeaders() },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(extractErrorMessage(data, 'Gagal mengambil daftar akun.'));
  }

  return data.data || [];
}

export async function createUser({ name, email, password, role }) {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify({ name, email, password, role }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(extractErrorMessage(data, 'Gagal membuat akun baru.'));
  }

  return data.data;
}

export async function updateUser(id, { name, email, password, role }) {
  const payload = { name, email, role };
  if (password && String(password).trim()) {
    payload.password = password;
  }

  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(extractErrorMessage(data, 'Gagal memperbarui data akun.'));
  }

  return data.data;
}

export async function toggleUserStatus(id, isActive) {
  const res = await fetch(`${API_BASE}/users/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify({ isActive }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(extractErrorMessage(data, 'Gagal mengubah status akun.'));
  }

  return data;
}
