import { useEffect, useMemo, useState, useRef } from 'react';
import Icon from '../Icon';
import { useToast } from '../ui/Toast';
import {
  createPurchase,
  getIngredients,
  updatePurchase,
  uploadPurchaseReceipt,
} from '../../services/api';
import { rupiah, todayISO } from '../../utils/format';

const EMPTY_ROW = { ingredientId: '', name: '', unit: '', qty: '', unitPrice: '' };

export default function PurchaseFormModal({
  isOpen,
  onClose,
  purchase,
  currentUser = { role: 'kitchen', name: 'Tim Dapur', userId: 2 },
  allowReceiptUpload = false,
  onSuccess,
}) {
  const { show } = useToast();
  const isEdit = Boolean(purchase);

  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [supplier, setSupplier] = useState('');
  const [items, setItems] = useState([{ ...EMPTY_ROW }]);
  const [ingredients, setIngredients] = useState([]);
  const [loadingIngredients, setLoadingIngredients] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [receiptRemoved, setReceiptRemoved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const blobUrlRef = useRef('');
  const receiptInputRef = useRef(null);

  const clearBlobUrl = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = '';
    }
  };

  useEffect(() => {
    return () => clearBlobUrl();
  }, []);

  // Muat master bahan baku aktif dari database saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingIngredients(true);
    getIngredients()
      .then((list) => {
        if (active) setIngredients(Array.isArray(list) ? list : []);
      })
      .finally(() => {
        if (active) setLoadingIngredients(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Inisialisasi data form saat modal dibuka
  useEffect(() => {
    clearBlobUrl();
    setReceiptFile(null);
    setReceiptRemoved(false);

    if (purchase) {
      setPurchaseDate(purchase.purchaseDate || todayISO());
      setSupplier(purchase.supplier || '');
      setReceiptPreview(purchase.receiptImage || '');
      if (Array.isArray(purchase.items) && purchase.items.length > 0) {
        setItems(
          purchase.items.map((i) => ({
            ingredientId: i.ingredientId ? String(i.ingredientId) : '',
            name: i.ingredientName || i.name || '',
            unit: i.unit || '',
            qty: String(i.qty),
            unitPrice: String(i.unitPrice),
          }))
        );
      } else {
        setItems([{ ...EMPTY_ROW }]);
      }
    } else {
      setPurchaseDate(todayISO());
      setSupplier('');
      setReceiptPreview('');
      setItems([{ ...EMPTY_ROW }]);
    }
    setError('');
    setShowConfirm(false);
  }, [purchase, isOpen]);

  // Sinkronkan ingredientId & unit untuk riwayat pembelian lama saat daftar bahan dimuat
  useEffect(() => {
    if (!isOpen || !ingredients.length) return;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((row) => {
        if (row.ingredientId) {
          const foundById = ingredients.find((ing) => String(ing.id) === String(row.ingredientId));
          if (foundById && (!row.unit || row.name !== foundById.name)) {
            changed = true;
            return { ...row, name: foundById.name, unit: foundById.unit || '' };
          }
          return row;
        }
        if (row.name) {
          const match = ingredients.find(
            (ing) => ing.name.trim().toLowerCase() === row.name.trim().toLowerCase()
          );
          if (match) {
            changed = true;
            return {
              ...row,
              ingredientId: String(match.id),
              name: match.name,
              unit: match.unit || '',
            };
          }
        }
        return row;
      });
      return changed ? next : prev;
    });
  }, [isOpen, ingredients]);

  const groupedActiveIngredients = useMemo(() => {
    const groups = new Map();
    ingredients
      .filter((ing) => ing.isActive !== false)
      .forEach((ing) => {
        const cat = ing.category || 'Lainnya';
        if (!groups.has(cat)) groups.set(cat, []);
        groups.get(cat).push(ing);
      });
    return Array.from(groups.entries());
  }, [ingredients]);

  if (!isOpen) return null;

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const copy = [...prev];
      const cur = { ...copy[index] };

      if (field === 'ingredientId') {
        const selected = ingredients.find((ing) => String(ing.id) === String(value));
        cur.ingredientId = value;
        cur.name = selected ? selected.name : '';
        cur.unit = selected ? (selected.unit || '') : '';
      } else if (field === 'qty') {
        cur.qty = value;
      } else if (field === 'unitPrice') {
        cur.unitPrice = value;
      }

      copy[index] = cur;
      return copy;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, { ...EMPTY_ROW }]);
  };

  const handleRemoveItem = (index) => {
    if (items.length <= 1) {
      show('Minimal satu item bahan harus ada dalam transaksi.', { tone: 'warning' });
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Hitung total keseluruhan
  const grandTotal = items.reduce((sum, item) => {
    const q = Number(item.qty) || 0;
    const p = Number(item.unitPrice) || 0;
    return sum + q * p;
  }, 0);

  // Validasi awal sebelum memunculkan dialog konfirmasi
  const handleValidateAndPrompt = (e) => {
    e.preventDefault();
    setError('');

    if (!purchaseDate) {
      setError('Tanggal pembelian wajib diisi.');
      return;
    }

    if (!supplier.trim()) {
      setError('Nama toko wajib diisi.');
      return;
    }

    if (!items.length) {
      setError('Minimal satu baris bahan harus ditambahkan.');
      return;
    }

    // Cek duplikasi & kelengkapan item
    const selectedIds = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.ingredientId) {
        setError(`Bahan baku pada baris ke-${i + 1} wajib dipilih.`);
        return;
      }
      const idKey = String(item.ingredientId);
      if (selectedIds.includes(idKey)) {
        setError(
          `Bahan "${item.name || `#${i + 1}`}" dipilih lebih dari sekali. Gabungkan jumlahnya pada satu baris.`
        );
        return;
      }
      selectedIds.push(idKey);

      const q = Number(item.qty);
      if (isNaN(q) || q <= 0) {
        setError(`Jumlah kuantitas pada baris ke-${i + 1} harus lebih besar dari 0.`);
        return;
      }

      const p = Number(item.unitPrice);
      if (isNaN(p) || p < 0) {
        setError(`Harga satuan pada baris ke-${i + 1} tidak boleh negatif.`);
        return;
      }
    }

    // Lolos validasi, buka dialog konfirmasi
    setShowConfirm(true);
  };

  const handleReceiptChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validType = /^image\/(jpeg|jpg|png|webp)$/i.test(file.type) || /\.(jpeg|jpg|png|webp)$/i.test(file.name);
    if (!validType) {
      setError('Format foto struk harus berupa gambar (JPG, JPEG, PNG, atau WEBP).');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran foto struk maksimal 5MB.');
      e.target.value = '';
      return;
    }

    clearBlobUrl();
    const previewUrl = URL.createObjectURL(file);
    blobUrlRef.current = previewUrl;
    setReceiptFile(file);
    setReceiptPreview(previewUrl);
    setReceiptRemoved(false);
    setError('');
  };

  const handleRemoveReceipt = () => {
    clearBlobUrl();
    setReceiptFile(null);
    setReceiptPreview('');
    setReceiptRemoved(true);
    if (receiptInputRef.current) {
      receiptInputRef.current.value = '';
    }
  };

  const handleConfirmSave = async () => {
    setLoading(true);
    setError('');

    try {
      let finalReceiptImage = isEdit ? (receiptRemoved ? null : purchase.receiptImage || null) : null;
      if (allowReceiptUpload && receiptFile) {
        finalReceiptImage = await uploadPurchaseReceipt(receiptFile);
      }

      const payload = {
        purchaseDate,
        supplier: supplier.trim(),
        items: items.map((i) => ({
          ingredientId: Number(i.ingredientId),
          qty: Number(i.qty),
          unitPrice: Number(i.unitPrice),
        })),
        ...(allowReceiptUpload ? { receiptImage: finalReceiptImage } : {}),
        currentUser,
      };

      if (isEdit) {
        await updatePurchase(purchase.id, payload, currentUser);
        show(`Transaksi pembelian ${purchase.id} berhasil diperbarui.`, {
          tone: 'success',
        });
      } else {
        const res = await createPurchase(payload);
        show(`Transaksi ${res.id} berhasil disimpan ke riwayat pembelian.`, {
          tone: 'success',
        });
      }
      window.dispatchEvent(new Event('nk_purchases_updated'));
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan transaksi pembelian.');
      setShowConfirm(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="kitchen-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-modal-title"
    >
      <div className="kitchen-modal" style={{ maxWidth: 840 }}>
        <header className="kitchen-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              className="kpi-ic kpi-ic--orange"
              style={{
                width: 34,
                height: 34,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
              }}
            >
              <Icon name="receipt" size={18} />
            </span>
            <div>
              <h2 id="purchase-modal-title">
                {isEdit ? `Edit Transaksi Pembelian (${purchase.id})` : 'Catat Transaksi Pembelian Bahan'}
              </h2>
              <small className="muted" style={{ fontSize: '0.84rem', display: 'block', marginTop: 2 }}>
                Pencatat: <strong>{currentUser.name}</strong>
              </small>
            </div>
          </div>
          <button
            type="button"
            className="owner-close-btn"
            onClick={onClose}
            aria-label="Tutup form transaksi"
          >
            <Icon name="close" size={20} />
          </button>
        </header>

        {showConfirm ? (
          /* Dialog Konfirmasi Simpan Transaksi */
          <div className="kitchen-modal-body" style={{ padding: '24px 28px', gap: 20 }}>
            <div
              style={{
                padding: '16px 20px',
                borderRadius: 12,
                background: 'var(--color-surface-subtle)',
                border: '1px solid var(--color-border)',
              }}
            >
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon name="alert" size={20} /> Konfirmasi Simpan Transaksi Pembelian
              </h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>
                {isEdit
                  ? `Anda akan memperbarui transaksi "${purchase.id}". Pastikan tanggal, nama toko, jumlah, dan harga satuan sudah sesuai nota pembelian.`
                  : 'Pastikan data transaksi, jumlah, dan harga satuan sudah sesuai nota sebelum dicatat ke riwayat pengeluaran bahan baku.'}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <div className="panel" style={{ padding: 14 }}>
                <span className="muted" style={{ fontSize: '0.8rem', display: 'block' }}>Tanggal Pembelian</span>
                <strong style={{ fontSize: '1rem' }}>{purchaseDate}</strong>
              </div>
              <div className="panel" style={{ padding: 14 }}>
                <span className="muted" style={{ fontSize: '0.8rem', display: 'block' }}>Nama Toko</span>
                <strong style={{ fontSize: '1rem' }}>{supplier}</strong>
              </div>
              <div className="panel" style={{ padding: 14 }}>
                <span className="muted" style={{ fontSize: '0.8rem', display: 'block' }}>Total Pembelian ({items.length} jenis)</span>
                <strong style={{ fontSize: '1.15rem', color: 'var(--brand-red)' }}>{rupiah(grandTotal)}</strong>
              </div>
            </div>

            <div className="modal-table-scroll" style={{ maxHeight: 220, overflowY: 'auto', overflowX: 'auto', border: '1px solid var(--color-border)', borderRadius: 8 }}>
              <table className="owner-table" style={{ margin: 0, width: '100%', fontSize: '0.86rem' }}>
                <thead>
                  <tr>
                    <th>Nama Bahan</th>
                    <th style={{ textAlign: 'center' }}>Jumlah</th>
                    <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => (
                    <tr key={idx}>
                      <td><strong>{it.name}</strong></td>
                      <td style={{ textAlign: 'center' }}>{it.unit ? `${it.qty} ${it.unit}` : it.qty}</td>
                      <td style={{ textAlign: 'right' }}>{rupiah(it.unitPrice)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{rupiah((Number(it.qty) || 0) * (Number(it.unitPrice) || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {allowReceiptUpload && receiptPreview && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface-subtle)',
                }}
              >
                <span className="muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: 8 }}>
                  Foto Struk Pembelanjaan Terlampir
                </span>
                <div
                  style={{
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface)',
                    maxHeight: 200,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={receiptPreview}
                    alt="Pratinjau foto struk pembelanjaan"
                    style={{ maxWidth: '100%', maxHeight: 200, objectFit: 'contain' }}
                  />
                </div>
              </div>
            )}

            <footer style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowConfirm(false)}
                disabled={loading}
              >
                Kembali Edit
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmSave}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Icon name="loader" size={16} /> Menyimpan Transaksi...
                  </>
                ) : (
                  <>
                    <Icon name="check" size={16} /> Ya, Simpan Transaksi
                  </>
                )}
              </button>
            </footer>
          </div>
        ) : (
          /* Form Pengisian Transaksi Multi-Item */
          <form onSubmit={handleValidateAndPrompt}>
            <div className="kitchen-modal-body" style={{ gap: 18 }}>
              {error && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--color-error)',
                    color: 'var(--color-error)',
                    fontSize: '0.88rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Icon name="alert" size={16} />
                  <span>{error}</span>
                </div>
              )}

              {/* Baris Informasi Transaksi Utama */}
              <div className="purchase-meta-grid">
                <div>
                  <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
                    Tanggal Pembelian
                  </label>
                  <input
                    type="date"
                    className="input"
                    style={{
                      width: '100%',
                      height: 40,
                      boxSizing: 'border-box',
                      padding: '0 12px',
                      borderRadius: 8,
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-surface)',
                      color: 'inherit',
                      fontSize: '0.88rem',
                    }}
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
                    Nama Toko
                  </label>
                  <input
                    type="text"
                    className="input"
                    style={{
                      width: '100%',
                      height: 40,
                      boxSizing: 'border-box',
                      padding: '0 12px',
                      borderRadius: 8,
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-surface)',
                      color: 'inherit',
                      fontSize: '0.88rem',
                    }}
                    placeholder="Misal: Toko Sumber Rezeki, Pasar Segiri..."
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Area Daftar Item Multi-Baris */}
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 10, padding: 14, background: 'var(--color-surface-subtle)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: 12, gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>Daftar Bahan yang Dibeli</h3>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleAddItem}
                    style={{ gap: 6, flexShrink: 0 }}
                  >
                    <Icon name="plus" size={15} /> Tambah Baris Bahan
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {items.map((row, idx) => {
                    const rowSubtotal = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
                    const selectedIdsOnOtherRows = new Set(
                      items
                        .filter((_, i) => i !== idx)
                        .map((it) => String(it.ingredientId))
                        .filter(Boolean)
                    );
                    const currentIng = row.ingredientId
                      ? ingredients.find((ing) => String(ing.id) === String(row.ingredientId))
                      : null;
                    const isCurrentInactive = Boolean(currentIng && currentIng.isActive === false);
                    return (
                      <div
                        key={idx}
                        className="panel purchase-item-row"
                      >
                        {/* 1. Pilih Bahan Baku dari Database */}
                        <div className="purchase-item-name">
                          <label className="purchase-mobile-label">Nama Bahan #{idx + 1}</label>
                          <select
                            className="input purchase-item-select"
                            value={row.ingredientId}
                            onChange={(e) => handleItemChange(idx, 'ingredientId', e.target.value)}
                            disabled={loadingIngredients}
                            aria-label={`Pilih bahan baris #${idx + 1}`}
                            required
                          >
                            <option value="">
                              {loadingIngredients
                                ? 'Memuat daftar bahan...'
                                : groupedActiveIngredients.length === 0
                                  ? 'Belum ada bahan aktif di database'
                                  : '-- Pilih Bahan Baku --'}
                            </option>
                            {groupedActiveIngredients.map(([cat, list]) => (
                              <optgroup key={cat} label={cat}>
                                {list.map((ing) => {
                                  const idStr = String(ing.id);
                                  return (
                                    <option
                                      key={idStr}
                                      value={idStr}
                                      disabled={selectedIdsOnOtherRows.has(idStr)}
                                    >
                                      {ing.name} ({ing.unit})
                                    </option>
                                  );
                                })}
                              </optgroup>
                            ))}
                            {isCurrentInactive && (
                              <optgroup label="Bahan Nonaktif (Riwayat Lama)">
                                <option value={String(currentIng.id)}>
                                  {currentIng.name} ({currentIng.unit})
                                </option>
                              </optgroup>
                            )}
                          </select>
                        </div>

                        {/* 2. Jumlah Pembelian */}
                        <div className="purchase-item-qty">
                          <label className="purchase-mobile-label">Jumlah</label>
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            className="input"
                            style={{
                              width: '100%',
                              height: 38,
                              boxSizing: 'border-box',
                              padding: '0 10px',
                              borderRadius: 6,
                              border: '1px solid var(--color-border)',
                              background: 'var(--color-surface)',
                              color: 'inherit',
                              fontSize: '0.86rem',
                              textAlign: 'center',
                            }}
                            placeholder={row.unit ? `Jml (${row.unit})` : 'Jml'}
                            value={row.qty}
                            onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                            required
                          />
                        </div>

                        {/* 3. Harga Satuan */}
                        <div className="purchase-item-price">
                          <label className="purchase-mobile-label">Harga Satuan (Rp)</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input"
                            style={{
                              width: '100%',
                              height: 38,
                              boxSizing: 'border-box',
                              padding: '0 10px',
                              borderRadius: 6,
                              border: '1px solid var(--color-border)',
                              background: 'var(--color-surface)',
                              color: 'inherit',
                              fontSize: '0.86rem',
                              textAlign: 'right',
                            }}
                            placeholder="Harga (Rp)"
                            value={row.unitPrice}
                            onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                            required
                          />
                        </div>

                        {/* 4. Subtotal Otomatis */}
                        <div className="purchase-item-sub">
                          <span className="purchase-mobile-label" style={{ marginBottom: 0 }}>Subtotal:</span>
                          <span style={{ fontSize: '0.88rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {rupiah(rowSubtotal)}
                          </span>
                        </div>

                        {/* 5. Hapus Baris */}
                        <div className="purchase-item-del">
                          <button
                            type="button"
                            style={{
                              width: 38,
                              height: 38,
                              padding: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: 6,
                              border: '1px solid var(--color-border)',
                              background: 'transparent',
                              cursor: 'pointer',
                              color: 'var(--color-error)',
                              lineHeight: 1,
                              flexShrink: 0,
                            }}
                            onClick={() => handleRemoveItem(idx)}
                            aria-label={`Hapus baris bahan #${idx + 1}`}
                            title="Hapus baris ini"
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Ringkasan Subtotal Bawah */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 14,
                    padding: '12px 16px',
                    background: 'var(--color-surface)',
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                    Total Pembelian ({items.length} jenis bahan):
                  </span>
                  <strong style={{ fontSize: '1.2rem', color: 'var(--brand-red)' }}>
                    {rupiah(grandTotal)}
                  </strong>
                </div>
              </div>

              {/* Unggah Foto Struk Pembelanjaan (Khusus Stok Dapur) */}
              {allowReceiptUpload && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
                    Lampirkan Struk Pembelanjaan
                  </label>
                  <input
                    ref={receiptInputRef}
                    id="purchase-receipt-input"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    style={{ display: 'none' }}
                    onChange={handleReceiptChange}
                  />
                  {receiptPreview ? (
                    <div
                      style={{
                        border: '1px solid var(--color-border)',
                        borderRadius: 10,
                        padding: 12,
                        background: 'var(--color-surface-subtle)',
                      }}
                    >
                      <div
                        style={{
                          borderRadius: 8,
                          overflow: 'hidden',
                          border: '1px solid var(--color-border)',
                          background: 'var(--color-surface)',
                          maxHeight: 220,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={receiptPreview}
                          alt="Pratinjau foto struk pembelanjaan"
                          style={{ maxWidth: '100%', maxHeight: 220, objectFit: 'contain' }}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginTop: 10,
                        }}
                      >
                        <span className="muted" style={{ fontSize: '0.8rem' }}>
                          {receiptFile ? receiptFile.name : 'Foto struk tersimpan'}
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <label
                            htmlFor="purchase-receipt-input"
                            className="btn btn-outline btn-xs"
                            style={{ cursor: 'pointer' }}
                          >
                            Ganti Foto
                          </label>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            style={{ color: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                            onClick={handleRemoveReceipt}
                          >
                            <Icon name="trash" size={13} /> Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="purchase-receipt-input"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 110,
                        border: '2px dashed var(--color-border)',
                        borderRadius: 10,
                        cursor: 'pointer',
                        background: 'var(--color-surface-subtle)',
                        padding: 16,
                        textAlign: 'center',
                        gap: 6,
                      }}
                    >
                      <Icon name="plus" size={20} />
                      <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                        Pilih Foto Struk Pembelanjaan
                      </span>
                      <span className="muted" style={{ fontSize: '0.78rem' }}>
                        Format JPG, PNG, atau WEBP (maksimal 5MB)
                      </span>
                    </label>
                  )}
                </div>
              )}
            </div>

            <footer
              className="kitchen-modal-foot"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="muted" style={{ fontSize: '0.82rem' }}>Total:</span>
                <strong style={{ fontSize: '1.1rem', color: 'var(--brand-red)' }}>{rupiah(grandTotal)}</strong>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  Lanjut ke Konfirmasi <Icon name="arrow" size={16} />
                </button>
              </div>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
}
