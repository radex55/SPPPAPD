import { useMemo, useState } from 'react'
import { MdOpenInNew, MdSearch } from 'react-icons/md'
import { statuses, statusTone } from '@app/helpers/ui.js'
import './Tables.css'

const PAGE_SIZES = [5, 10, 25, 50, 100]

function DataTableControls({ search, onSearch, pageSize, onPageSize }) {
  return <div className="data-table-controls">
    {onSearch && <label className="data-table-search"><span>Cari</span><span className="data-table-search-field"><MdSearch aria-hidden="true" /><input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cari data…" /></span></label>}
    <label className="data-table-size"><span>Baris per halaman</span><select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))}>{PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
  </div>
}

function DataTablePagination({ total, page, pageSize, onPageChange }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.min(page, pageCount)
  const first = total ? (currentPage - 1) * pageSize + 1 : 0
  const last = Math.min(currentPage * pageSize, total)
  return <div className="data-table-pagination">
    <span>Menampilkan {first}–{last} dari {total}</span>
    <div className="data-table-page-buttons"><button type="button" className="button secondary" aria-label="Halaman sebelumnya" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>Sebelumnya</button><span>Halaman {currentPage} dari {pageCount}</span><button type="button" className="button secondary" aria-label="Halaman berikutnya" disabled={currentPage >= pageCount} onClick={() => onPageChange(currentPage + 1)}>Berikutnya</button></div>
  </div>
}

function filterItems(items, search, fields) {
  const term = search.trim().toLocaleLowerCase()
  if (!term) return items
  return items.filter((item) => fields(item).filter((value) => value !== undefined && value !== null).join(' ').toLocaleLowerCase().includes(term))
}

export function Stat({ label: title, value, icon: Icon, tone }) {
  return <div className="stat-card"><div><span className="stat-label">{title}</span><strong>{value}</strong><small>Data sesuai akses akun</small></div><span className={`stat-icon ${tone}`}><Icon aria-hidden="true" /></span></div>
}

export function RequestTable({ requests, loading, open, compact = false }) {
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(requests.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleItems = compact ? requests : requests.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  return <section className="panel table-panel"><div className="panel-heading"><div><h2>Daftar permintaan</h2><p>Perubahan terbaru pada sistem</p></div><span className="live-indicator"><i /> TERBARU</span></div>
    {!compact && <DataTableControls pageSize={pageSize} onPageSize={(size) => { setPageSize(size); setPage(1) }} />}
    {loading ? <div className="empty-state"><div className="spinner" />Memuat data…</div> : !requests.length ? <div className="empty-state"><span className="empty-icon">▤</span><b>Belum ada data</b><p>Tidak ada permintaan yang cocok atau Anda belum memiliki data.</p></div> : <div className="table-scroll"><table><thead><tr><th>PERMINTAAN</th><th>PERANGKAT DAERAH</th><th>STATUS</th><th>PRIORITAS</th><th>TANGGAL</th><th /></tr></thead><tbody>{visibleItems.map((item) => <tr key={item.id} onClick={() => open(item)} className="clickable-row"><td data-label="Permintaan"><div className="request-cell"><b>{item.judul || '(Tanpa judul)'}</b><small>{item.nomor || `#${item.id}`} · {item.jenis || '—'}</small></div></td><td data-label="Perangkat daerah">{item.perangkat_daerah?.nama || '—'}</td><td data-label="Status"><span className={`status-badge ${statusTone[item.status] || 'muted'}`}><i />{item.status_label || statuses[item.status] || item.status}</span></td><td data-label="Prioritas"><span className={`priority ${item.prioritas || 'none'}`}>{item.prioritas || '—'}</span></td><td data-label="Tanggal">{item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID') : '—'}</td><td data-label="Detail"><button className="icon-button row-open" onClick={(event) => { event.stopPropagation(); open(item) }} aria-label="Buka detail"><MdOpenInNew aria-hidden="true" /></button></td></tr>)}</tbody></table></div>}
    {!compact && !loading && <DataTablePagination total={requests.length} page={currentPage} pageSize={pageSize} onPageChange={setPage} />}
    <div className="panel-foot">Menampilkan {visibleItems.length} dari {requests.length} permintaan <span>Diperbarui sesuai akses Anda</span></div>
  </section>
}

export function UserTable({ items, loading, edit, change }) {
  const [search, setSearch] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const filteredItems = useMemo(() => filterItems(items, search, (item) => [item.nama, item.username, item.email, item.perangkat_daerah?.nama, ...(item.roles || [])]), [items, search])
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  if (loading) return <div className="panel empty-state"><div className="spinner" />Memuat pengguna…</div>
  if (!items.length) return <div className="panel empty-state">Belum ada pengguna.</div>
  return <section className="panel table-panel"><DataTableControls search={search} onSearch={(value) => { setSearch(value); setPage(1) }} pageSize={pageSize} onPageSize={(size) => { setPageSize(size); setPage(1) }} /><div className="table-scroll"><table><thead><tr><th>PENGGUNA</th><th>PERANGKAT DAERAH</th><th>ROLE</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody>{visibleItems.length ? visibleItems.map((item) => <tr key={item.id}><td data-label="Pengguna"><b>{item.nama}</b><small className="table-sub">@{item.username} · {item.email}</small></td><td data-label="Perangkat daerah">{item.perangkat_daerah?.nama || '—'}</td><td data-label="Role">{item.roles?.[0] || '—'}</td><td data-label="Status"><span className={`status-badge ${item.is_active ? 'green' : 'red'}`}><i />{item.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td data-label="Aksi"><div className="row-actions"><button className="text-button" onClick={() => edit(item)}>Ubah</button><button className="text-button" onClick={() => change(item, 'role')}>Role</button><button className="text-button" onClick={() => change(item, 'password')}>Reset sandi</button><button className="text-button" onClick={() => change(item, 'status')}>{item.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button><button className="text-button danger-text" onClick={() => change(item, 'delete')}>Hapus</button></div></td></tr>) : <tr><td className="data-table-empty" colSpan={5}>Tidak ada pengguna yang cocok.</td></tr>}</tbody></table></div><DataTablePagination total={filteredItems.length} page={currentPage} pageSize={pageSize} onPageChange={setPage} /></section>
}

export function DepartmentTable({ items, loading, edit, remove }) {
  const [search, setSearch] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const filteredItems = useMemo(() => filterItems(items, search, (item) => [item.nama, item.kode, item.jenis]), [items, search])
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  if (loading) return <div className="panel empty-state"><div className="spinner" />Memuat perangkat daerah…</div>
  if (!items.length) return <div className="panel empty-state">Belum ada perangkat daerah.</div>
  return <section className="panel table-panel"><DataTableControls search={search} onSearch={(value) => { setSearch(value); setPage(1) }} pageSize={pageSize} onPageSize={(size) => { setPageSize(size); setPage(1) }} /><div className="table-scroll"><table><thead><tr><th>NAMA ORGANISASI</th><th>KODE</th><th>JENIS</th><th>PENGGUNA</th><th>PERMINTAAN</th><th>AKSI</th></tr></thead><tbody>{visibleItems.length ? visibleItems.map((item) => <tr key={item.id}><td data-label="Nama organisasi">{item.nama}</td><td data-label="Kode"><code>{item.kode}</code></td><td data-label="Jenis">{item.jenis}</td><td data-label="Pengguna">{item.users_count ?? '—'}</td><td data-label="Permintaan">{item.permintaan_count ?? '—'}</td><td data-label="Aksi"><div className="row-actions"><button className="text-button" onClick={() => edit(item)}>Ubah</button><button className="text-button danger-text" onClick={() => remove(item)}>Hapus</button></div></td></tr>) : <tr><td className="data-table-empty" colSpan={6}>Tidak ada perangkat daerah yang cocok.</td></tr>}</tbody></table></div><DataTablePagination total={filteredItems.length} page={currentPage} pageSize={pageSize} onPageChange={setPage} /></section>
}
