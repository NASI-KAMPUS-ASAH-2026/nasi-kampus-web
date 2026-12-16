import { useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { BlockSkeleton, ErrorState } from '../../components/States';
import { useToast } from '../../components/ui/Toast';
import { useAsync } from '../../hooks/useAsync';
import { getUsers, toggleUserStatus } from '../../services/api';
import { formatDateShort } from '../../utils/format';
import UserFormModal from '../../components/users/UserFormModal';

const ROLE_LABELS = {
  admin: 'Admin',
  kitchen: 'Tim Dapur',
};

export default function OwnerUsers() {
  const { show } = useToast();

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [confirmToggleUser, setConfirmToggleUser] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const { data, loading, error, reload } = useAsync(
    () => getUsers(),
    []
  );

  const allUsers = data || [];

  const filteredList = useMemo(() => {
    const term = q.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.isActive) return false;
      if (statusFilter === 'inactive' && u.isActive) return false;
      if (term) {
        const matchName = (u.name || '').toLowerCase().includes(term);
        const matchEmail = (u.email || '').toLowerCase().includes(term);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [allUsers, q, roleFilter, statusFilter]);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (u) => {
    setEditingUser(u);
    setIsFormOpen(true);
  };

  const handleConfirmToggleStatus = async () => {
    if (!confirmToggleUser) return;
    const target = confirmToggleUser;
    const nextActive = !target.isActive;
    setTogglingId(target.id);
    try {
      const res = await toggleUserStatus(target.id, nextActive);
      show(
        res.message ||
          (nextActive
            ? `Akun "${target.name}" berhasil diaktifkan.`
            : `Akun "${target.name}" berhasil dinonaktifkan.`),
        { tone: 'success' }
      );
      setConfirmToggleUser(null);
      reload();
    } catch (err) {
      show(err?.message || 'Gagal mengubah status akun.', { tone: 'error' });
    } finally {
      setTogglingId(null);
    }
  };

  const resetFilters = () => {
    setQ('');
    setRoleFilter('all');
    setStatusFilter('all');
  };

  const hasFilter = Boolean(q.trim() || roleFilter !== 'all' || statusFilter !== 'all');

  return (
    <div className="owner-page">
      {/* Header Halaman */}
      <header className="owner-page-head">
        <div>
          <h1>Manajemen Akun</h1>
          <p className="muted">
            Kelola akun Admin dan Tim Dapur untuk mengakses operasional harian tanpa memengaruhi data pesanan dan transaksi.
          </p>
        </div>
        <div>
          <button type="button" className="btn btn-primary" onClick={handleOpenAdd} style={{ gap: 8 }}>
            <Icon name="plus" size={17} /> Tambah Akun Baru
          </button>
        </div>
      </header>

      {/* Panel Pencarian & Filter */}
      <section className="panel owner-filter-panel" aria-label="Filter akun">
        <div className="owner-filter-row">
          <div className="search" style={{ flex: '1 1 260px' }}>
            <Icon name="search" size={18} />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau email akun..."
              aria-label="Cari akun"
            />
            {q && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQ('')}
                aria-label="Bersihkan pencarian"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>

          <div className="filter-select-wrap" style={{ minWidth: 165 }}>
            <select
              className="filter-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter role akun"
            >
              <option value="all">Semua Role</option>
              <option value="admin">Admin</option>
              <option value="kitchen">Tim Dapur</option>
            </select>
            <span className="filter-select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={16} />
            </span>
          </div>

          <div className="filter-select-wrap" style={{ minWidth: 165 }}>
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status akun"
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

      {/* Konten Tabel Akun */}
      {loading && <BlockSkeleton h={320} label="Memuat daftar akun" />}
      {error && <ErrorState title="Gagal memuat daftar akun" onRetry={reload} />}

      {!loading && !error && filteredList.length === 0 && (
        <div className="empty" style={{ maxWidth: 580, padding: '44px 32px' }}>
          <div className="state-art" aria-hidden="true">
            <span className="state-ring" />
            <span className="state-ring state-ring--2" />
            <span className="state-ic">
              <Icon name="user" size={34} strokeWidth={1.8} />
            </span>
          </div>
          <h2 style={{ margin: hasFilter ? '0 0 8px' : 0 }}>
            {hasFilter ? 'Tidak ada akun yang cocok' : 'Belum ada akun terdaftar'}
          </h2>
          {hasFilter && (
            <>
              <p style={{ margin: '0 0 20px', lineHeight: 1.55 }}>
                Ubah kata kunci pencarian atau atur ulang filter role dan status.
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

      {!loading && !error && filteredList.length > 0 && (
        <div className="panel owner-card">
          <div tabIndex={0} role="region" aria-labelledby="users-table-caption" className="table-wrapper">
            <table className="owner-table">
              <caption id="users-table-caption" className="sr-only">
                Tabel daftar akun Admin dan Tim Dapur Nasi Kampus Samarinda
              </caption>
              <thead>
                <tr>
                  <th scope="col">Nama Lengkap</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Terdaftar</th>
                  <th scope="col" style={{ textAlign: 'center', width: 210 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((u) => {
                  const isActive = Boolean(u.isActive);
                  const isToggling = togglingId === u.id;
                  return (
                    <tr key={u.id} style={!isActive ? { opacity: 0.68 } : undefined}>
                      <th scope="row">
                        <strong>{u.name}</strong>
                      </th>
                      <td data-label="Email">{u.email}</td>
                      <td data-label="Role">
                        <span className={`badge badge--sm ${u.role === 'admin' ? 'badge--info' : 'badge--warning'}`}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td data-label="Status" className="mobile-card-status">
                        {isActive ? (
                          <span className="badge badge--sm badge--success">
                            Aktif
                          </span>
                        ) : (
                          <span className="badge badge--sm badge--neutral">
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td data-label="Terdaftar">
                        {u.createdAt ? formatDateShort(u.createdAt) : '—'}
                      </td>
                      <td data-label="Aksi" className="mobile-card-actions" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => handleOpenEdit(u)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            style={{
                              color: isActive ? 'var(--color-error-text)' : 'var(--color-success-text)',
                              borderColor: isActive ? 'var(--color-error-text)' : 'var(--color-success-text)',
                            }}
                            onClick={() => setConfirmToggleUser(u)}
                            disabled={isToggling}
                          >
                            {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Akun */}
      <UserFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        user={editingUser}
        onSuccess={reload}
      />

      {/* Modal Konfirmasi Aktivasi / Penonaktifan Akun */}
      {confirmToggleUser && (
        <div
          className="kitchen-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="toggle-user-title"
          onClick={() => !togglingId && setConfirmToggleUser(null)}
        >
          <div className="kitchen-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <header className="kitchen-modal-head">
              <h2 id="toggle-user-title" style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon name="alert" size={18} />
                {confirmToggleUser.isActive ? 'Nonaktifkan Akun?' : 'Aktifkan Kembali Akun?'}
              </h2>
              <button
                type="button"
                className="owner-close-btn"
                onClick={() => !togglingId && setConfirmToggleUser(null)}
                aria-label="Tutup konfirmasi"
              >
                <Icon name="close" size={18} />
              </button>
            </header>
            <div className="kitchen-modal-body" style={{ gap: 10 }}>
              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>
                {confirmToggleUser.isActive ? (
                  <>
                    Apakah Anda yakin ingin menonaktifkan akun <strong>{confirmToggleUser.name}</strong>? Jika dinonaktifkan, email{' '}
                    <strong>{confirmToggleUser.email}</strong> tidak akan dapat digunakan lagi untuk login maupun mengakses sistem.
                  </>
                ) : (
                  <>
                    Apakah Anda yakin ingin mengaktifkan kembali akun <strong>{confirmToggleUser.name}</strong> (
                    <strong>{confirmToggleUser.email}</strong>) dengan role{' '}
                    <strong>{ROLE_LABELS[confirmToggleUser.role] || confirmToggleUser.role}</strong>?
                  </>
                )}
              </p>
              {confirmToggleUser.isActive && (
                <p className="muted" style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.45 }}>
                  Data pesanan, transaksi, dan stok yang sudah tercatat tetap aman dan tidak akan terhapus.
                </p>
              )}
            </div>
            <footer className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setConfirmToggleUser(null)}
                disabled={Boolean(togglingId)}
              >
                Tidak
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleConfirmToggleStatus}
                disabled={Boolean(togglingId)}
              >
                {togglingId ? 'Memproses...' : 'Ya'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
