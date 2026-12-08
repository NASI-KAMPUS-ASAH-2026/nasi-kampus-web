import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandMark from '../../components/BrandMark';
import Icon from '../../components/Icon';
import { useTheme } from '../../context/ThemeContext';
import { ownerAuth } from '../../services/ownerAuth';
import { kitchenAuth } from '../../services/kitchenAuth';
import { adminAuth } from '../../services/adminAuth';

export default function OwnerLogin({ defaultRole = 'admin' }) {
  const [role, setRole] = useState(defaultRole);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const ROLE_EMAILS = {
    admin: 'admin@nasikampus.com',
    owner: 'owner@nasikampus.com',
    kitchen: 'dapur@nasikampus.com',
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Silakan masukkan password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const email = ROLE_EMAILS[role] || `${role}@nasikampus.com`;
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Login gagal. Periksa kembali password Anda.');
      }

      const { token, user } = data.data;

      if (role === 'kitchen') {
        kitchenAuth.login(token, user);
        navigate('/dapur/dashboard');
      } else if (role === 'owner') {
        ownerAuth.login(token, user);
        navigate('/owner/dashboard');
      } else {
        adminAuth.login(token, user);
        navigate('/admin/orders');
      }
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="unified-login-page">
      <a className="skip" href="#unified-login-card">Lewati ke form login</a>

      <div className="unified-login-card" id="unified-login-card" tabIndex={-1}>
        {/* Aksen Lengkung dan Header Visual */}
        <div className="unified-login-hero">
          {/* SVG Aksen Lengkung */}
          <div className="unified-curve-wrap" aria-hidden="true">
            <svg
              className="unified-curve-svg"
              viewBox="0 0 500 160"
              preserveAspectRatio="none"
            >
              <path
                d="M0,0 L500,0 L500,90 C350,165 150,165 0,90 Z"
                fill="url(#unifiedGrad)"
              />
              <defs>
                <linearGradient id="unifiedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#991b1b" />
                  <stop offset="50%" stopColor="#b91c1c" />
                  <stop offset="100%" stopColor="#c2410c" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Tombol Tema (Terang / Gelap) */}
          <button
            type="button"
            className="unified-theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
          </button>

          {/* Logo Nasi Kampus langsung tanpa shape lingkaran putih, berukuran besar */}
          <div className="unified-direct-logo-wrap">
            <BrandMark size={165} />
          </div>
        </div>

        {/* Konten Form */}
        <div className="unified-login-content">
          <div className="unified-intro">
            <h1 className="unified-title">Selamat Datang</h1>
            <p className="unified-desc">Masuk ke portal pengelolaan Nasi Kampus Samarinda.</p>
          </div>

          <form onSubmit={handleLogin} className="unified-form" noValidate>
            {/* Pilihan Role (Dropdown) */}
            <div className="unified-field">
              <label htmlFor="role-select" className="unified-label">
                Masuk sebagai
              </label>
              <div className="unified-select-wrap">
                <select
                  id="role-select"
                  className="unified-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="admin">Admin</option>
                  <option value="owner">Pemilik</option>
                  <option value="kitchen">Tim Dapur</option>
                </select>
                <Icon name="chevronDown" size={18} className="unified-select-arrow" />
              </div>
            </div>

            {/* Kolom Password */}
            <div className="unified-field">
              <label htmlFor="password-input" className="unified-label">
                Password
              </label>
              <div className="unified-input-wrap">
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  className={`unified-input${error ? ' has-error' : ''}`}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="unified-pw-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
                </button>
              </div>
              {error && <span className="unified-error-msg">{error}</span>}
            </div>

            {/* Tombol Login */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-block btn-lg unified-submit-btn"
            >
              {loading ? 'Memproses...' : 'Masuk'} <Icon name="arrow" size={18} />
            </button>
          </form>

          {/* Kembali ke Situs Pelanggan */}
          <div className="unified-back-wrap">
            <Link to="/" className="unified-back-link">
              ← Kembali ke Situs Pelanggan
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
