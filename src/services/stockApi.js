// Layanan Pengelolaan Master Bahan & Transaksi Pembelian Bahan Terintegrasi Backend
import { authHelper } from './authHelper';
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_UNITS,
} from '../data/ingredientsData.js';

export { INGREDIENT_CATEGORIES, INGREDIENT_UNITS };

const API_BASE = '/api';

function normalizePurchase(p) {
  if (!p) return null;
  const pDateStr = p.purchaseDate
    ? (typeof p.purchaseDate === 'string' ? p.purchaseDate.slice(0, 10) : new Date(p.purchaseDate).toISOString().slice(0, 10))
    : '';

  return {
    ...p,
    id: p.purchaseCode || p.id,
    purchaseCode: p.purchaseCode || p.id,
    purchaseDate: pDateStr,
    receiptImage: p.receiptImage || null,
    items: (p.items || []).map((it) => ({
      ingredientId: it.ingredientId,
      ingredientName: it.ingredientName || it.ingredient?.name || '',
      category: it.ingredient?.category || it.category || '',
      unit: it.ingredient?.unit || it.unit || '',
      qty: it.qty,
      unitPrice: it.unitPrice,
      subtotal: it.subtotal,
    })),
  };
}

/* ----------------- Master Bahan (Owner CRUD, Kitchen Read-Only) ----------------- */

export async function getIngredients(filter = {}) {
  try {
    const params = new URLSearchParams();
    if (filter.q) params.set('q', filter.q);
    if (filter.category && filter.category !== 'all') params.set('category', filter.category);
    if (filter.status && filter.status !== 'all') params.set('status', filter.status);

    const res = await fetch(`${API_BASE}/ingredients?${params.toString()}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (err) {
    console.error('Error getIngredients:', err);
  }
  return [];
}

export async function getIngredient(id) {
  try {
    const res = await fetch(`${API_BASE}/ingredients/${id}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) return data.data;
    }
  } catch (err) {
    console.error('Error getIngredient:', err);
  }
  return null;
}

export async function createIngredient({ name, category, unit, initialStock = 0, minStock = 0 }) {
  const res = await fetch(`${API_BASE}/ingredients`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify({ name, category, unit, initialStock, minStock }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal menambahkan bahan baku.');
  }

  return data.data;
}

export async function updateIngredient(id, { name, category, unit, minStock }) {
  const res = await fetch(`${API_BASE}/ingredients/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify({ name, category, unit, minStock }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal memperbarui bahan baku.');
  }

  return data.data;
}

export async function toggleIngredientStatus(id, isActive) {
  const res = await fetch(`${API_BASE}/ingredients/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify({ isActive }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal mengubah status bahan baku.');
  }

  return data;
}

/* ----------------- Transaksi Pembelian Bahan (Owner & Tim Dapur) ----------------- */

export async function getPurchases(filter = {}) {
  try {
    const params = new URLSearchParams();
    if (filter.q) params.set('q', filter.q);
    if (filter.from) params.set('from', filter.from);
    if (filter.to) params.set('to', filter.to);

    const res = await fetch(`${API_BASE}/purchases?${params.toString()}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map(normalizePurchase);
      }
    }
  } catch (err) {
    console.error('Error getPurchases:', err);
  }
  return [];
}

export async function getPurchase(id) {
  try {
    const res = await fetch(`${API_BASE}/purchases/${id}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) return normalizePurchase(data.data);
    }
  } catch (err) {
    console.error('Error getPurchase:', err);
  }
  return null;
}

export async function uploadPurchaseReceipt(file) {
  const formData = new FormData();
  formData.append('receipt', file);

  const res = await fetch(`${API_BASE}/purchases/upload-receipt`, {
    method: 'POST',
    headers: {
      ...authHelper.getAuthHeaders(),
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal mengunggah foto struk pembelanjaan.');
  }

  return data.url;
}

export async function createPurchase({ purchaseDate, supplier, items, notes = '', receiptImage = null }) {
  const res = await fetch(`${API_BASE}/purchases`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify({ purchaseDate, supplier, items, notes, receiptImage }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal mencatat transaksi pembelian.');
  }

  return normalizePurchase(data.data);
}

export async function updatePurchase(id, { purchaseDate, supplier, items, notes, receiptImage }) {
  const bodyPayload = { purchaseDate, supplier, items, notes };
  if (receiptImage !== undefined) {
    bodyPayload.receiptImage = receiptImage;
  }

  const res = await fetch(`${API_BASE}/purchases/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHelper.getAuthHeaders(),
    },
    body: JSON.stringify(bodyPayload),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal memperbarui transaksi pembelian.');
  }

  return normalizePurchase(data.data);
}

/* ----------------- Ringkasan & Laporan Pembelian & Stok ----------------- */

export async function getStockSummary() {
  try {
    const res = await fetch(`${API_BASE}/ingredients/summary`, {
      headers: { ...authHelper.getAuthHeaders() },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) return json.data;
    }
  } catch (err) {
    console.error('Error getStockSummary:', err);
  }

  return {
    totalIngredients: 0,
    lowStockCount: 0,
    lowStockList: [],
    byCategory: {},
  };
}

export async function getPurchaseSummary(days = 30) {
  try {
    const res = await fetch(`${API_BASE}/purchases/summary?days=${days}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        const from = d.from || d.daily?.[0]?.date || '';
        const to = d.to || d.daily?.[d.daily.length - 1]?.date || '';
        return {
          ...d,
          from,
          to,
          recentPurchases: (d.recentPurchases || []).map(normalizePurchase),
        };
      }
    }
  } catch (err) {
    console.error('Error getPurchaseSummary:', err);
  }

  return {
    days,
    totalSpent: 0,
    txCount: 0,
    byCategory: {},
    daily: [],
    topIngredients: [],
    recentPurchases: [],
  };
}
