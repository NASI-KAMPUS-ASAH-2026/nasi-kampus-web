import { useMemo, useState, useEffect } from 'react';
import Icon from '../../components/Icon';
import { BlockSkeleton, ErrorState } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { getPurchases } from '../../services/api';
import { authHelper } from '../../services/authHelper';
import { formatDateShort, rupiah } from '../../utils/format';
import PurchaseFormModal from '../../components/stock/PurchaseFormModal';
import PurchaseDetailModal from '../../components/stock/PurchaseDetailModal';

export default function KitchenStock() {
  const sessionUser = authHelper.getUser();
  const kitchenUser = sessionUser
    ? { ...sessionUser, role: sessionUser.role || 'kitchen' }
    : { role: 'kitchen', name: 'Tim Dapur' };

  // Filter Pembelian
  const [txQuery, setTxQuery] = useState('');
  const [txFrom, setTxFrom] = useState('');
  const [txTo, setTxTo] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState(null);
  const [selectedPurchase, setSelectedPurchase] = useState(null);

  // Ambil riwayat pembelian (Hanya transaksi milik Tim Dapur)
  const {
    data: purchases,
    loading: purchasesLoading,
    error: purchasesError,
    reload: reloadPurchases,
  } = useAsync(
    () => getPurchases({ q: txQuery, from: txFrom, to: txTo }, kitchenUser),
    [txQuery, txFrom, txTo]
  );

  // Event listener pembaruan otomatis lintas tab
  useEffect(() => {
    const handlePurchasesUpdate = () => reloadPurchases();

    window.addEventListener('nk_purchases_updated', handlePurchasesUpdate);
    return () => {
      window.removeEventListener('nk_purchases_updated', handlePurchasesUpdate);
    };
  }, [reloadPurchases]);

  const txList = purchases || [];

  // Metrik KPI
  const metrics = useMemo(() => {
    const totalSpentKitchen = txList.reduce((s, p) => s + (Number(p.total) || 0), 0);
    const totalItems = txList.reduce((s, p) => s + ((p.items || []).length), 0);
    return { totalSpentKitchen, txCount: txList.length, totalItems };
  }, [txList]);

  const handleOpenAddPurchase = () => {
    setEditingPurchase(null);
    setIsFormOpen(true);
  };

  const handleOpenEditPurchase = (p) => {
    setEditingPurchase(p);
    setIsFormOpen(true);
  };

  return (
    <div className="owner-page kitchen-purchases-page">
      {/* Header Halaman */}
      <header className="owner-page-head">
        <div>
          <h1>Riwayat Pembelian Tim Dapur</h1>
          <p className="muted">Daftar transaksi belanja bahan baku yang dicatat oleh Tim Dapur.</p>
        </div>
        <div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenAddPurchase}
            style={{ gap: 8 }}
          >
            <Icon name="plus" size={17} /> Catat Pembelian Bahan
          </button>
        </div>
      </header>

      {/* Strip Ringkasan Kompak */}
      <section className="panel kitchen-purchase-summary" aria-label="Statistik pembelian dapur">
        <div className="kitchen-summary-item">
          <span className="kitchen-summary-label">Total Belanja Tim Dapur</span>
          <strong className="kitchen-summary-val kitchen-summary-val--accent">
            {rupiah(metrics.totalSpentKitchen)}
          </strong>
        </div>
        <div className="kitchen-summary-item">
          <span className="kitchen-summary-label">Jumlah Transaksi</span>
          <strong className="kitchen-summary-val">{metrics.txCount} transaksi</strong>
        </div>
        <div className="kitchen-summary-item">
          <span className="kitchen-summary-label">Total Item Bahan</span>
          <strong className="kitchen-summary-val">{metrics.totalItems} item</strong>
        </div>
      </section>

      {/* RIWAYAT PEMBELIAN TIM DAPUR */}
      <section className="kitchen-purchases-content" aria-label="Riwayat pembelian bahan tim dapur">
          {/* Panel Filter Pembelian */}
          <div className="panel owner-filter-panel kitchen-purchase-toolbar">
            <div className="owner-filter-row">
              <div className="search">
                <Icon name="search" size={18} />
                <input
                  type="search"
                  value={txQuery}
                  onChange={(e) => setTxQuery(e.target.value)}
                  placeholder="Cari kode transaksi, toko/pemasok, atau bahan..."
                  aria-label="Cari transaksi pembelian dapur"
                />
                {txQuery && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setTxQuery('')}
                    aria-label="Bersihkan pencarian"
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>

              <div className="date-filters">
                <label>
                  <span>Dari tanggal</span>
                  <input type="date" value={txFrom} onChange={(e) => setTxFrom(e.target.value)} />
                </label>
                <label>
                  <span>Sampai tanggal</span>
                  <input type="date" value={txTo} onChange={(e) => setTxTo(e.target.value)} />
                </label>
                {(txQuery || txFrom || txTo) && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => { setTxQuery(''); setTxFrom(''); setTxTo(''); }}
                  >
                    Atur Ulang
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tabel Transaksi Pembelian Dapur */}
          {purchasesLoading && <BlockSkeleton h={320} label="Memuat riwayat pembelian" />}
          {purchasesError && <ErrorState title="Gagal memuat pembelian" onRetry={reloadPurchases} />}

          {!purchasesLoading && !purchasesError && txList.length === 0 && (
            <div className="empty" style={{ maxWidth: 580, padding: '44px 32px' }}>
              <div className="state-art" aria-hidden="true">
                <span className="state-ring" />
                <span className="state-ring state-ring--2" />
                <span className="state-ic">
                  <Icon name="box" size={34} strokeWidth={1.8} />
                </span>
              </div>
              <h2 style={{ margin: txQuery || txFrom || txTo ? '0 0 8px' : 0 }}>
                {txQuery || txFrom || txTo ? 'Tidak ada transaksi yang cocok' : 'Belum ada pembelian oleh Tim Dapur'}
              </h2>
              {(txQuery || txFrom || txTo) && (
                <p style={{ margin: 0, lineHeight: 1.55 }}>
                  Ubah kata kunci pencarian atau sesuaikan rentang tanggal.
                </p>
              )}
            </div>
          )}

          {!purchasesLoading && !purchasesError && txList.length > 0 && (
            <div className="panel admin-table-card">
              <div className="table-wrapper">
                <table className="owner-table">
                  <thead>
                    <tr>
                      <th style={{ width: 140 }}>Kode Transaksi</th>
                      <th>Tanggal Pembelian</th>
                      <th>Toko / Pemasok</th>
                      <th style={{ textAlign: 'center' }}>Jumlah Jenis Bahan</th>
                      <th style={{ textAlign: 'right' }}>Total Belanja</th>
                      <th style={{ textAlign: 'center', width: 170 }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txList.map((p) => (
                      <tr key={p.id}>
                        <th scope="row" style={{ whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            className="link-btn"
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: '0.86rem',
                              background: 'transparent',
                              border: 0,
                              padding: 0,
                              cursor: 'pointer',
                              color: 'var(--brand-red)',
                              whiteSpace: 'nowrap',
                            }}
                            onClick={() => setSelectedPurchase(p)}
                          >
                            {p.id}
                          </button>
                        </th>
                        <td data-label="Tanggal Pembelian" style={{ whiteSpace: 'nowrap' }}>
                          <span style={{ fontSize: '0.88rem' }}>{formatDateShort(p.purchaseDate)}</span>
                        </td>
                        <td data-label="Toko / Pemasok">
                          <strong>{p.supplier}</strong>
                        </td>
                        <td data-label="Jumlah Jenis Bahan" style={{ textAlign: 'center' }}>
                          <span className="badge badge--neutral" style={{ fontSize: '0.76rem' }}>
                            {(p.items || []).length} Item
                          </span>
                        </td>
                        <td data-label="Total Belanja" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand-red)', whiteSpace: 'nowrap' }}>
                          {rupiah(p.total)}
                        </td>
                        <td data-label="Aksi" className="mobile-card-actions" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center', alignItems: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              onClick={() => setSelectedPurchase(p)}
                              title="Lihat rincian transaksi"
                              aria-label={`Rincian ${p.id}`}
                              style={{ minWidth: 68, justifyContent: 'center' }}
                            >
                              Rincian
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              onClick={() => handleOpenEditPurchase(p)}
                              title="Edit transaksi pembelian"
                              aria-label={`Edit ${p.id}`}
                              style={{ minWidth: 56, justifyContent: 'center' }}
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

      {/* Modal Form Tambah / Edit Pembelian */}
      <PurchaseFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        purchase={editingPurchase}
        currentUser={kitchenUser}
        allowReceiptUpload
        onSuccess={reloadPurchases}
      />

      {/* Modal Rincian Pembelian */}
      <PurchaseDetailModal
        isOpen={Boolean(selectedPurchase)}
        onClose={() => setSelectedPurchase(null)}
        purchase={selectedPurchase}
        currentUser={kitchenUser}
        onEdit={handleOpenEditPurchase}
      />
    </div>
  );
}
