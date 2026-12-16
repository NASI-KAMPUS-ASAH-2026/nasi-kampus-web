import { useEffect, useState } from 'react';
import Icon from '../Icon';
import { useToast } from '../ui/Toast';
import { createUser, updateUser } from '../../services/api';

const INITIAL_FORM = {
  name: '',
  email: '',
  role: 'admin',
  password: '',
};

export default function UserFormModal({ isOpen, onClose, user, onSuccess }) {
  const { show } = useToast();
  const isEdit = Boolean(user);

  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        role: user.role === 'kitchen' ? 'kitchen' : 'admin',
        password: '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setShowPassword(false);
    setError('');
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim().toLowerCase();
    const trimmedPassword = form.password.trim();

    if (!trimmedName) {
      setError('Nama lengkap wajib diisi.');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Format email tidak valid.');
      return;
    }

    if (!['admin', 'kitchen'].includes(form.role)) {
      setError('Pilih role Admin atau Tim Dapur.');
      return;
    }

    if (!isEdit && trimmedPassword.length < 4) {
      setError('Password wajib diisi minimal 4 karakter.');
      return;
    }

    if (isEdit && trimmedPassword.length > 0 && trimmedPassword.length < 4) {
      setError('Password baru minimal 4 karakter.');
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await updateUser(user.id, {
          name: trimmedName,
          email: trimmedEmail,
          role: form.role,
          ...(trimmedPassword ? { password: form.password } : {}),
        });
        show(`Data akun "${trimmedName}" berhasil diperbarui.`, { tone: 'success' });
      } else {
        await createUser({
          name: trimmedName,
          email: trimmedEmail,
          role: form.role,
          password: form.password,
        });
        show(`Akun "${trimmedName}" berhasil dibuat.`, { tone: 'success' });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan data akun.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="kitchen-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
      onClick={() => !loading && onClose()}
    >
      <div
        className="kitchen-modal"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="kitchen-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              className="kpi-ic kpi-ic--red"
              style={{
                width: 34,
                height: 34,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
              }}
            >
              <Icon name={isEdit ? 'edit' : 'user'} size={18} />
            </span>
            <div>
              <h2 id="user-modal-title">
                {isEdit ? 'Edit Data Akun' : 'Tambah Akun Baru'}
              </h2>
              <small className="muted" style={{ fontSize: '0.82rem', display: 'block' }}>
                Akun Admin atau Tim Dapur untuk akses dasbor operasional
              </small>
            </div>
          </div>
          <button
            type="button"
            className="owner-close-btn"
            onClick={() => !loading && onClose()}
            aria-label="Tutup modal"
          >
            <Icon name="close" size={20} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="kitchen-modal-body" style={{ gap: 16 }}>
            {error && (
              <div
                className="alert alert--error"
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: '0.86rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Icon name="alert" size={16} />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="user-name-input"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                Nama Lengkap <span style={{ color: 'var(--color-error-text)' }}>*</span>
              </label>
              <input
                id="user-name-input"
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
                placeholder="Contoh: Admin Shift Pagi, Tim Dapur 2..."
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            <div>
              <label
                htmlFor="user-email-input"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                Email <span style={{ color: 'var(--color-error-text)' }}>*</span>
              </label>
              <input
                id="user-email-input"
                type="email"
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
                placeholder="Contoh: admin2@nasikampus.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <label
                htmlFor="user-role-select"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                Role Akun <span style={{ color: 'var(--color-error-text)' }}>*</span>
              </label>
              <select
                id="user-role-select"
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
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                required
              >
                <option value="admin">Admin</option>
                <option value="kitchen">Tim Dapur</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="user-password-input"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}
              >
                {isEdit ? 'Password Baru (Opsional)' : 'Password'}{' '}
                {!isEdit && <span style={{ color: 'var(--color-error-text)' }}>*</span>}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="user-password-input"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{
                    width: '100%',
                    height: 40,
                    boxSizing: 'border-box',
                    padding: '0 40px 0 12px',
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface)',
                    color: 'inherit',
                    fontSize: '0.88rem',
                  }}
                  placeholder={isEdit ? 'Kosongkan jika tidak ingin mengubah password' : 'Minimal 4 karakter'}
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  required={!isEdit}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="unified-pw-btn"
                  style={{ right: 6 }}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </div>
              {isEdit && (
                <small className="muted" style={{ display: 'block', marginTop: 4, fontSize: '0.78rem' }}>
                  Kosongkan kolom password jika hanya ingin mengubah nama, email, atau role.
                </small>
              )}
            </div>
          </div>

          <footer className="kitchen-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <Icon name="loader" size={16} /> Menyimpan...
                </>
              ) : (
                <>
                  <Icon name="check" size={16} /> {isEdit ? 'Simpan Perubahan' : 'Buat Akun'}
                </>
              )}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
