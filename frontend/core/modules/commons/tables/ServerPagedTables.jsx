import { useEffect, useRef, useState } from 'react'
import { MdOpenInNew } from 'react-icons/md'
import { statuses, statusTone } from '@app/helpers/ui.js'
import './Tables.css'

const PAGE_SIZES = [5, 10, 25, 50, 100]

function DataTableControls({ search = '', onSearch, pageSize, onPageSize, filter, onFilterChange }) {
  const [searchDraft, setSearchDraft] = useState(search)
  const searchTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(searchTimer.current), [])

  function handleSearchChange(value) {
    setSearchDraft(value)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => onSearch?.(value), 350)
  }

  return <div className="data-table-controls">
    <div className="data-table-leading-controls">
      <label className="data-table-size"><span>Baris per halaman</span><select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))}>{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
      {typeof onFilterChange === 'function' && <label className="data-table-size"><span>Status</span><select value={filter} onChange={(event) => onFilterChange(event.target.value)}><option value="">Semua status</option>{Object.entries(statuses).map(([key, title]) => <option value={key} key={key}>{title}</option>)}</select></label>}
    </div>
    {typeof onSearch === 'function' && <input className="data-table-search-input" type="search" value={searchDraft} onChange={(event) => handleSearchChange(event.target.value)} placeholder="Cari data…" aria-label="Cari data" />}
  </div>
}

function DataTablePagination({ total, page, pageSize, onPageChange }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.max(1, Math.min(page, pageCount))
  const first = total ? (currentPage - 1) * pageSize + 1 : 0
  const last = Math.min(currentPage * pageSize, total)
  const firstButton = Math.max(1, Math.min(currentPage - 2, pageCount - 4))
  const pages = Array.from({ length: Math.min(5, pageCount) }, (_, index) => firstButton + index)
  return <div className="data-table-pagination">
    <span className="data-table-info">Menampilkan {first}–{last} dari {total}</span>
    <nav className="data-table-page-buttons" aria-label="Navigasi halaman tabel">
      <button type="button" className="button secondary" aria-label="Halaman sebelumnya" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>Sebelumnya</button>
      {pages.map((number) => <button type="button" key={number} className={`button secondary data-table-page-number ${number === currentPage ? 'active' : ''}`} aria-label={`Halaman ${number}`} aria-current={number === currentPage ? 'page' : undefined} onClick={() => onPageChange(number)}>{number}</button>)}
      <button type="button" className="button secondary" aria-label="Halaman berikutnya" disabled={currentPage >= pageCount} onClick={() => onPageChange(currentPage + 1)}>Berikutnya</button>
    </nav>
  </div>
}
export function Stat({ label: title, value, icon: Icon, tone }) {
  return <div className="stat-card"><div><span className="stat-label">{title}</span><strong>{value}</strong><small>Data sesuai akses akun</small></div><span className={`stat-icon ${tone}`}><Icon aria-hidden="true" /></span></div>
}

export function RequestTable({ requests, loading, open, compact = false, total, page = 1, pageSize = 25, onPageChange = () => {}, onPageSize = () => {}, search = '', onSearch, filter = '', onFilterChange }) {
  const resultTotal = total ?? requests.length
  const visibleItems = requests
  return <section className="panel table-panel"><div className="panel-heading"><div><h2>Daftar permintaan</h2><p>Perubahan terbaru pada sistem</p></div><span className="live-indicator"><i /> TERBARU</span></div>
    {!compact && <DataTableControls search={search} onSearch={onSearch} filter={filter} onFilterChange={onFilterChange} pageSize={pageSize} onPageSize={onPageSize} />}
    {loading ? <div className="empty-state"><div className="spinner" />Memuat data…</div> : !requests.length ? <div className="empty-state"><span className="empty-icon">▤</span><b>Belum ada data</b><p>Tidak ada permintaan yang cocok atau Anda belum memiliki data.</p></div> : <div className="table-scroll"><table><thead><tr><th>PERMINTAAN</th><th>PERANGKAT DAERAH</th><th>STATUS</th><th>PRIORITAS</th><th>TANGGAL</th><th /></tr></thead><tbody>{visibleItems.map((item) => <tr key={item.id} onClick={() => open(item)} className="clickable-row"><td data-label="Permintaan"><div className="request-cell"><b>{item.judul || '(Tanpa judul)'}</b><small>{item.nomor || `#${item.id}`} · {item.jenis || '—'}</small></div></td><td data-label="Perangkat daerah">{item.perangkat_daerah?.nama || '—'}</td><td data-label="Status"><span className={`status-badge ${statusTone[item.status] || 'muted'}`}><i />{item.status_label || statuses[item.status] || item.status}</span></td><td data-label="Prioritas"><span className={`priority ${item.prioritas || 'none'}`}>{item.prioritas || '—'}</span></td><td data-label="Tanggal">{item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID') : '—'}</td><td data-label="Detail"><button className="icon-button row-open" onClick={(event) => { event.stopPropagation(); open(item) }} aria-label="Buka detail"><MdOpenInNew aria-hidden="true" /></button></td></tr>)}</tbody></table></div>}
    {!compact && !loading && <DataTablePagination total={resultTotal} page={page} pageSize={pageSize} onPageChange={onPageChange} />}
  </section>
}

export function UserTable({ items, loading, edit, change, search = '', onSearch, total, page, pageSize, onPageChange, onPageSize }) {
  const isEmpty = !total && !search
  return <section className="panel table-panel">
    <DataTableControls search={search} onSearch={onSearch} pageSize={pageSize} onPageSize={onPageSize} />
    {loading ? <div className="empty-state"><div className="spinner" />Memuat pengguna…</div> : isEmpty ? <div className="empty-state">Belum ada pengguna.</div> : <div className="table-scroll"><table><thead><tr><th>PENGGUNA</th><th>PERANGKAT DAERAH</th><th>ROLE</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody>{items.length ? items.map((item) => <tr key={item.id}><td data-label="Pengguna"><b>{item.nama}</b><small className="table-sub">@{item.username} · {item.email}</small></td><td data-label="Perangkat daerah">{item.perangkat_daerah?.nama || '—'}</td><td data-label="Role">{item.roles?.[0] || '—'}</td><td data-label="Status"><span className={`status-badge ${item.is_active ? 'green' : 'red'}`}><i />{item.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td data-label="Aksi"><div className="row-actions"><button className="text-button" onClick={() => edit(item)}>Ubah</button><button className="text-button" onClick={() => change(item, 'role')}>Role</button><button className="text-button" onClick={() => change(item, 'password')}>Reset sandi</button><button className="text-button" onClick={() => change(item, 'status')}>{item.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button><button className="text-button danger-text" onClick={() => change(item, 'delete')}>Hapus</button></div></td></tr>) : <tr><td className="data-table-empty" colSpan={5}>Tidak ada pengguna yang cocok.</td></tr>}</tbody></table></div>}
    {!loading && !isEmpty && <DataTablePagination total={total} page={page} pageSize={pageSize} onPageChange={onPageChange} />}
  </section>
}

export function DepartmentTable({ items, loading, edit, remove, search = '', onSearch, total, page, pageSize, onPageChange, onPageSize }) {
  const isEmpty = !total && !search
  return <section className="panel table-panel">
    <DataTableControls search={search} onSearch={onSearch} pageSize={pageSize} onPageSize={onPageSize} />
    {loading ? <div className="empty-state"><div className="spinner" />Memuat perangkat daerah…</div> : isEmpty ? <div className="empty-state">Belum ada perangkat daerah.</div> : <div className="table-scroll"><table><thead><tr><th>NAMA ORGANISASI</th><th>KODE</th><th>JENIS</th><th>PENGGUNA</th><th>PERMINTAAN</th><th>AKSI</th></tr></thead><tbody>{items.length ? items.map((item) => <tr key={item.id}><td data-label="Nama organisasi">{item.nama}</td><td data-label="Kode"><code>{item.kode}</code></td><td data-label="Jenis">{item.jenis}</td><td data-label="Pengguna">{item.users_count ?? '—'}</td><td data-label="Permintaan">{item.permintaan_count ?? '—'}</td><td data-label="Aksi"><div className="row-actions"><button className="text-button" onClick={() => edit(item)}>Ubah</button><button className="text-button danger-text" onClick={() => remove(item)}>Hapus</button></div></td></tr>) : <tr><td className="data-table-empty" colSpan={6}>Tidak ada perangkat daerah yang cocok.</td></tr>}</tbody></table></div>}
    {!loading && !isEmpty && <DataTablePagination total={total} page={page} pageSize={pageSize} onPageChange={onPageChange} />}
  </section>
}
