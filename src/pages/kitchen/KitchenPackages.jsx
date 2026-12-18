import { useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { BlockSkeleton, EmptyState, ErrorState } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { getProducts } from '../../services/api';
import { number } from '../../utils/format';

function normalizeItems(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch {
      return raw.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

export default function KitchenPackages() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [packaging, setPackaging] = useState('all');

  const {
    data: products,
    loading,
    error,
    reload,
  } = useAsync(() => getProducts(), []);

  const list = useMemo(() => {
    return (products || []).map((p) => ({
      ...p,
      packageItems: normalizeItems(p.items),
    }));
  }, [products]);

  const packagingOptions = useMemo(() => {
    const set = new Set();
    list.forEach((p) => {
      if (p.packaging) set.add(p.packaging);
    });
    return Array.from(set);
  }, [list]);

  const counts = useMemo(() => {
    const nasiCount = list.filter((p) => p.category === 'nasi-box').length;
    const snackCount = list.filter((p) => p.category === 'snack-box').length;
    return { total: list.length, nasiCount, snackCount };
  }, [list]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return list.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (packaging !== 'all' && p.packaging !== packaging) return false;
      if (!term) return true;
      const inName = (p.name || '').toLowerCase().includes(term);
      const inPack = (p.packaging || '').toLowerCase().includes(term);
      const inItems = p.packageItems.some((item) => item.toLowerCase().includes(term));
      return inName || inPack || inItems;
    });
  }, [list, q, category, packaging]);

  const grouped = useMemo(() => {
    const nasi = filtered.filter((p) => p.category === 'nasi-box');
    const snack = filtered.filter((p) => p.category === 'snack-box');
    const groups = [];
    if (nasi.length > 0) {
      groups.push({
        id: 'nasi-box',
        title: 'Paket Nasi Kotak',
        icon: 'rice',
        items: nasi,
      });
    }
    if (snack.length > 0) {
      groups.push({
        id: 'snack-box',
        title: 'Paket Snack Box',
        icon: 'cookie',
        items: snack,
      });
    }
    return groups;
  }, [filtered]);

  const hasFilter = Boolean(q.trim() || category !== 'all' || packaging !== 'all');

  const resetFilters = () => {
    setQ('');
    setCategory('all');
    setPackaging('all');
  };

  return (
    <div className="owner-page">
      <header className="kitchen-head">
        <h1>Rincian Isi Paket Dapur</h1>
        <p>
          Panduan standar isi lauk, pelengkap, dan jenis kemasan untuk setiap paket Nasi Kotak maupun Snack Box.
        </p>
      </header>

      {/* Ringkasan Jumlah Paket */}
      <section className="kitchen-kpi-grid" aria-label="Ringkasan jumlah paket">
        <article className="kitchen-kpi-card">
          <div className="kitchen-kpi-top">
            <span>Total Paket Aktif</span>
            <span className="kpi-ic kpi-ic--orange"><Icon name="box" size={17} /></span>
          </div>
          <strong className="kitchen-kpi-val">{loading ? '…' : number(counts.total)}</strong>
          <span className="kitchen-kpi-sub">Standar menu produksi dapur</span>
        </article>

        <article className="kitchen-kpi-card">
          <div className="kitchen-kpi-top">
            <span>Paket Nasi Kotak</span>
            <span className="kpi-ic kpi-ic--warn"><Icon name="rice" size={17} /></span>
          </div>
          <strong className="kitchen-kpi-val">{loading ? '…' : number(counts.nasiCount)}</strong>
          <span className="kitchen-kpi-sub">Varian lauk &amp; kemasan nasi kotak</span>
        </article>

        <article className="kitchen-kpi-card">
          <div className="kitchen-kpi-top">
            <span>Paket Snack Box</span>
            <span className="kpi-ic kpi-ic--ok"><Icon name="cookie" size={17} /></span>
          </div>
          <strong className="kitchen-kpi-val">{loading ? '…' : number(counts.snackCount)}</strong>
          <span className="kitchen-kpi-sub">Varian kue, minuman &amp; kotak snack</span>
        </article>
      </section>

      {/* Filter & Pencarian Cepat */}
      <search className="kitchen-filter-panel" aria-label="Filter rincian paket dapur">
        <div className="kitchen-filter-row">
          <div className="search kitchen-search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari paket, lauk, atau kemasan…"
              aria-label="Cari paket, isi lauk, atau kemasan"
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

          <div className="filter-select-wrap kitchen-pkg-select">
            <select
              className="filter-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter kategori paket"
            >
              <option value="all">Semua Kategori</option>
              <option value="nasi-box">Nasi Kotak</option>
              <option value="snack-box">Snack Box</option>
            </select>
            <span className="filter-select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={16} />
            </span>
          </div>

          <div className="filter-select-wrap kitchen-pkg-select">
            <select
              className="filter-select"
              value={packaging}
              onChange={(e) => setPackaging(e.target.value)}
              aria-label="Filter jenis kemasan"
            >
              <option value="all">Semua Kemasan</option>
              {packagingOptions.map((pack) => (
                <option key={pack} value={pack}>{pack}</option>
              ))}
            </select>
            <span className="filter-select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={16} />
            </span>
          </div>

          {hasFilter && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={resetFilters}
            >
              Atur Ulang
            </button>
          )}
        </div>
      </search>

      {/* State Loading / Error / Empty */}
      {loading && <BlockSkeleton h={340} label="Memuat panduan rincian paket…" />}
      {error && <ErrorState title="Gagal memuat daftar paket" onRetry={reload} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon="box"
          title="Paket tidak ditemukan"
          text="Tidak ada paket yang cocok dengan kata kunci atau filter kemasan yang dipilih."
          action={hasFilter ? { label: 'Atur Ulang Filter', onClick: resetFilters } : undefined}
        />
      )}

      {/* Daftar Paket Dikelompokkan per Kategori */}
      {!loading && !error && grouped.map((group) => (
        <section
          key={group.id}
          className="kitchen-pkg-group"
          aria-labelledby={`pkg-group-${group.id}`}
        >
          <div className="kitchen-section-head">
            <h2 id={`pkg-group-${group.id}`}>
              <Icon name={group.icon} size={19} />
              <span>{group.title}</span>
            </h2>
            <span className="kitchen-porsi-badge">
              <strong>{group.items.length}</strong> Paket
            </span>
          </div>

          <div className="kitchen-pkg-grid">
            {group.items.map((p) => (
              <article key={p.id || p.slug} className="kitchen-pkg-card">
                <div className="kitchen-pkg-card-head">
                  <div>
                    <h3 className="kitchen-pkg-card-title">{p.name}</h3>
                    <span className="kitchen-pkg-card-cat">
                      {p.category === 'nasi-box' ? 'Nasi Kotak' : 'Snack Box'}
                    </span>
                  </div>
                  {p.packaging && (
                    <span className="kitchen-pkg-card-pack" title={`Jenis kemasan: ${p.packaging}`}>
                      <Icon name="box" size={13} />
                      {p.packaging}
                    </span>
                  )}
                </div>

                <div className="kitchen-pkg-card-body">
                  <div className="kitchen-pkg-list-head">
                    <span>Komponen Isi Paket</span>
                    <span className="kitchen-pkg-count">{p.packageItems.length} item</span>
                  </div>
                  {p.packageItems.length > 0 ? (
                    <ul className="kitchen-pkg-checklist" aria-label={`Daftar isi ${p.name}`}>
                      {p.packageItems.map((item, idx) => (
                        <li key={idx}>
                          <span className="kitchen-pkg-check-icon" aria-hidden="true">
                            <Icon name="check" size={12} strokeWidth={2.5} />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="kitchen-detail-no-items">
                      Belum ada rincian komponen untuk paket ini.
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
