import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { BlockSkeleton, EmptyState, ErrorState } from '../../components/States';
import { StatusBadge } from '../../components/ui/Badges';
import { useAsync } from '../../hooks/useAsync';
import { getOwnerOrder } from '../../services/api';
import { categoryLabel } from '../../data/products';
import { formatDate, formatDateTime, rupiah } from '../../utils/format';

export default function OwnerOrderDetail() {
  const { id } = useParams();
  const { data: o, loading, error, reload } = useAsync(() => getOwnerOrder(id), [id]);

  if (loading) return <div className="owner-page"><BlockSkeleton h={380} label="Memuat rincian pesanan" /></div>;
  if (error) return <div className="owner-page"><ErrorState title="Rincian pesanan gagal dimuat" onRetry={reload} /></div>;
  if (!o) {
    return (
      <div className="owner-page">
        <EmptyState icon="receipt" title="Pesanan tidak ditemukan"
          text={`Kode pesanan "${id}" tidak terdapat dalam sistem.`}
          action={{ to: '/owner/orders', label: 'Kembali ke Daftar Pesanan' }} />
      </div>
    );
  }

  const totalPortions = (o.lines || []).reduce((s, l) => s + l.qty, 0);
  const paid = o.dpAmount != null ? Number(o.dpAmount) : (o.totalPaid != null ? Number(o.totalPaid) : 0);
  const remaining = Math.max(0, o.total - paid);

  return (
    <div className="owner-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/owner/orders" className="back"><Icon name="back" size={18} /> Kembali ke Pesanan</Link>
      </nav>

      <header className="owner-page-head">
        <div>
          <div className="row" style={{ marginBottom: 8 }}>
            <StatusBadge status={o.status} />
          </div>
          <h1>Pesanan {o.id}</h1>
          <p className="muted">Dibuat pada {formatDateTime(o.createdAt)} · Pemesan: {o.customerAlias || o.customer?.name || 'Pelanggan'}</p>
        </div>
        <div className="row">
          <Link to={`/lacak-pesanan?kode=${o.id}`} target="_blank" className="btn btn-outline btn-sm">
            <Icon name="search" size={16} /> Pantau Halaman Lacak
          </Link>
          <Link to="/owner/orders" className="btn btn-outline btn-sm">
            <Icon name="back" size={16} /> Kembali
          </Link>
        </div>
      </header>

      {/* Panel Status & Pembayaran (Read-Only Pemilik) */}
      <section className="panel owner-status-manage-panel" aria-label="Informasi status pesanan">
        <div className="manage-head">
          <div>
            <h2>Status &amp; Verifikasi Pembayaran</h2>
            <p className="muted">
              Status pesanan dan verifikasi pembayaran dikelola oleh <strong>Admin</strong>. Pemilik hanya memiliki akses pantau (read-only).
            </p>
          </div>
          <StatusBadge status={o.status} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginTop: 16, padding: '16px 20px', background: 'var(--bg-subtle, rgba(0,0,0,0.03))', borderRadius: 8 }}>
          <div>
            <span className="muted" style={{ fontSize: 12, display: 'block' }}>Status Pemrosesan</span>
            <div style={{ marginTop: 4 }}><StatusBadge status={o.status} /></div>
          </div>
          <div>
            <span className="muted" style={{ fontSize: 12, display: 'block' }}>Total Tagihan</span>
            <strong style={{ fontSize: 16 }}>{rupiah(o.total)}</strong>
          </div>
          <div>
            <span className="muted" style={{ fontSize: 12, display: 'block' }}>DP / Terbayar</span>
            <strong style={{ fontSize: 16, color: paid > 0 ? 'var(--success, #16a34a)' : 'var(--muted)' }}>
              {paid > 0 ? rupiah(paid) : 'Belum Ada DP'}
            </strong>
          </div>
          <div>
            <span className="muted" style={{ fontSize: 12, display: 'block' }}>Sisa Tagihan</span>
            <strong style={{ fontSize: 16, color: remaining > 0 ? 'var(--error, #dc2626)' : 'var(--success, #16a34a)' }}>
              {remaining > 0 ? rupiah(remaining) : 'Lunas'}
            </strong>
          </div>
        </div>

        {o.dpNotes && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--bg-card, #fff)', borderLeft: '4px solid var(--brand)', borderRadius: 4, fontSize: 13 }}>
            <strong>Catatan Pembayaran dari Admin:</strong> {o.dpNotes}
          </div>
        )}

        <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
          {o.customer?.phone && (
            <a
              href={`https://wa.me/${o.customer.phone}?text=${encodeURIComponent(
                `Halo Kak ${o.customer?.name || ''}, mengenai pesanan ${o.id} di Nasi Kampus Samarinda...`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
            >
              <Icon name="whatsapp" size={16} /> Hubungi Pemesan di WA
            </a>
          )}
        </div>
      </section>

      <div className="owner-detail-grid">
        <section className="panel owner-card" aria-labelledby="items-heading">
          <div className="owner-card-head">
            <h2 id="items-heading">Rincian Item Pesanan</h2>
            <span className="muted">{(o.lines || []).length} jenis menu · {totalPortions} porsi</span>
          </div>

          <div tabIndex={0} role="region" aria-labelledby="items-heading" className="table-wrapper">
            <table className="owner-table owner-table--items">
              <caption className="sr-only">Daftar menu pada pesanan {o.id}</caption>
              <thead>
                <tr>
                  <th scope="col">Nama Menu</th>
                  <th scope="col">Kategori</th>
                  <th scope="col">Harga Satuan</th>
                  <th scope="col">Jumlah</th>
                  <th scope="col">Subtotal Baris</th>
                </tr>
              </thead>
              <tbody>
                {(o.lines || []).map((l, idx) => (
                  <tr key={l.productId || idx}>
                    <th scope="row">
                      <Link to={`/menu/${l.productId}`} className="code-link">{l.name}</Link>
                    </th>
                    <td data-label="Kategori">{categoryLabel(l.category)}</td>
                    <td data-label="Harga Satuan">{rupiah(l.unitPrice)}</td>
                    <td data-label="Jumlah">{l.qty} porsi</td>
                    <td data-label="Subtotal Baris"><strong>{rupiah(l.qty * l.unitPrice)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="sum-list owner-detail-sum">
            <div className="sum-row"><dt>Total kuantitas</dt><dd>{totalPortions} porsi</dd></div>
            <div className="sum-row"><dt>Subtotal item</dt><dd>{rupiah(o.total)}</dd></div>
            <div className="sum-row sum-total"><dt>Total pesanan</dt><dd>{rupiah(o.total)}</dd></div>
          </dl>
        </section>

        <aside className="panel owner-card" aria-labelledby="meta-heading">
          <h2 id="meta-heading">Informasi Pesanan</h2>
          <dl className="meta-dl">
            <div>
              <dt>Kode Referensi</dt>
              <dd><code>{o.id}</code></dd>
            </div>
            <div>
              <dt>Status Saat Ini</dt>
              <dd><StatusBadge status={o.status} size="sm" /></dd>
            </div>
            <div>
              <dt>Nama Pemesan</dt>
              <dd><strong>{o.customer?.name || o.customerAlias}</strong></dd>
            </div>
            {o.customer?.phone && (
              <div>
                <dt>WhatsApp Pemesan</dt>
                <dd><code>{o.customer.phone}</code></dd>
              </div>
            )}
            <div>
              <dt>Metode Pengambilan</dt>
              <dd>Ambil Sendiri di Dapur / Outlet Nasi Kampus Samarinda</dd>
            </div>
            <div>
              <dt>Tanggal Dibutuhkan</dt>
              <dd><strong>{formatDate(o.orderDate)}</strong></dd>
            </div>
            {paid > 0 && (
              <div>
                <dt>DP / Pembayaran</dt>
                <dd><strong>{rupiah(paid)}</strong></dd>
              </div>
            )}
            {o.dpNotes && (
              <div>
                <dt>Catatan Pembayaran</dt>
                <dd>{o.dpNotes}</dd>
              </div>
            )}
            <div>
              <dt>Catatan Pemesan</dt>
              <dd>{o.notes || <span className="muted">Tidak ada catatan tambahan</span>}</dd>
            </div>
          </dl>

          {/* Log Riwayat Status */}
          {Array.isArray(o.history) && o.history.length > 0 && (
            <div className="owner-history-box">
              <h3>Riwayat Perubahan Status</h3>
              <ul className="owner-history-list">
                {o.history.map((h, i) => (
                  <li key={i}>
                    <div className="history-head">
                      <strong>{h.status}</strong>
                      <small>{formatDateTime(h.at)}</small>
                    </div>
                    {h.note && <p className="history-note">{h.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
