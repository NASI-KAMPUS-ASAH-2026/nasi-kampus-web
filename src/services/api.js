// Lapisan Layanan API Terintegrasi Backend (Nasi Kampus Samarinda)
import { CONFIG } from '../config';
import { authHelper } from './authHelper';
import { products as localProducts, findProduct as findLocalProduct } from '../data/products';
import { statusMeta } from '../data/orderStatus';

const API_BASE = '/api';

function parsePackageItems(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch {
      return raw.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

/**
 * Helper untuk normalisasi objek order dari format backend ke format yang dibutuhkan UI frontend
 */
export function normalizeOrder(o) {
  if (!o) return null;

  const lines = (o.items || o.lines || []).map((item) => {
    const qty = Number(item.qty) || 1;
    const unitPrice = Number(item.unitPrice) || 0;
    const name = item.productName || item.menuName || item.name || 'Produk';
    const relProduct = item.product || null;
    const fallbackProduct =
      (relProduct?.slug ? findLocalProduct(relProduct.slug) : null) ||
      localProducts.find((p) => p.name.toLowerCase() === name.toLowerCase()) ||
      null;
    const packageItems = parsePackageItems(
      item.packageItems || relProduct?.items || fallbackProduct?.items
    );
    const packaging =
      item.packaging || relProduct?.packaging || fallbackProduct?.packaging || '';
    const packageDescription =
      item.packageDescription || relProduct?.description || fallbackProduct?.description || '';

    return {
      productId: item.productId || item.id,
      productSlug: relProduct?.slug || fallbackProduct?.id || null,
      name,
      menuName: name,
      category: item.category || fallbackProduct?.category || 'nasi-box',
      unitPrice,
      qty,
      subtotal: Number(item.subtotal) || (qty * unitPrice),
      packaging,
      packageItems,
      packageDescription,
    };
  });

  const history = (o.history || []).map((h) => ({
    status: h.status,
    at: h.createdAt || h.at,
    note: h.note || '',
  }));

  const orderDateStr = o.orderDate
    ? (typeof o.orderDate === 'string' ? o.orderDate.slice(0, 10) : new Date(o.orderDate).toISOString().slice(0, 10))
    : new Date().toISOString().slice(0, 10);

  const createdDateStr = o.createdAt
    ? (typeof o.createdAt === 'string' ? o.createdAt.slice(0, 10) : new Date(o.createdAt).toISOString().slice(0, 10))
    : orderDateStr;

  const customerName = o.customerName || o.customer?.name || 'Pelanggan Nasi Kampus';
  const customerPhone = o.customerPhone || o.customer?.phone || '';
  const total = Number(o.total) || lines.reduce((s, l) => s + l.subtotal, 0);
  const dpAmount = o.dpAmount != null ? Number(o.dpAmount) : 0;

  let parsedPayments = null;
  if (o.dpNotes && typeof o.dpNotes === 'string' && o.dpNotes.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(o.dpNotes);
      if (parsed && Array.isArray(parsed.payments)) {
        parsedPayments = parsed.payments;
      }
    } catch {}
  }

  const payments = parsedPayments || o.payments || (dpAmount > 0 ? [{
    date: createdDateStr,
    amount: dpAmount,
    method: 'Transfer Bank',
    recordedBy: 'Admin',
    notes: o.dpNotes || 'DP'
  }] : []);

  const totalPaid = o.totalPaid != null
    ? Number(o.totalPaid)
    : (parsedPayments
        ? parsedPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0)
        : dpAmount);

  const paymentStatus = o.paymentStatus || (totalPaid >= total && total > 0 ? 'Lunas' : (totalPaid > 0 ? 'DP' : 'Belum Dibayar'));

  return {
    ...o,
    id: o.orderCode || o.id,
    orderCode: o.orderCode || o.id,
    customerName,
    customerPhone,
    createdDate: createdDateStr,
    orderDate: orderDateStr,
    pickupDate: o.pickupDate || orderDateStr,
    pickupTime: o.pickupTime || '10:00',
    total,
    totalPaid,
    paymentStatus,
    payments,
    editHistory: o.editHistory || [],
    customer: {
      name: customerName,
      phone: customerPhone,
    },
    customerAlias: customerName,
    lines,
    items: lines,
    history,
  };
}

/* ------------------------------ Pelanggan (Menu & Checkout) ------------------------------ */

export async function getProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        // Map data gambar dari lokal/backend
        return data.data.map((p) => {
          const local = findLocalProduct(p.slug) || {};
          return {
            ...p,
            id: p.slug, // Kompatibilitas dengan route ID /menu/:id di frontend
            available: p.available ?? true,
            image: p.image || local.image || null,
          };
        });
      }
    }
  } catch (err) {
    console.warn('Backend API getProducts tidak terjangkau, menggunakan data fallback lokal:', err.message);
  }
  return localProducts.filter((p) => p.available);
}

export async function getProduct(id) {
  try {
    const res = await fetch(`${API_BASE}/products/${id}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        const p = data.data;
        const local = findLocalProduct(p.slug) || {};
        return {
          ...p,
          id: p.slug,
          image: p.image || local.image || null,
        };
      }
    }
  } catch (err) {
    console.warn('Backend API getProduct tidak terjangkau, fallback lokal:', err.message);
  }
  return findLocalProduct(id);
}

/**
 * Kirim pesanan baru dari checkout pelanggan ke Backend MySQL
 */
export async function submitOrder({ customer, items, orderDate, notes }) {
  try {
    const payload = {
      customerName: customer?.name || '',
      customerPhone: customer?.phone || '',
      orderDate,
      notes: (notes || '').slice(0, CONFIG.order.notesMaxLength),
      items: items.map((i) => ({
        id: i.id,
        productId: i.id,
        qty: i.qty,
      })),
    };

    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Gagal mengirim pesanan ke server.');
    }

    const normalized = normalizeOrder(data.data);

    try {
      localStorage.setItem('nk_last_order_id', normalized.id);
    } catch {}

    return normalized;
  } catch (error) {
    console.error('Error submitOrder:', error);
    throw error;
  }
}

/** Ambil pesanan berdasarkan ID/Kode untuk halaman OrderSuccess & Detail */
export async function getOrder(id) {
  try {
    const res = await fetch(`${API_BASE}/orders/${id}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return normalizeOrder(data.data);
      }
    }
  } catch (err) {
    console.error('Error getOrder:', err);
  }
  return null;
}

/**
 * Lacak pesanan berdasarkan Kode Pesanan atau Nomor WhatsApp
 */
export async function trackOrder(query) {
  const term = (query || '').trim();
  if (!term) return [];

  try {
    const res = await fetch(`${API_BASE}/orders/track?q=${encodeURIComponent(term)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map(normalizeOrder);
      }
    }
  } catch (err) {
    console.error('Error trackOrder:', err);
  }
  return [];
}

/** Dapatkan ID pesanan terakhir yang dibuat di browser ini */
export function getLastOrderId() {
  try {
    return localStorage.getItem('nk_last_order_id') || null;
  } catch {
    return null;
  }
}

/* ------------------------------ Pemilik (Monitoring & Update Status) ------------------------------ */

export const PERIODS = [
  { id: '7', label: '7 Hari Terakhir', shortLabel: '7 Hari', days: 7 },
  { id: '30', label: '1 Bulan Terakhir', shortLabel: '1 Bulan', days: 30 },
  { id: '90', label: '3 Bulan Terakhir', shortLabel: '3 Bulan', days: 90 },
];

export function periodLabel(days) {
  return PERIODS.find((p) => p.days === Number(days))?.label || `${days} Hari Terakhir`;
}

export function periodShortLabel(days) {
  return PERIODS.find((p) => p.days === Number(days))?.shortLabel || `${days} Hari`;
}

/** Filter pesanan dasbor pemilik: { q, status, from, to } */
export async function getOwnerOrders(filter = {}) {
  try {
    const params = new URLSearchParams();
    if (filter.q) params.set('q', filter.q);
    if (filter.status && filter.status !== 'all') params.set('status', filter.status);
    if (filter.from) params.set('from', filter.from);
    if (filter.to) params.set('to', filter.to);
    params.set('limit', '100');

    const res = await fetch(`${API_BASE}/orders?${params.toString()}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map(normalizeOrder);
      }
    }
  } catch (err) {
    console.error('Error getOwnerOrders:', err);
  }
  return [];
}

export async function getOwnerOrder(id) {
  return getOrder(id);
}

/**
 * Perbarui status pesanan oleh admin / pemilik (Live Monitoring)
 */
export async function updateOrderStatus(id, newStatus, { dpAmount, dpNotes, note } = {}) {
  try {
    const res = await fetch(`${API_BASE}/orders/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...authHelper.getAuthHeaders(),
      },
      body: JSON.stringify({
        status: newStatus,
        dpAmount: dpAmount != null ? dpAmount : undefined,
        dpNotes,
        note,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Gagal memperbarui status pesanan.');
    }

    return normalizeOrder(data.data);
  } catch (err) {
    console.error('Error updateOrderStatus:', err);
    throw err;
  }
}

/**
 * Nonaktifkan / soft-delete pesanan oleh Admin (tetap tersimpan di database)
 */
export async function deactivateOrder(id) {
  try {
    const res = await fetch(`${API_BASE}/orders/${id}`, {
      method: 'DELETE',
      headers: {
        ...authHelper.getAuthHeaders(),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Gagal menonaktifkan pesanan.');
    }

    return data;
  } catch (err) {
    console.error('Error deactivateOrder:', err);
    throw err;
  }
}

/**
 * Unggah file bukti pembayaran (Admin only)
 */
export async function uploadPaymentProofs(files) {
  const token = authHelper.getToken();
  const formData = new FormData();
  files.forEach(file => {
    formData.append('files', file);
  });

  const res = await fetch(`${API_BASE}/orders/upload-proof`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Gagal mengunggah bukti pembayaran.');
  }

  return data.urls;
}

/**
 * Ringkasan Dasbor Pemilik
 */
export async function getOwnerSummary(days = 7) {
  try {
    const res = await fetch(`${API_BASE}/orders/summary?days=${days}`, {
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
          latest: (d.latest || []).map(normalizeOrder),
        };
      }
    }
  } catch (err) {
    console.error('Error getOwnerSummary:', err);
  }

  return {
    days,
    totalOrders: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
    estimatedValue: 0,
    averageValue: 0,
    totalPortions: 0,
    byStatus: {},
    daily: [],
    byCategory: { 'nasi-box': { qty: 0, value: 0 }, 'snack-box': { qty: 0, value: 0 } },
    topProducts: [],
    latest: [],
  };
}

/* ------------------------------ Tim Dapur (Produksi & Masak) ------------------------------ */

export const KITCHEN_ACTIVE_STATUSES = [
  'DP Diterima & Masuk Antrean',
  'Sedang Dipersiapkan',
  'Menunggu Jemputan',
];

/**
 * Filter pesanan untuk Dasbor Tim Dapur
 */
export async function getKitchenOrders(filter = {}) {
  try {
    const params = new URLSearchParams();
    if (filter.q) params.set('q', filter.q);
    if (filter.status) params.set('status', filter.status);
    if (filter.date) params.set('date', filter.date);
    params.set('limit', '100');

    const res = await fetch(`${API_BASE}/orders?${params.toString()}`, {
      headers: { ...authHelper.getAuthHeaders() },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map(normalizeOrder);
      }
    }
  } catch (err) {
    console.error('Error getKitchenOrders:', err);
  }
  return [];
}

/**
 * Ringkasan Metrik untuk Dasbor Tim Dapur
 */
export async function getKitchenSummary() {
  try {
    const res = await fetch(`${API_BASE}/reports/kitchen`, {
      headers: { ...authHelper.getAuthHeaders() },
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.error('Error getKitchenSummary:', err);
  }

  return {
    totalIncoming: 0,
    cooking: 0,
    waitingPickup: 0,
    waitingQueue: 0,
    totalPortions: 0,
  };
}

/**
 * Pembaruan status pesanan khusus Tim Dapur
 */
export async function updateKitchenStatus(id, newStatus) {
  const ALLOWED = ['Sedang Dipersiapkan', 'Menunggu Jemputan'];
  if (!ALLOWED.includes(newStatus)) {
    throw new Error(`Tim Dapur tidak memiliki kewenangan untuk mengubah status ke "${newStatus}".`);
  }

  const defaultNote = newStatus === 'Sedang Dipersiapkan'
    ? 'Pesanan mulai diproses dan dimasak oleh Tim Dapur.'
    : 'Pesanan selesai disiapkan dan siap dijemput di outlet Nasi Kampus.';

  return updateOrderStatus(id, newStatus, { dpNotes: defaultNote });
}

/**
 * Laporan AI Sales Reporting (Bulanan / Tahunan) melalui Express -> FastAPI
 */
export async function getAiSalesReport({ period_type = 'monthly', year, month } = {}) {
  const params = new URLSearchParams();
  params.set('period_type', period_type);
  if (year) params.set('year', String(year));
  if (period_type === 'monthly' && month) params.set('month', String(month));

  const res = await fetch(`${API_BASE}/reports/ai-sales?${params.toString()}`, {
    headers: { ...authHelper.getAuthHeaders() },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal memuat laporan AI Sales Reporting.');
  }

  return json.data;
}

/* ------------------------------ Bahan & Pengelolaan Stok ------------------------------ */
export * from './stockApi';

/* ------------------------------ Manajemen Akun (Owner) ------------------------------ */
export * from './userApi';
