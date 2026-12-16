import { useState, useMemo, useEffect } from 'react';
import { useLocation, useOutletContext } from 'react-router-dom';
import Icon from '../../components/Icon';
import { rupiah, formatDate, formatDateShort } from '../../utils/format';
import { PaymentBadge } from '../../components/ui/Badges';
import { ADMIN_PAYMENT_STATUSES, PAYMENT_METHODS } from '../../data/adminDummyData';
import { updateOrderStatus, uploadPaymentProofs } from '../../services/api';

export default function AdminPayments() {
  const { orders, setOrders, refreshOrders } = useOutletContext();
  const location = useLocation();

  // Filters
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [viewingProofs, setViewingProofs] = useState(null); // { title: string, proofs: string[] }

  // Form State for Payment
  const [formOrderId, setFormOrderId] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Transfer Bank');
  const [validationError, setValidationError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // File proof for QRIS / Transfer Bank (1 bukti untuk DP, 1 bukti untuk Pelunasan)
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');

  // Handle passed filter from dashboard
  useEffect(() => {
    if (location.state?.filter && ADMIN_PAYMENT_STATUSES.includes(location.state.filter)) {
      setPaymentFilter(location.state.filter);
    }
    if (location.state?.openPaymentFor) {
      const target = orders.find(o => o.id === location.state.openPaymentFor);
      if (target) {
        openRecordPaymentModal(target);
      }
    }
  }, [location.state]);

  // Keep selectedOrder in sync
  useEffect(() => {
    if (selectedOrder) {
      const refreshed = orders.find(o => o.id === selectedOrder.id);
      if (refreshed) setSelectedOrder(refreshed);
    }
  }, [orders]);

  // Orders eligible for recording payment (not rejected, not fully paid)
  const unpaidOrders = useMemo(() => {
    return orders.filter(o => o.status !== 'Ditolak' && o.status !== 'Dibatalkan' && o.status !== 'Menunggu Konfirmasi' && o.status !== 'Menunggu Konfirmasi & DP' && o.paymentStatus !== 'Lunas');
  }, [orders]);

  // Form target order details
  const formTargetOrder = useMemo(() => {
    if (!formOrderId) return null;
    return orders.find(o => o.id === formOrderId) || null;
  }, [formOrderId, orders]);

  const formRemaining = useMemo(() => {
    if (!formTargetOrder) return 0;
    return Math.max(0, formTargetOrder.total - (formTargetOrder.totalPaid || 0));
  }, [formTargetOrder]);

  // Status apakah pesanan ini sedang di tahap Pelunasan (karena sudah pernah bayar DP > 0)
  const isTargetPelunasan = useMemo(() => {
    return Boolean(formTargetOrder && (formTargetOrder.totalPaid || 0) > 0);
  }, [formTargetOrder]);

  const isTransferOrQris = paymentMethod === 'Transfer Bank' || paymentMethod === 'QRIS';

  // Filtered orders table
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (o.status === 'Ditolak') return false;
      if (search) {
        const q = search.toLowerCase();
        const matchCode = o.id.toLowerCase().includes(q);
        const matchName = o.customerName.toLowerCase().includes(q);
        if (!matchCode && !matchName) return false;
      }
      if (paymentFilter !== 'ALL' && o.paymentStatus !== paymentFilter) return false;
      if (dateFilter && o.orderDate !== dateFilter) return false;
      return true;
    });
  }, [orders, search, paymentFilter, dateFilter]);

  // Open Record / Edit Payment Modal
  const openRecordPaymentModal = (order = null) => {
    setValidationError('');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentMethod('Transfer Bank');
    setProofFile(null);
    setProofPreview('');

    const target = order || (unpaidOrders.length > 0 ? unpaidOrders[0] : null);
    if (target) {
      setFormOrderId(target.id);
      const remaining = Math.max(0, target.total - (target.totalPaid || 0));
      // Jika sudah pernah bayar DP (> 0), default langsung isi sisa tagihan untuk pelunasan
      // Jika baru pertama kali bayar (DP), default 50% DP
      if ((target.totalPaid || 0) > 0) {
        setPaymentAmount(remaining > 0 ? String(remaining) : '');
      } else {
        setPaymentAmount(String(Math.round(target.total / 2)));
      }
    } else {
      setFormOrderId('');
      setPaymentAmount('');
    }
    setShowPaymentModal(true);
  };

  // Select order in form
  const handleSelectOrder = (e) => {
    const code = e.target.value;
    setFormOrderId(code);
    setProofFile(null);
    setProofPreview('');

    const target = orders.find(o => o.id === code);
    if (target) {
      const rem = Math.max(0, target.total - (target.totalPaid || 0));
      if ((target.totalPaid || 0) > 0) {
        setPaymentAmount(rem > 0 ? String(rem) : '');
      } else {
        setPaymentAmount(String(Math.round(target.total / 2)));
      }
    }
  };

  const handleFileChange = (file) => {
    if (!file) return;
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
  };

  const handleRemoveFile = () => {
    setProofFile(null);
    setProofPreview('');
  };

  // Submit Payment Form (triggers confirm modal)
  const handleSubmitForm = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!formTargetOrder) {
      setValidationError('Pilih pesanan yang valid.');
      return;
    }

    const amount = parseInt(paymentAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      setValidationError('Jumlah pembayaran harus lebih dari 0.');
      return;
    }

    if (amount > formRemaining) {
      setValidationError(`Jumlah pembayaran tidak boleh melebihi sisa tagihan (${rupiah(formRemaining)}).`);
      return;
    }

    // Validasi upload 1 bukti transfer jika QRIS / Transfer Bank (baik saat DP maupun Pelunasan):
    if (isTransferOrQris && !proofFile) {
      setValidationError(`Pembayaran via ${paymentMethod} wajib melampirkan 1 bukti transfer ${isTargetPelunasan ? 'pelunasan' : 'DP'}.`);
      return;
    }

    setShowConfirmModal(true);
  };

  // Confirmed Save Payment
  const handleConfirmSavePayment = async () => {
    if (!formTargetOrder) return;
    setIsUploading(true);

    try {
      const amount = parseInt(paymentAmount, 10);
      const newTotalPaid = (formTargetOrder.totalPaid || 0) + amount;
      const isLunas = newTotalPaid >= formTargetOrder.total;
      const newPaymentStatus = isLunas ? 'Lunas' : 'DP';
      
      // Status alur dapur: jika DP baru masuk, status = 'DP Diterima & Masuk Antrean'
      // Jika pelunasan, biarkan status dapur berjalan atau jika sudah Menunggu Jemputan -> Selesai
      const newOrderStatus = !isTargetPelunasan 
        ? 'DP Diterima & Masuk Antrean' 
        : (formTargetOrder.status === 'Menunggu Jemputan' ? 'Selesai' : formTargetOrder.status);

      // Upload bukti transfer jika ada
      let uploadedUrls = [];
      if (proofFile) {
        try {
          uploadedUrls = await uploadPaymentProofs([proofFile]);
        } catch (uploadErr) {
          console.warn('Gagal upload file bukti via backend multer, menggunakan file preview lokal:', uploadErr);
          uploadedUrls = [URL.createObjectURL(proofFile)];
        }
      }

      const newPaymentEntry = {
        date: paymentDate,
        amount,
        method: paymentMethod,
        type: isTargetPelunasan ? 'Pelunasan' : 'DP 50%',
        recordedBy: 'Admin',
        proofs: uploadedUrls.length > 0 ? uploadedUrls : undefined,
      };

      const updatedPayments = [...(formTargetOrder.payments || []), newPaymentEntry];

      const dpNotesPayload = {
        summary: `Pembayaran ${newPaymentStatus} (${isTargetPelunasan ? 'Pelunasan' : 'DP 50%'}) sebesar ${rupiah(amount)} (${paymentMethod}) dicatat oleh Admin.${!isTargetPelunasan ? ' Pesanan diteruskan ke Tim Dapur.' : ''}`,
        payments: updatedPayments,
      };

      await updateOrderStatus(formTargetOrder.id, newOrderStatus, {
        dpAmount: newTotalPaid,
        dpNotes: JSON.stringify(dpNotesPayload),
      });

      setOrders(prev => prev.map(o => {
        if (o.id !== formTargetOrder.id) return o;
        return {
          ...o,
          status: newOrderStatus,
          dpAmount: newTotalPaid,
          totalPaid: newTotalPaid,
          paymentStatus: newPaymentStatus,
          payments: updatedPayments,
          editHistory: [
            ...(o.editHistory || []),
            {
              changedAt: new Date().toISOString(),
              description: `Pembayaran ${isTargetPelunasan ? 'Pelunasan' : 'DP'} sebesar ${rupiah(amount)} (${paymentMethod}) dicatat. Status bayar: ${newPaymentStatus}.`,
            },
          ],
        };
      }));

      if (refreshOrders) {
        try { await refreshOrders(); } catch {}
      }

      setShowConfirmModal(false);
      setShowPaymentModal(false);
    } catch (err) {
      console.error('Gagal update status pesanan ke database:', err);
      setValidationError(err.message || 'Gagal menyimpan pembayaran ke database.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="owner-page-wrap">
      <div className="owner-page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="owner-page-title">Pembayaran Pesanan</h1>
          <p className="owner-page-sub">Pantau tagihan, catat uang muka (DP), dan pelunasan pembayaran</p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => openRecordPaymentModal()}
        >
          <Icon name="plus" size={16} /> Tambah Pembayaran
        </button>
      </div>

      {/* Filter Card */}
      <div className="owner-card" style={{ marginBottom: 20, padding: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          {/* Search */}
          <div>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Cari Kode / Pelanggan</label>
            <div className="search" style={{ width: '100%' }}>
              <Icon name="search" size={16} />
              <input
                type="text"
                placeholder="Cari kode atau nama..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Status Pembayaran */}
          <div>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Status Pembayaran</label>
            <div className="filter-select-wrap">
              <select
                className="filter-select"
                value={paymentFilter}
                onChange={e => setPaymentFilter(e.target.value)}
              >
                <option value="ALL">Semua Status Bayar</option>
                {ADMIN_PAYMENT_STATUSES.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <Icon name="chevronDown" size={16} className="filter-select-icon" />
            </div>
          </div>

          {/* Tanggal Pesanan */}
          <div>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Tanggal Pesanan</label>
            <input
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}
            />
          </div>
        </div>

        {(search || paymentFilter !== 'ALL' || dateFilter) && (
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => { setSearch(''); setPaymentFilter('ALL'); setDateFilter(''); }}
            >
              <Icon name="close" size={14} /> Reset Filter
            </button>
          </div>
        )}
      </div>

      {/* Structured Clean Table */}
      <div className="owner-card admin-table-card">
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '160px' }}>Kode Pesanan</th>
                <th style={{ minWidth: '180px' }}>Nama Pelanggan</th>
                <th className="text-right" style={{ width: '140px' }}>Total Tagihan</th>
                <th className="text-right" style={{ width: '140px' }}>Total Dibayar</th>
                <th className="text-right" style={{ width: '140px' }}>Sisa Tagihan</th>
                <th className="text-center" style={{ width: '150px' }}>Status Bayar</th>
                <th className="text-center" style={{ width: '150px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px 16px' }} className="muted">
                    Tidak ada data pembayaran yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(o => {
                  const sisa = Math.max(0, o.total - (o.totalPaid || 0));
                  return (
                    <tr key={o.id}>
                      <th scope="row">
                        <span className="admin-code">{o.id}</span>
                      </th>
                      <td data-label="Nama Pelanggan">
                        <div className="admin-customer-name">{o.customerName}</div>
                        <div className="admin-customer-sub">{o.customerPhone}</div>
                      </td>
                      <td data-label="Total Tagihan" className="text-right" style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{rupiah(o.total)}</td>
                      <td data-label="Total Dibayar" className="text-right" style={{ whiteSpace: 'nowrap', color: 'var(--color-success-text)', fontWeight: 600 }}>{rupiah(o.totalPaid || 0)}</td>
                      <td data-label="Sisa Tagihan" className="text-right" style={{ whiteSpace: 'nowrap', fontWeight: 600, color: sisa > 0 ? 'var(--color-error-text)' : 'inherit' }}>
                        {rupiah(sisa)}
                      </td>
                      <td data-label="Status Bayar" className="text-center mobile-card-status"><PaymentBadge status={o.paymentStatus} /></td>
                      <td data-label="Aksi" className="text-center mobile-card-actions">
                        <div className="admin-actions-cell" style={{ justifyContent: 'center' }}>
                          {o.paymentStatus !== 'Lunas' ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => openRecordPaymentModal(o)}
                            >
                              Edit
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled
                              style={{ opacity: 0.4, cursor: 'default' }}
                            >
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => { setSelectedOrder(o); setShowHistoryModal(true); }}
                          >
                            Rincian
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL FORM PENCATATAN PEMBAYARAN ================= */}
      {showPaymentModal && (
        <div className="kitchen-modal-backdrop" onClick={() => setShowPaymentModal(false)}>
          <div className="kitchen-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <form onSubmit={handleSubmitForm}>
              <div className="kitchen-modal-head">
                <div>
                  <h3 style={{ margin: 0, fontSize: 17 }}>Edit Pembayaran</h3>
                  {isTargetPelunasan ? (
                    <span style={{ fontSize: 12, color: 'var(--color-success-text)', fontWeight: 600 }}>
                      Tahap Pelunasan (DP 50% sudah tercatat)
                    </span>
                  ) : (
                    <span className="muted" style={{ fontSize: 12 }}>
                      Tahap Pembayaran Uang Muka (DP 50%)
                    </span>
                  )}
                </div>
                <button type="button" className="owner-close-btn" onClick={() => setShowPaymentModal(false)}>
                  <Icon name="close" size={20} />
                </button>
              </div>

              <div className="kitchen-modal-body">
                {validationError && (
                  <div className="alert alert--error" style={{ display: 'block', padding: '10px 12px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                    ⚠️ {validationError}
                  </div>
                )}

                {/* Select Order */}
                <div style={{ marginBottom: 14 }}>
                  <label className="form-label" style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
                    Pilih Pesanan <span style={{ color: 'var(--color-error-text)' }}>*</span>
                  </label>
                  <select
                    className="form-control"
                    value={formOrderId}
                    onChange={handleSelectOrder}
                    required
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}
                  >
                    <option value="" disabled>-- Pilih Kode Pesanan --</option>
                    {unpaidOrders.map(o => (
                      <option key={o.id} value={o.id}>
                        {o.id} — {o.customerName} (Sisa: {rupiah(o.total - (o.totalPaid || 0))})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Order Summary Info */}
                {formTargetOrder && (
                  <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', padding: '12px 14px', borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="muted">Pelanggan:</span>
                      <strong style={{ color: 'var(--color-text-main)' }}>{formTargetOrder.customerName}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="muted">Total Tagihan:</span>
                      <strong style={{ color: 'var(--color-text-main)' }}>{rupiah(formTargetOrder.total)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="muted">Sudah Dibayar (DP):</span>
                      <span style={{ color: 'var(--color-success-text)', fontWeight: 600 }}>{rupiah(formTargetOrder.totalPaid || 0)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px dashed var(--color-border)' }}>
                      <span className="muted">Sisa Tagihan:</span>
                      <strong style={{ color: 'var(--color-error-text)', fontSize: 14 }}>{rupiah(formRemaining)}</strong>
                    </div>
                  </div>
                )}

                {/* Input Tanggal */}
                <div style={{ marginBottom: 14 }}>
                  <label className="form-label" style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
                    Tanggal Pembayaran <span style={{ color: 'var(--color-error-text)' }}>*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={paymentDate}
                    onChange={e => setPaymentDate(e.target.value)}
                    required
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}
                  />
                </div>

                {/* Input Jumlah */}
                <div style={{ marginBottom: 14 }}>
                  <label className="form-label" style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
                    Jumlah Pembayaran (Rp) <span style={{ color: 'var(--color-error-text)' }}>*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={formRemaining || undefined}
                    placeholder="Contoh: 250000"
                    className="form-control"
                    value={paymentAmount}
                    onChange={e => setPaymentAmount(e.target.value)}
                    required
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}
                  />
                  {formRemaining > 0 && formTargetOrder && (
                    <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {/* Aturan: Jika sudah DP 50%, tidak perlu tombol DP 50%, hanya pelunasan */}
                      {!isTargetPelunasan ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ border: '1px solid var(--color-border)', fontSize: 12 }}
                            onClick={() => setPaymentAmount(String(Math.round(formTargetOrder.total / 2)))}
                          >
                            50% DP ({rupiah(Math.round(formTargetOrder.total / 2))})
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ border: '1px solid var(--color-border)', fontSize: 12 }}
                            onClick={() => setPaymentAmount(String(formRemaining))}
                          >
                            Pelunasan Penuh ({rupiah(formRemaining)})
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          style={{ border: '1px solid var(--color-success-text)', fontSize: 12, color: 'var(--color-success-text)', fontWeight: 600 }}
                          onClick={() => setPaymentAmount(String(formRemaining))}
                        >
                          Pelunasan Sisa Tagihan ({rupiah(formRemaining)})
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Metode Pembayaran */}
                <div style={{ marginBottom: 14 }}>
                  <label className="form-label" style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
                    Metode Pembayaran <span style={{ color: 'var(--color-error-text)' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                    {PAYMENT_METHODS.map(m => (
                      <label key={m} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={m}
                          checked={paymentMethod === m}
                          onChange={e => {
                            setPaymentMethod(e.target.value);
                            setValidationError('');
                          }}
                        />
                        {m}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Upload Bukti Transfer (Cukup 1 bukti saat DP dan 1 bukti saat Pelunasan) */}
                {isTransferOrQris && (
                  <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 4 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-main)' }}>
                        {isTargetPelunasan ? 'Unggah Bukti Transfer Pelunasan' : 'Unggah Bukti Transfer DP 50%'} <span style={{ color: 'var(--color-error-text)' }}>*</span>
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--color-primary-text)', fontWeight: 600 }}>
                        ✓ Cukup 1 Bukti Pembayaran
                      </span>
                    </div>

                    <div>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        id="proofInput"
                        style={{ display: 'none' }}
                        onChange={e => handleFileChange(e.target.files[0])}
                      />
                      {proofPreview ? (
                        <div style={{ position: 'relative', border: '1px solid var(--color-border)', borderRadius: 6, overflow: 'hidden', height: 110, background: 'var(--color-surface)' }}>
                          <img src={proofPreview} alt="Bukti Transfer" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                          <button
                            type="button"
                            onClick={handleRemoveFile}
                            style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(239,68,68,0.9)', color: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 13 }}
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor="proofInput"
                          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 100, border: '2px dashed var(--color-border)', borderRadius: 6, cursor: 'pointer', background: 'var(--color-surface)', padding: 8, textAlign: 'center', fontSize: 12, color: 'var(--color-text-muted)' }}
                        >
                          <Icon name="plus" size={20} />
                          <span style={{ marginTop: 6, fontWeight: 500 }}>
                            Pilih File Bukti Transfer / Struk ({isTargetPelunasan ? 'Pelunasan' : 'DP 50%'})
                          </span>
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPaymentModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={!formTargetOrder || isUploading}>
                  {isUploading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DIALOG KONFIRMASI PEMBAYARAN ================= */}
      {showConfirmModal && formTargetOrder && (
        <div className="kitchen-modal-backdrop" onClick={() => !isUploading && setShowConfirmModal(false)}>
          <div className="kitchen-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="kitchen-modal-head">
              <h3 style={{ margin: 0, fontSize: 16 }}>Konfirmasi Pembayaran</h3>
              <button type="button" className="owner-close-btn" onClick={() => !isUploading && setShowConfirmModal(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="kitchen-modal-body">
              <p style={{ margin: '0 0 10px', fontSize: 14 }}>
                Pastikan data pembayaran yang akan disimpan sudah sesuai:
              </p>
              <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', padding: '12px', borderRadius: 8, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>Pesanan: <strong>{formTargetOrder.id}</strong> ({formTargetOrder.customerName})</div>
                <div>Jenis: <strong style={{ color: isTargetPelunasan ? 'var(--color-success-text)' : 'var(--color-primary-text)' }}>{isTargetPelunasan ? 'Pelunasan Sisa Tagihan' : 'Uang Muka (DP 50%)'}</strong></div>
                <div>Jumlah: <strong style={{ color: 'var(--color-success-text)', fontSize: 15 }}>{rupiah(parseInt(paymentAmount, 10))}</strong></div>
                <div>Metode: <strong>{paymentMethod}</strong></div>
                {isTransferOrQris && (
                  <div>Bukti Terlampir: <strong>1 Berkas Struk Pembayaran</strong></div>
                )}
                <div>Tanggal: <strong>{formatDate(paymentDate)}</strong></div>
              </div>
              {!isTargetPelunasan ? (
                <p className="muted" style={{ fontSize: 12, margin: '10px 0 0', padding: '8px 10px', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', borderRadius: 6 }}>
                  🔥 <strong>Penerusan ke Dapur:</strong> Setelah pembayaran DP ini disimpan, pesanan otomatis berstatus <strong>"DP Diterima &amp; Masuk Antrean"</strong> dan langsung muncul di dasbor Tim Dapur untuk mulai diproses.
                </p>
              ) : (
                <p className="muted" style={{ fontSize: 12, margin: '10px 0 0', padding: '8px 10px', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', borderRadius: 6 }}>
                  ✅ <strong>Pelunasan Penuh:</strong> Pesanan ini akan berstatus <strong>Lunas</strong> setelah pembayaran ini disimpan.
                </p>
              )}
            </div>
            <div className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={isUploading} onClick={() => setShowConfirmModal(false)}>
                Periksa Kembali
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={isUploading} onClick={handleConfirmSavePayment}>
                {isUploading ? 'Menyimpan...' : 'Ya, Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL RINCIAN RIWAYAT PEMBAYARAN ================= */}
      {showHistoryModal && selectedOrder && (
        <div className="kitchen-modal-backdrop" onClick={() => setShowHistoryModal(false)}>
          <div className="kitchen-modal" style={{ maxWidth: 660 }} onClick={e => e.stopPropagation()}>
            <div className="kitchen-modal-head">
              <div>
                <h3 style={{ margin: 0, fontSize: 17 }}>Rincian Pembayaran</h3>
                <span className="muted" style={{ fontSize: 13 }}>{selectedOrder.id} · {selectedOrder.customerName}</span>
              </div>
              <button type="button" className="owner-close-btn" onClick={() => setShowHistoryModal(false)}>
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="kitchen-modal-body">
              {/* Summary */}
              <div className="modal-three-col" style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', padding: 14, borderRadius: 8, marginBottom: 16 }}>
                <div>
                  <span className="muted" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>Total Tagihan</span>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-text-main)' }}>{rupiah(selectedOrder.total)}</div>
                </div>
                <div>
                  <span className="muted" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>Total Dibayar</span>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-success-text)' }}>{rupiah(selectedOrder.totalPaid || 0)}</div>
                </div>
                <div>
                  <span className="muted" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>Sisa Tagihan</span>
                  <div style={{ fontWeight: 700, fontSize: 15, color: selectedOrder.total - (selectedOrder.totalPaid || 0) > 0 ? 'var(--color-error-text)' : 'var(--color-text-main)' }}>
                    {rupiah(Math.max(0, selectedOrder.total - (selectedOrder.totalPaid || 0)))}
                  </div>
                </div>
              </div>

              {/* History Table with Crisp Columns */}
              <h4 style={{ fontSize: 14, marginBottom: 8 }}>Log Transaksi Pembayaran</h4>
              {selectedOrder.payments && selectedOrder.payments.length > 0 ? (
                <div className="modal-table-scroll" style={{ border: '1px solid var(--color-border)', borderRadius: 8, overflowX: 'auto' }}>
                  <table className="admin-table" style={{ fontSize: 13 }}>
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Jenis</th>
                        <th className="text-right">Jumlah</th>
                        <th>Metode</th>
                        <th>Pencatat</th>
                        <th className="text-center">Bukti Transfer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.payments.map((p, idx) => (
                        <tr key={idx}>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatDate(p.date)}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className={`badge badge--sm ${p.type === 'Pelunasan' ? 'badge--success' : 'badge--warning'}`}>
                              {p.type || (idx === 0 ? 'DP 50%' : 'Pelunasan')}
                            </span>
                          </td>
                          <td className="text-right" style={{ fontWeight: 600, color: 'var(--color-success-text)', whiteSpace: 'nowrap' }}>
                            {rupiah(p.amount)}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>{p.method}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{p.recordedBy}</td>
                          <td className="text-center" style={{ whiteSpace: 'nowrap' }}>
                            {p.proofs && p.proofs.length > 0 ? (
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 8px', border: '1px solid var(--color-border)' }}
                                onClick={() => setViewingProofs({
                                  title: `${selectedOrder.id} - ${p.type || 'Pembayaran'} (${rupiah(p.amount)})`,
                                  proofs: p.proofs,
                                })}
                              >
                                <Icon name="eye" size={13} /> Lihat Bukti
                              </button>
                            ) : (
                              <span className="muted" style={{ fontSize: 12 }}>—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="muted" style={{ fontSize: 13, textAlign: 'center', padding: '16px 0' }}>
                  Belum ada pembayaran yang dicatat untuk pesanan ini.
                </p>
              )}
            </div>

            <div className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'space-between' }}>
              {selectedOrder.paymentStatus !== 'Lunas' ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setShowHistoryModal(false);
                    openRecordPaymentModal(selectedOrder);
                  }}
                >
                  <Icon name="edit" size={15} /> Edit
                </button>
              ) : <div />}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHistoryModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL LIHAT BUKTI TRANSFER (LIGHTBOX) ================= */}
      {viewingProofs && (
        <div className="kitchen-modal-backdrop" style={{ zIndex: 1100 }} onClick={() => setViewingProofs(null)}>
          <div className="kitchen-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="kitchen-modal-head">
              <div>
                <h3 style={{ margin: 0, fontSize: 16 }}>Bukti Transfer Pembayaran</h3>
                <span className="muted" style={{ fontSize: 12 }}>{viewingProofs.title}</span>
              </div>
              <button type="button" className="owner-close-btn" onClick={() => setViewingProofs(null)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="kitchen-modal-body">
              {viewingProofs.proofs.map((proofUrl, pIdx) => (
                <div key={pIdx} style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 12, background: 'var(--color-surface-subtle)' }}>
                  <div style={{ borderRadius: 6, overflow: 'hidden', background: 'var(--color-surface)', border: '1px solid var(--color-border)', maxHeight: 420, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={proofUrl}
                      alt="Bukti Transfer"
                      style={{ maxWidth: '100%', maxHeight: 420, objectFit: 'contain' }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'block';
                      }}
                    />
                    <div style={{ display: 'none', padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--color-text-muted)' }}>
                      File dokumen / bukti terlampir (<a href={proofUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary-text)', textDecoration: 'underline' }}>Buka Berkas</a>)
                    </div>
                  </div>
                  <div style={{ marginTop: 10, textAlign: 'right' }}>
                    <a
                      href={proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-xs"
                      style={{ fontSize: 12 }}
                    >
                      Buka Ukuran Asli ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
            <div className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewingProofs(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
