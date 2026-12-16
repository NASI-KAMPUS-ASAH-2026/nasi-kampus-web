import { useMemo, useState, useEffect } from 'react';
import Icon from '../../components/Icon';
import { BlockSkeleton, ErrorState } from '../../components/States';
import { useToast } from '../../components/ui/Toast';
import { useAsync } from '../../hooks/useAsync';
import {
  getIngredients,
  getPurchases,
  toggleIngredientStatus,
  INGREDIENT_CATEGORIES,
} from '../../services/api';
import { formatDateShort, rupiah } from '../../utils/format';
import IngredientFormModal from '../../components/stock/IngredientFormModal';

const PAGE_SIZE = 15;

export default function OwnerIngredients() {
  const { show } = useToast();

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modal & Status Toggle State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const { data, loading, error, reload } = useAsync(
    () => getIngredients({ q, category }),
    [q, category]
  );

  const { data: purchasesData, reload: reloadPurchases } = useAsync(
    () => getPurchases({}, { role: 'owner' }),
    []
  );

  // Dengarkan event pembaruan katalog bahan atau transaksi pembelian
  useEffect(() => {
    const handleUpdate = () => {
      reload();
      reloadPurchases();
    };
    window.addEventListener('nk_stock_updated', handleUpdate);
    window.addEventListener('nk_purchases_updated', handleUpdate);
    return () => {
      window.removeEventListener('nk_stock_updated', handleUpdate);
      window.removeEventListener('nk_purchases_updated', handleUpdate);
    };
  }, [reload, reloadPurchases]);

  // Pemetaan harga beli terakhir & tanggal pembelian terakhir per bahan
  const latestPurchaseByIng = useMemo(() => {
    const map = new Map();
    const sorted = [...(purchasesData || [])].sort((a, b) =>
      String(b.purchaseDate || '').localeCompare(String(a.purchaseDate || ''))
    );
    sorted.forEach((tx) => {
      (tx.items || []).forEach((item) => {
        const key = String(item.ingredientId);
        if (!map.has(key)) {
          map.set(key, {
            unitPrice: item.unitPrice,
            purchaseDate: tx.purchaseDate,
            supplier: tx.supplier,
          });
        }
      });
    });
    return map;
  }, [purchasesData]);

  const allIngredients = data || [];
  const list = useMemo(() => {
    if (statusFilter === 'all') return allIngredients;
    return allIngredients.filter((i) =>
      statusFilter === 'active' ? i.isActive !== false : i.isActive === false
    );
  }, [allIngredients, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [list, safePage]
  );

  // Hitung metrik ringkas katalog bahan (aktif vs nonaktif)
  const metrics = useMemo(() => {
    const total = allIngredients.length;
    const active = allIngredients.filter((i) => i.isActive !== false).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [allIngredients]);

  const handleOpenAdd = () => {
    setEditingIngredient(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (ing) => {
    setEditingIngredient(ing);
    setIsFormOpen(true);
  };

  const handleToggleStatus = async (ing) => {
    const nextActive = ing.isActive === false;
    setTogglingId(ing.id);
    try {
      const res = await toggleIngredientStatus(ing.id, nextActive);
      show(
        res.message ||
          (nextActive
            ? `Bahan "${ing.name}" berhasil diaktifkan.`
            : `Bahan "${ing.name}" berhasil dinonaktifkan.`),
        { tone: 'success' }
      );
      window.dispatchEvent(new CustomEvent('nk_stock_updated'));
      reload();
    } catch (err) {
      show(err?.message || 'Gagal mengubah status bahan.', { tone: 'error' });
    } finally {
      setTogglingId(null);
    }
  };

  const resetFilters = () => {
    setQ('');
    setCategory('all');
    setStatusFilter('all');
    setPage(1);
  };

  const hasFilter = q.trim() || category !== 'all' || statusFilter !== 'all';

  return (
    <div className="owner-page">
      {/* Header Halaman */}
      <header className="owner-page-head">
        <div>
          <h1>Master Bahan Baku</h1>
          <p className="muted">
            Kelola katalog nama bahan baku, kategori, satuan standar, serta status aktif sebagai acuan pencatatan pembelian.
          </p>
        </div>
        <div>
          <button type="button" className="btn btn-primary" onClick={handleOpenAdd} style={{ gap: 8 }}>
            <Icon name="plus" size={17} /> Tambah Bahan Baru
          </button>
        </div>
      </header>

      {/* Tiga Kartu Metrik Ringkas */}
      <section className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
        <article className="kpi-card">
          <div className="kpi-top">
            <span>Total Jenis Bahan</span>
            <span className="kpi-ic kpi-ic--red"><Icon name="box" size={18} /></span>
          </div>
          <strong className="kpi-val">{metrics.total}</strong>
          <span className="kpi-sub">Terdaftar di katalog bahan</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span>Bahan Aktif</span>
            <span className="kpi-ic kpi-ic--ok"><Icon name="check" size={18} /></span>
          </div>
          <strong className="kpi-val">{metrics.active}</strong>
          <span className="kpi-sub">Tersedia di pilihan pembelian</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span>Bahan Nonaktif</span>
            <span className="kpi-ic kpi-ic--orange"><Icon name="eyeOff" size={18} /></span>
          </div>
          <strong className="kpi-val">{metrics.inactive}</strong>
          <span className="kpi-sub">Disembunyikan tanpa hapus riwayat</span>
        </article>
      </section>

      {/* Filter & Pencarian */}
      <section className="panel owner-filter-panel" aria-label="Filter master bahan">
        <div className="owner-filter-row">
          <div className="search" style={{ flex: '1 1 240px' }}>
            <Icon name="search" size={18} />
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Cari nama bahan..."
              aria-label="Cari nama bahan"
            />
            {q && (
              <button
                type="button"
                className="search-clear"
                onClick={() => { setQ(''); setPage(1); }}
                aria-label="Bersihkan pencarian"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>

          {/* Dropdown Kategori Bahan */}
          <div className="filter-select-wrap" style={{ minWidth: 200 }}>
            <select
              className="filter-select"
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              aria-label="Pilih kategori bahan"
            >
              <option value="all">Semua Kategori</option>
              {INGREDIENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <span className="filter-select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={16} />
            </span>
          </div>

          {/* Dropdown Status Aktif / Nonaktif */}
          <div className="filter-select-wrap" style={{ minWidth: 170 }}>
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              aria-label="Pilih status aktif bahan"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
            <span className="filter-select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={16} />
            </span>
          </div>

          {hasFilter && (
            <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
              Atur Ulang Filter
            </button>
          )}
        </div>
      </section>

      {/* Konten Tabel */}
      {loading && <BlockSkeleton h={380} label="Memuat master bahan" />}
      {error && <ErrorState title="Gagal memuat master bahan" onRetry={reload} />}

      {!loading && !error && list.length === 0 && (
        <div className="empty" style={{ maxWidth: 580, padding: '44px 32px' }}>
          <div className="state-art" aria-hidden="true">
            <span className="state-ring" />
            <span className="state-ring state-ring--2" />
            <span className="state-ic">
              <Icon name="box" size={34} strokeWidth={1.8} />
            </span>
          </div>
          <h2 style={{ margin: hasFilter ? '0 0 8px' : 0 }}>
            {hasFilter ? 'Tidak ada bahan yang cocok' : 'Belum ada bahan di master bahan'}
          </h2>
          {hasFilter && (
            <>
              <p style={{ margin: '0 0 20px', lineHeight: 1.55 }}>
                Coba sesuaikan kata kunci pencarian atau bersihkan filter kategori.
              </p>
              <div className="empty-actions">
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Bersihkan Filter
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {!loading && !error && list.length > 0 && (
        <div className="panel admin-table-card">
          <div className="table-wrapper">
            <table className="owner-table">
              <thead>
                <tr>
                  <th style={{ width: 100 }}>Kode</th>
                  <th>Nama Bahan</th>
                  <th>Kategori</th>
                  <th style={{ textAlign: 'center', width: 90 }}>Satuan</th>
                  <th style={{ textAlign: 'right', width: 165 }}>Harga Beli Terakhir</th>
                  <th style={{ textAlign: 'center', width: 135 }}>Terakhir Dibeli</th>
                  <th style={{ textAlign: 'center', width: 115 }}>Status</th>
                  <th style={{ textAlign: 'center', width: 185 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((ing) => {
                  const lastTx = latestPurchaseByIng.get(String(ing.id));
                  const isActive = ing.isActive !== false;
                  const isToggling = togglingId === ing.id;
                  return (
                    <tr key={ing.id} style={!isActive ? { opacity: 0.68 } : undefined}>
                      <th scope="row">
                        <span style={{ fontSize: '0.86rem', fontFamily: 'monospace', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                          {ing.code || ing.id}
                        </span>
                      </th>
                      <td data-label="Nama Bahan">
                        <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-text-main)' }}>
                          {ing.name}
                        </span>
                      </td>
                      <td data-label="Kategori">
                        <span className="badge badge--neutral" style={{ fontSize: '0.82rem', padding: '3px 10px', fontWeight: 500 }}>
                          {ing.category}
                        </span>
                      </td>
                      <td data-label="Satuan" style={{ textAlign: 'center' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>
                          {ing.unit}
                        </span>
                      </td>
                      <td data-label="Harga Beli Terakhir" style={{ textAlign: 'right' }}>
                        {lastTx ? (
                          <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-text-main)' }}>
                            {rupiah(lastTx.unitPrice)} <span className="muted" style={{ fontWeight: 400 }}>/ {ing.unit}</span>
                          </span>
                        ) : (
                          <span className="muted" style={{ fontSize: '0.84rem' }}>Belum ada transaksi</span>
                        )}
                      </td>
                      <td data-label="Terakhir Dibeli" style={{ textAlign: 'center' }}>
                        <span style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                          {lastTx?.purchaseDate ? formatDateShort(lastTx.purchaseDate) : '—'}
                        </span>
                      </td>
                      <td data-label="Status" className="mobile-card-status" style={{ textAlign: 'center' }}>
                        {isActive ? (
                          <span className="badge badge--success" style={{ fontSize: '0.8rem', padding: '3px 10px', gap: 4, display: 'inline-flex', alignItems: 'center' }}>
                            <Icon name="check" size={12} /> Aktif
                          </span>
                        ) : (
                          <span className="badge badge--neutral" style={{ fontSize: '0.8rem', padding: '3px 10px', gap: 4, display: 'inline-flex', alignItems: 'center' }}>
                            <Icon name="eyeOff" size={12} /> Nonaktif
                          </span>
                        )}
                      </td>
                      <td data-label="Aksi" className="mobile-card-actions" style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => handleOpenEdit(ing)}
                            title="Edit informasi bahan"
                            aria-label={`Edit ${ing.name}`}
                            style={{ gap: 4, fontSize: '0.82rem' }}
                          >
                            <Icon name="edit" size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            style={{
                              gap: 4,
                              fontSize: '0.82rem',
                              color: isActive ? 'var(--color-warning)' : 'var(--color-success)',
                              borderColor: isActive ? 'rgba(217, 119, 6, 0.35)' : 'rgba(22, 163, 74, 0.38)',
                            }}
                            disabled={isToggling}
                            onClick={() => handleToggleStatus(ing)}
                            title={isActive ? 'Nonaktifkan bahan dari pilihan pembelian' : 'Aktifkan kembali bahan ini'}
                            aria-label={isActive ? `Nonaktifkan ${ing.name}` : `Aktifkan ${ing.name}`}
                          >
                            <Icon name={isToggling ? 'loader' : isActive ? 'eyeOff' : 'check'} size={13} />
                            {isToggling ? 'Menyimpan...' : isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <footer
              className="pagination-bar"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                padding: '12px 18px',
                borderTop: '1px solid var(--color-border)',
                fontSize: '0.86rem',
              }}
            >
              <span className="muted">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, list.length)} dari {list.length} bahan
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <Icon name="chevronLeft" size={15} /> Sebelumnya
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Berikutnya <Icon name="chevronRight" size={15} />
                </button>
              </div>
            </footer>
          )}
        </div>
      )}

      {/* Modal Form Tambah / Edit Bahan */}
      <IngredientFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        ingredient={editingIngredient}
        onSuccess={reload}
      />
    </div>
  );
}
