const LOCALE = 'id-ID';

export const rupiah = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString(LOCALE);

export const rupiahShort = (n) => {
  const v = Number(n) || 0;
  if (v >= 1_000_000) return 'Rp ' + (v / 1_000_000).toLocaleString(LOCALE, { maximumFractionDigits: 1 }) + ' jt';
  if (v >= 1_000) return 'Rp ' + Math.round(v / 1_000).toLocaleString(LOCALE) + ' rb';
  return rupiah(v);
};

const pad = (n) => String(n).padStart(2, '0');

/** Tanggal lokal (bukan UTC) dalam format YYYY-MM-DD. */
export const toISODate = (d) => {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) {
    d = new Date();
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const todayISO = (addDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  return toISODate(d);
};

export const shiftISO = (iso, days) => {
  if (!iso) return todayISO(days);
  try {
    const d = new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d.getTime())) return todayISO(days);
    d.setDate(d.getDate() + days);
    return toISODate(d);
  } catch {
    return todayISO(days);
  }
};

export const formatDate = (iso) => {
  if (!iso) return '-';
  try {
    const str = String(iso);
    const d = new Date(str.length <= 10 ? str + 'T00:00:00' : str);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString(LOCALE, {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  } catch {
    return '-';
  }
};

export const formatDateShort = (iso) => {
  if (!iso) return '-';
  try {
    const str = String(iso);
    const d = new Date(str.length <= 10 ? str + 'T00:00:00' : str);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString(LOCALE, {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch {
    return '-';
  }
};

export const formatDayMonth = (iso) => {
  if (!iso) return '-';
  try {
    const str = String(iso);
    const d = new Date(str.length <= 10 ? str + 'T00:00:00' : str);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
  } catch {
    return '-';
  }
};

export const formatDateTime = (iso) => {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString(LOCALE, {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return '-';
  }
};

export const number = (n) => (Number(n) || 0).toLocaleString(LOCALE);

export const normalizePhone = (raw) => {
  const p = String(raw || '').replace(/[\s.-]/g, '');
  if (!p) return '';
  if (p.startsWith('+62')) return p;
  if (p.startsWith('62')) return '+' + p;
  return '+62' + p.slice(1);
};
