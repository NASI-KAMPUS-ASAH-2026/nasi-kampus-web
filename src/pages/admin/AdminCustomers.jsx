import { useState, useMemo } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon';
import { rupiah, formatDate, formatDateShort } from '../../utils/format';
import { AdminStatusBadge, PaymentBadge } from '../../components/ui/Badges';
import { buildAdminCustomers } from '../../data/adminDummyData';

export default function AdminCustomers() {
  const { orders } = useOutletContext();
  const navigate = useNavigate();

  // Search
  const [search, setSearch] = useState('');

  // Selected customer for history modal
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Derive customer list from active orders
  const customers = useMemo(() => {
    return buildAdminCustomers(orders);
  }, [orders]);

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter(c =>
      c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  // Selected customer's order history
  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders
      .filter(o => o.customerPhone === selectedCustomer.phone)
      .sort((a, b) => b.orderDate.localeCompare(a.orderDate));
  }, [selectedCustomer, orders]);

  return (
    <div className="owner-page-wrap">
      <div className="owner-page-head">
        <div>
          <h1 className="owner-page-title">Data Pelanggan</h1>
          <p className="owner-page-sub">Daftar pelanggan setia dan riwayat transaksi pesanan mereka</p>
        </div>
      </div>

      {/* Filter / Search Card */}
      <div className="owner-card" style={{ marginBottom: 20, padding: 16 }}>
        <div style={{ maxWidth: 400 }}>
          <label className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Cari Pelanggan</label>
          <div className="search" style={{ width: '100%' }}>
            <Icon name="search" size={16} />
            <input
              type="text"
              placeholder="Cari nama atau nomor telepon..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Customer Table */}
      <div className="owner-card admin-table-card">
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ minWidth: '180px' }}>Nama Pelanggan</th>
                <th style={{ minWidth: '185px' }}>Nomor Kontak</th>
                <th className="text-center" style={{ width: '140px' }}>Jumlah Pesanan</th>
                <th className="text-right" style={{ width: '165px' }}>Total Belanja (Lunas)</th>
                <th style={{ width: '145px' }}>Pesanan Terakhir</th>
                <th className="text-center" style={{ width: '145px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px 16px' }} className="muted">
                    Tidak ada pelanggan yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map(c => (
                  <tr key={c.phone}>
                    <th scope="row">
                      <div className="admin-customer-name">{c.name}</div>
                    </th>
                    <td data-label="Nomor Kontak" style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                          <Icon name="phone" size={14} />
                        </span>
                        <span style={{ fontSize: '0.84rem' }}>{c.phone}</span>
                      </div>
                    </td>
                    <td data-label="Jumlah Pesanan" className="text-center" style={{ whiteSpace: 'nowrap' }}>
                      <span className="badge badge--neutral">{c.orderCount} pesanan</span>
                    </td>
                    <td data-label="Total Belanja (Lunas)" className="text-right" style={{ whiteSpace: 'nowrap', fontWeight: 600, color: 'var(--color-primary-text)' }}>
                      {rupiah(c.totalSpent)}
                    </td>
                    <td data-label="Pesanan Terakhir" style={{ whiteSpace: 'nowrap' }}>
                      {c.lastOrderDate ? formatDateShort(c.lastOrderDate) : '-'}
                    </td>
                    <td data-label="Aksi" className="text-center mobile-card-actions" style={{ whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        style={{ whiteSpace: 'nowrap' }}
                        onClick={() => setSelectedCustomer(c)}
                      >
                        Lihat Riwayat
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL RIWAYAT PESANAN PELANGGAN ================= */}
      {selectedCustomer && (
        <div className="kitchen-modal-backdrop" onClick={() => setSelectedCustomer(null)}>
          <div className="kitchen-modal" style={{ maxWidth: 940 }} onClick={e => e.stopPropagation()}>
            <div className="kitchen-modal-head">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Riwayat Pesanan Pelanggan</h2>
                <span className="muted" style={{ fontSize: '0.84rem', display: 'block', marginTop: 2 }}>{selectedCustomer.name}</span>
              </div>
              <button type="button" className="owner-close-btn" onClick={() => setSelectedCustomer(null)} aria-label="Tutup riwayat pesanan">
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="kitchen-modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', gap: 18 }}>
              {/* Profile Card */}
              <div
                style={{
                  background: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-border)',
                  padding: '14px 18px',
                  borderRadius: 10,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: 14,
                }}
              >
                <div>
                  <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Nama Lengkap</span>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.35 }}>{selectedCustomer.name}</div>
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Nomor WhatsApp / Kontak</span>
                  <div style={{ fontWeight: 600, fontSize: '0.96rem', lineHeight: 1.35, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                      <Icon name="phone" size={14} />
                    </span>
                    <span>{selectedCustomer.phone}</span>
                  </div>
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Total Transaksi Lunas</span>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.35, color: 'var(--color-success, #16a34a)' }}>{rupiah(selectedCustomer.totalSpent)}</div>
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Frekuensi Pemesanan</span>
                  <div style={{ fontWeight: 600, fontSize: '0.96rem', lineHeight: 1.35 }}>{selectedCustomer.orderCount} kali pesan</div>
                </div>
              </div>

              {/* Order History Table */}
              <div>
                <h3 style={{ fontSize: '0.96rem', fontWeight: 700, margin: '0 0 10px 0' }}>Daftar Seluruh Pesanan</h3>
                <div className="admin-table-container modal-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th style={{ whiteSpace: 'nowrap' }}>Kode</th>
                        <th style={{ whiteSpace: 'nowrap' }}>Tgl Pesan</th>
                        <th style={{ whiteSpace: 'nowrap' }}>Jadwal Ambil</th>
                        <th className="text-right" style={{ whiteSpace: 'nowrap' }}>Total</th>
                        <th className="text-center" style={{ whiteSpace: 'nowrap' }}>Status Pesanan</th>
                        <th className="text-center" style={{ whiteSpace: 'nowrap' }}>Status Bayar</th>
                        <th className="text-center" style={{ width: '84px', whiteSpace: 'nowrap' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerOrders.map(o => (
                        <tr key={o.id}>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className="admin-code" style={{ fontSize: '0.82rem' }}>{o.id}</span>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatDateShort(o.orderDate)}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.84rem', lineHeight: 1.35 }}>{formatDateShort(o.pickupDate)}</div>
                            <div className="admin-cell-sub" style={{ fontSize: '0.76rem' }}>{o.pickupTime} WITA</div>
                          </td>
                          <td className="text-right" style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{rupiah(o.total)}</td>
                          <td className="text-center" style={{ whiteSpace: 'nowrap' }}><AdminStatusBadge status={o.status} size="sm" /></td>
                          <td className="text-center" style={{ whiteSpace: 'nowrap' }}><PaymentBadge status={o.paymentStatus} size="sm" /></td>
                          <td className="text-center" style={{ whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              onClick={() => {
                                setSelectedCustomer(null);
                                navigate('/admin/orders', { state: { openOrder: o.id } });
                              }}
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedCustomer(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
