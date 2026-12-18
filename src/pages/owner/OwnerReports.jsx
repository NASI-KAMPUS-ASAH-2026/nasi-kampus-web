import { useState } from 'react';
import Icon from '../../components/Icon';
import { BlockSkeleton, ErrorState } from '../../components/States';
import { StatusBadge } from '../../components/ui/Badges';
import { useAsync } from '../../hooks/useAsync';
import {
  getAiSalesReport,
  getOwnerSummary,
  getPurchaseSummary,
  getPurchases,
  PERIODS,
  periodLabel,
  periodShortLabel,
} from '../../services/api';
import { ORDER_STATUSES } from '../../data/orderStatus';
import { categoryLabel } from '../../data/products';
import { formatDateShort, formatDayMonth, number, rupiah, rupiahShort } from '../../utils/format';

export default function OwnerReports() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'purchases' | 'ai-sales'
  const [days, setDays] = useState(30);
  const [aiPeriodType, setAiPeriodType] = useState('monthly');
  const [aiYear, setAiYear] = useState(now.getFullYear());
  const [aiMonth, setAiMonth] = useState(now.getMonth() + 1);

  // Data Laporan Pesanan
  const { data: s, loading: ordersLoading, error: ordersError, reload: reloadOrders } = useAsync(
    () => getOwnerSummary(days),
    [days]
  );

  // Data Laporan Pembelian Bahan
  const { data: pSummary, loading: pLoading, error: pError, reload: reloadPurchases } = useAsync(
    () => getPurchaseSummary(days),
    [days]
  );

  // Seluruh Transaksi Pembelian untuk Laporan
  const { data: allPurchases } = useAsync(
    () => getPurchases({}, { role: 'owner' }),
    []
  );

  // Data AI Sales Reporting (FastAPI)
  const { data: aiReport, loading: aiLoading, error: aiError, reload: reloadAi } = useAsync(
    () => getAiSalesReport({ period_type: aiPeriodType, year: aiYear, month: aiMonth }),
    [aiPeriodType, aiYear, aiMonth]
  );

  const purchaseList = allPurchases || [];
  const inRangePurchases = purchaseList.filter((p) => pSummary && p.purchaseDate >= pSummary.from && p.purchaseDate <= pSummary.to);

  return (
    <div className="owner-page">
      <header className="owner-page-head">
        <div>
          <h1>Laporan Operasional &amp; Keuangan ({periodLabel(days)})</h1>
          <p className="muted">
            Analisis performa penjualan pesanan pelanggan serta rekapitulasi pengeluaran belanja bahan baku aktual.
          </p>
        </div>
        {activeTab !== 'ai-sales' && (
          <div className="owner-period">
            <label htmlFor="owner-reports-period" className="owner-period-label">Periode</label>
            <select
              id="owner-reports-period"
              className="owner-period-select"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              aria-label="Pilih rentang periode laporan"
            >
              {PERIODS.map((p) => (
                <option key={p.id} value={p.days}>{p.label}</option>
              ))}
            </select>
          </div>
        )}
      </header>

      {/* Tab Navigasi Laporan */}
      <div className="chips" style={{ marginBottom: 20 }} role="tablist" aria-label="Pilih jenis laporan">
        <button
          type="button"
          className="chip"
          role="tab"
          aria-selected={activeTab === 'orders'}
          aria-pressed={activeTab === 'orders'}
          onClick={() => setActiveTab('orders')}
          style={{ gap: 6 }}
        >
          <Icon name="list" size={16} /> Laporan Pesanan Pelanggan
        </button>
        <button
          type="button"
          className="chip"
          role="tab"
          aria-selected={activeTab === 'purchases'}
          aria-pressed={activeTab === 'purchases'}
          onClick={() => setActiveTab('purchases')}
          style={{ gap: 6 }}
        >
          <Icon name="receipt" size={16} /> Laporan Pembelian Bahan
        </button>
        <button
          type="button"
          className="chip"
          role="tab"
          aria-selected={activeTab === 'ai-sales'}
          aria-pressed={activeTab === 'ai-sales'}
          onClick={() => setActiveTab('ai-sales')}
          style={{ gap: 6 }}
        >
          <Icon name="sparkle" size={16} /> AI Sales Reporting
        </button>
      </div>

      {/* ================= TAB 1: LAPORAN PESANAN PELANGGAN ================= */}
      {activeTab === 'orders' && (
        <>
          {ordersLoading && <BlockSkeleton h={420} label="Memuat laporan pesanan" />}
          {ordersError && <ErrorState title="Laporan pesanan gagal dimuat" onRetry={reloadOrders} />}

          {!ordersLoading && !ordersError && s && (
            <>
              <section className="report-fin-grid" aria-label="Ringkasan utama laporan pesanan">
                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Total Nilai Pesanan ({periodShortLabel(s.days)})</span>
                      <strong className="fin-val">{rupiah(s.estimatedValue)}</strong>
                    </div>
                    <span className="kpi-ic kpi-ic--orange"><Icon name="wallet" size={18} /></span>
                  </div>
                  <p className="muted">
                    Dari <strong>{number(s.totalOrders - s.cancelled)} pesanan aktif</strong> antara {formatDateShort(s.from)} hingga {formatDateShort(s.to)}.
                  </p>
                </article>

                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Total Porsi &amp; Rata-rata Pesanan</span>
                      <strong className="fin-val">{number(s.totalPortions)} Porsi</strong>
                    </div>
                    <span className="kpi-ic kpi-ic--ok"><Icon name="box" size={18} /></span>
                  </div>
                  <p className="muted">
                    Rata-rata nilai per pesanan aktif mencapai <strong>{rupiah(s.averageValue)}</strong> ({s.cancelled} pesanan dibatalkan).
                  </p>
                </article>
              </section>

              <section className="panel owner-card" aria-labelledby="trend30-title" style={{ marginTop: 20 }}>
                <div className="owner-card-head">
                  <div>
                    <h2 id="trend30-title">Tren Nilai Pesanan &amp; Volume Harian ({periodShortLabel(s.days)})</h2>
                    <p className="muted">Setiap batang menunjukkan total nilai pesanan aktif per tanggal masuk.</p>
                  </div>
                  <span className="muted">Rata-rata / pesanan: <strong>{rupiah(s.averageValue)}</strong></span>
                </div>
                <ReportTrendChart daily={s.daily} />
              </section>

              <div className="owner-two-col" style={{ marginTop: 20 }}>
                <section className="panel owner-card" aria-labelledby="cat-rep-title">
                  <div className="owner-card-head">
                    <div>
                      <h2 id="cat-rep-title">Rincian per Kategori Menu</h2>
                      <p className="muted">Porsi dan komposisi nilai berdasarkan kategori produk.</p>
                    </div>
                  </div>
                  <div className="cat-report-list">
                    {Object.entries(s.byCategory).map(([catId, info]) => {
                      const pctVal = s.estimatedValue ? Math.round((info.value / s.estimatedValue) * 100) : 0;
                      const pctQty = s.totalPortions ? Math.round((info.qty / s.totalPortions) * 100) : 0;
                      return (
                        <div className="cat-report-item" key={catId}>
                          <div className="cat-report-top">
                            <div>
                              <h3>{categoryLabel(catId)}</h3>
                              <span className="muted">{number(info.qty)} porsi ({pctQty}% dari total porsi)</span>
                            </div>
                            <div className="cat-report-val">
                              <strong>{rupiah(info.value)}</strong>
                              <span>{pctVal}% total nilai</span>
                            </div>
                          </div>
                          <div className="bar-track" aria-hidden="true">
                            <div className={`bar-fill ${catId === 'nasi-box' ? 'bar-fill--red' : 'bar-fill--orange'}`} style={{ width: `${pctVal}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <h3 className="subhead">Menu Paling Sering Dipesan</h3>
                  <ul className="top-products">
                    {s.topProducts.map((p, idx) => (
                      <li key={p.productId}>
                        <span className="top-rank">#{idx + 1}</span>
                        <div className="top-info">
                          <strong>{p.name}</strong>
                          <span>{number(p.qty)} porsi</span>
                        </div>
                        <strong>{rupiah(p.value)}</strong>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="panel owner-card" aria-labelledby="st-rep-title">
                  <div className="owner-card-head">
                    <div>
                      <h2 id="st-rep-title">Rekapitulasi Status ({periodShortLabel(s.days)})</h2>
                      <p className="muted">Ringkasan jumlah pesanan menurut tahapan pemrosesan.</p>
                    </div>
                  </div>
                  <div tabIndex={0} role="region" aria-labelledby="st-rep-title" className="table-wrapper">
                    <table className="owner-table">
                      <thead>
                        <tr>
                          <th scope="col">Status</th>
                          <th scope="col">Jumlah Pesanan</th>
                          <th scope="col">Proporsi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ORDER_STATUSES.map((st) => {
                          const cnt = s.byStatus[st.id] || 0;
                          const pct = s.totalOrders ? Math.round((cnt / s.totalOrders) * 100) : 0;
                          return (
                            <tr key={st.id}>
                              <th scope="row"><StatusBadge status={st.id} size="sm" /></th>
                              <td data-label="Jumlah Pesanan"><strong>{cnt}</strong> pesanan</td>
                              <td data-label="Proporsi">{pct}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </>
          )}
        </>
      )}

      {/* ================= TAB 2: LAPORAN PEMBELIAN BAHAN BAKU ================= */}
      {activeTab === 'purchases' && (
        <>
          {pLoading && <BlockSkeleton h={420} label="Memuat laporan pembelian bahan" />}
          {pError && <ErrorState title="Laporan pembelian gagal dimuat" onRetry={reloadPurchases} />}

          {!pLoading && !pError && pSummary && (
            <>
              {/* Ringkasan Finansial Pembelian Bahan */}
              <section className="report-fin-grid" aria-label="Ringkasan pengeluaran pembelian bahan">
                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Total Belanja Bahan ({periodShortLabel(pSummary.days)})</span>
                      <strong className="fin-val" style={{ color: 'var(--brand-red)' }}>
                        {rupiah(pSummary.totalSpent)}
                      </strong>
                    </div>
                    <span className="kpi-ic kpi-ic--red"><Icon name="receipt" size={18} /></span>
                  </div>
                  <p className="muted">
                    Total pengeluaran riil dari <strong>{pSummary.txCount} transaksi pembelian</strong> antara {formatDateShort(pSummary.from)} hingga {formatDateShort(pSummary.to)}.
                  </p>
                </article>

                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Rata-rata Nilai per Transaksi Belanja</span>
                      <strong className="fin-val">
                        {pSummary.txCount ? rupiah(Math.round(pSummary.totalSpent / pSummary.txCount)) : 'Rp 0'}
                      </strong>
                    </div>
                    <span className="kpi-ic kpi-ic--ok"><Icon name="wallet" size={18} /></span>
                  </div>
                  <p className="muted">
                    Meliputi pengadaan bahan pokok, protein, bumbu sayur, snack, dan kemasan catering.
                  </p>
                </article>
              </section>

              {/* Catatan Transparansi Akuntansi & Laba Bersih */}
              <div
                style={{
                  marginTop: 18,
                  padding: '14px 18px',
                  borderRadius: 8,
                  background: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-border)',
                  fontSize: '0.86rem',
                  lineHeight: 1.5,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <span className="kpi-ic kpi-ic--warn" style={{ width: 28, height: 28, borderRadius: 6, flexShrink: 0 }}>
                  <Icon name="info" size={16} />
                </span>
                <div>
                  <strong>Ketentuan Pelaporan Finansial:</strong>
                  <p className="muted" style={{ margin: '4px 0 0 0' }}>
                    Data laporan di bawah merupakan data transaksi pengadaan aktual dari sistem. Selisih antara nilai pesanan pelanggan dan total pembelian bahan <em>tidak diperhitungkan sebagai laba bersih</em>, karena sistem belum mencatat pemakaian fisik bahan per hidangan dan belum memasukkan seluruh komponen biaya operasional (seperti gaji tim, biaya gas/listrik, sewa outlet, dan logistik).
                  </p>
                </div>
              </div>

              {/* Rincian Pengeluaran Berdasarkan Kategori Bahan & Top Bahan */}
              <div className="owner-two-col" style={{ marginTop: 20 }}>
                {/* 1. Pengeluaran Berdasarkan Kategori Bahan */}
                <section className="panel owner-card" aria-labelledby="cat-purchase-title">
                  <div className="owner-card-head">
                    <div>
                      <h2 id="cat-purchase-title">Pengeluaran Berdasarkan Kategori Bahan</h2>
                      <p className="muted">Komposisi biaya belanja bahan baku menurut 7 kategori utama.</p>
                    </div>
                  </div>

                  <div className="cat-report-list">
                    {Object.entries(pSummary.byCategory).map(([catName, info]) => {
                      const pct = pSummary.totalSpent ? Math.round((info.amount / pSummary.totalSpent) * 100) : 0;
                      return (
                        <div className="cat-report-item" key={catName}>
                          <div className="cat-report-top">
                            <div>
                              <h3>{catName}</h3>
                              <span className="muted">{info.count} unit kuantitas dibeli</span>
                            </div>
                            <div className="cat-report-val">
                              <strong>{rupiah(info.amount)}</strong>
                              <span>{pct}% dari total belanja</span>
                            </div>
                          </div>
                          <div className="bar-track" aria-hidden="true">
                            <div
                              className="bar-fill bar-fill--red"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 2. Top 5 Bahan dengan Pengeluaran Terbanyak */}
                <section className="panel owner-card" aria-labelledby="top-ing-title">
                  <div className="owner-card-head">
                    <div>
                      <h2 id="top-ing-title">5 Bahan dengan Belanja Terbesar</h2>
                      <p className="muted">Bahan baku dengan alokasi biaya pengadaan tertinggi dalam periode ini.</p>
                    </div>
                  </div>

                  {pSummary.topIngredients.length === 0 ? (
                    <p className="muted" style={{ padding: '20px 0', textAlign: 'center' }}>
                      Belum ada data pembelian pada periode ini.
                    </p>
                  ) : (
                    <ul className="top-products">
                      {pSummary.topIngredients.map((ing, idx) => (
                        <li key={ing.id}>
                          <span className="top-rank">#{idx + 1}</span>
                          <div className="top-info">
                            <strong>{ing.name}</strong>
                            <span>{ing.qty} {ing.unit} · {ing.category}</span>
                          </div>
                          <strong style={{ color: 'var(--brand-red)' }}>{rupiah(ing.amount)}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Riwayat Transaksi Aktual Periode Ini */}
              <section className="panel owner-card" style={{ marginTop: 20 }} aria-labelledby="tx-history-rep-title">
                <div className="owner-card-head">
                  <div>
                    <h2 id="tx-history-rep-title">Daftar Transaksi Pembelian ({inRangePurchases.length} Transaksi)</h2>
                    <p className="muted">Seluruh transaksi aktual yang dicatat oleh Owner maupun Tim Dapur.</p>
                  </div>
                </div>

                <div tabIndex={0} role="region" aria-labelledby="tx-history-rep-title" className="table-wrapper">
                  <table className="owner-table">
                    <thead>
                      <tr>
                        <th scope="col" style={{ width: 140 }}>Kode</th>
                        <th scope="col">Tanggal Beli</th>
                        <th scope="col">Toko / Pemasok</th>
                        <th scope="col" style={{ textAlign: 'center' }}>Jumlah Jenis Bahan</th>
                        <th scope="col" style={{ textAlign: 'right' }}>Total Pembelian</th>
                        <th scope="col">Pencatat Transaksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inRangePurchases.map((p) => {
                        const isOwner = p.createdBy?.role === 'owner';
                        return (
                          <tr key={p.id}>
                            <th scope="row" style={{ fontFamily: 'monospace', fontWeight: 600 }}>{p.id}</th>
                            <td data-label="Tanggal Beli">{formatDateShort(p.purchaseDate)}</td>
                            <td data-label="Toko / Pemasok"><strong>{p.supplier}</strong></td>
                            <td data-label="Jumlah Jenis Bahan" style={{ textAlign: 'center' }}>
                              <span className="badge badge--neutral" style={{ fontSize: '0.74rem' }}>
                                {(p.items || []).length} Item
                              </span>
                            </td>
                            <td data-label="Total Pembelian" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand-red)' }}>
                              {rupiah(p.total)}
                            </td>
                            <td data-label="Pencatat Transaksi">
                              <div className="mobile-card-inline-val" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span className={`badge ${isOwner ? 'badge--info' : 'badge--warning'}`} style={{ fontSize: '0.72rem' }}>
                                  {isOwner ? 'Owner / Admin' : 'Tim Dapur'}
                                </span>
                                <span style={{ fontSize: '0.84rem' }}>{p.createdBy?.name}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {/* ================= TAB 3: AI SALES REPORTING ================= */}
      {activeTab === 'ai-sales' && (
        <>
          <section className="panel" style={{ padding: 16, marginBottom: 20 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
                <div>
                  <label htmlFor="ai-sales-period-type" className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Jenis Periode</label>
                  <select
                    id="ai-sales-period-type"
                    className="owner-period-select owner-period-select--compact"
                    value={aiPeriodType}
                    onChange={(e) => setAiPeriodType(e.target.value)}
                  >
                    <option value="monthly">Bulanan</option>
                    <option value="yearly">Tahunan</option>
                  </select>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Tahun</label>
                  <input
                    type="number"
                    min={2020}
                    max={2100}
                    className="form-control"
                    value={aiYear}
                    onChange={(e) => setAiYear(parseInt(e.target.value, 10) || now.getFullYear())}
                    style={{ width: 100, padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}
                  />
                </div>

                {aiPeriodType === 'monthly' && (
                  <div>
                    <label className="form-label" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>Bulan</label>
                    <select
                      className="form-control"
                      value={aiMonth}
                      onChange={(e) => setAiMonth(parseInt(e.target.value, 10) || 1)}
                      style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}
                    >
                      {['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map((mName, idx) => (
                        <option key={idx + 1} value={idx + 1}>{mName}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button type="button" className="btn btn-outline btn-sm" onClick={reloadAi}>
                Muat Ulang Analisis
              </button>
            </div>
          </section>

          {aiLoading && <BlockSkeleton h={360} label="Menganalisis penjualan dengan AI Sales Reporting" />}
          {aiError && <ErrorState title="Gagal memuat AI Sales Reporting" message={aiError.message} onRetry={reloadAi} />}

          {!aiLoading && !aiError && aiReport && (
            <>
              <section className="report-fin-grid" aria-label="Ringkasan AI Sales Reporting">
                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Total Nilai Penjualan ({aiReport.period})</span>
                      <strong className="fin-val">{rupiah(aiReport.summary?.total_revenue || 0)}</strong>
                    </div>
                    <span className="kpi-ic kpi-ic--orange"><Icon name="wallet" size={18} /></span>
                  </div>
                  <p className="fin-sub">
                    {aiReport.comparison?.growth?.revenue != null
                      ? `${aiReport.comparison.growth.revenue >= 0 ? '+' : ''}${aiReport.comparison.growth.revenue}% vs ${aiReport.comparison.previous_period}`
                      : `Periode pembanding: ${aiReport.comparison?.previous_period || '-'}`}
                  </p>
                </article>

                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Pesanan Selesai</span>
                      <strong className="fin-val">{number(aiReport.summary?.total_orders || 0)}</strong>
                    </div>
                    <span className="kpi-ic kpi-ic--ok"><Icon name="check" size={18} /></span>
                  </div>
                  <p className="fin-sub">
                    {aiReport.comparison?.growth?.orders != null
                      ? `${aiReport.comparison.growth.orders >= 0 ? '+' : ''}${aiReport.comparison.growth.orders}% vs ${aiReport.comparison.previous_period}`
                      : `Periode pembanding: ${aiReport.comparison?.previous_period || '-'}`}
                  </p>
                </article>

                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Total Produk Terjual</span>
                      <strong className="fin-val">{number(aiReport.summary?.total_products_sold || 0)} porsi</strong>
                    </div>
                    <span className="kpi-ic kpi-ic--warn"><Icon name="rice" size={18} /></span>
                  </div>
                  <p className="fin-sub">
                    {aiReport.comparison?.growth?.products != null
                      ? `${aiReport.comparison.growth.products >= 0 ? '+' : ''}${aiReport.comparison.growth.products}% vs ${aiReport.comparison.previous_period}`
                      : `Periode pembanding: ${aiReport.comparison?.previous_period || '-'}`}
                  </p>
                </article>

                <article className="panel fin-card">
                  <div className="fin-head">
                    <div>
                      <span className="fin-label">Pesanan Dibatalkan</span>
                      <strong className="fin-val">{number(aiReport.summary?.canceled_orders || 0)}</strong>
                    </div>
                    <span className="kpi-ic kpi-ic--err"><Icon name="close" size={18} /></span>
                  </div>
                  <p className="fin-sub">
                    Sebelumnya: {number(aiReport.comparison?.previous?.canceled_orders || 0)} pesanan
                  </p>
                </article>
              </section>

              <div className="owner-report-grid" style={{ marginTop: 20 }}>
                <section className="panel owner-card">
                  <div className="owner-card-head">
                    <div>
                      <h2>Business Insights</h2>
                      <span className="muted">Perbandingan {aiReport.comparison?.current_period} vs {aiReport.comparison?.previous_period}</span>
                    </div>
                  </div>
                  {aiReport.business_insights?.conclusion && (
                    <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', marginBottom: 14, fontWeight: 600 }}>
                      {aiReport.business_insights.conclusion}
                    </div>
                  )}
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
                    {aiReport.business_insights?.details && Object.values(aiReport.business_insights.details).map((text, idx) => (
                      <li key={idx}>{text}</li>
                    ))}
                  </ul>
                </section>

                <section className="panel owner-card">
                  <div className="owner-card-head">
                    <div>
                      <h2>Business Recommendations</h2>
                      <span className="muted">Rekomendasi otomatis berbasis performa penjualan</span>
                    </div>
                  </div>
                  {Array.isArray(aiReport.business_recommendations) && aiReport.business_recommendations.length > 0 ? (
                    <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem' }}>
                      {aiReport.business_recommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ol>
                  ) : (
                    <p className="muted">Belum ada rekomendasi untuk periode ini.</p>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function ReportTrendChart({ daily }) {
  const maxVal = Math.max(1, ...daily.map((d) => d.value));
  return (
    <div className="chart-wrap chart-wrap--scroll">
      <div className={`bar-chart ${daily.length > 10 ? 'bar-chart--dense' : ''}`}
        role="img" aria-label={`Grafik tren pesanan selama ${daily.length} hari`}>
        {daily.map((d) => {
          const h = Math.max(5, Math.round((d.value / maxVal) * 100));
          return (
            <div className="bar-col" key={d.date} title={`${formatDayMonth(d.date)}: ${d.orders} pesanan · ${rupiah(d.value)}`}>
              <span className="bar-top-val">{d.orders > 0 ? rupiahShort(d.value) : ''}</span>
              <div className="bar-col-track">
                <div className="bar-col-fill" style={{ height: `${d.orders ? h : 3}%` }} />
              </div>
              <span className="bar-col-label">{formatDayMonth(d.date)}</span>
              <small className="bar-col-sub">{d.orders}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}
