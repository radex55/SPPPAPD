import { useCallback, useEffect, useMemo, useState } from 'react'
import { MdAccountCircle, MdAdd, MdArrowBack, MdArrowForward, MdAssignment, MdBuild, MdBusiness, MdCheckCircle, MdClose, MdDashboard, MdHourglassEmpty, MdLogout, MdOpenInNew, MdPeople, MdRefresh, MdSearch, MdShield } from 'react-icons/md'
import { api, APIError, getLoginErrorDisplay, setCsrfToken, setSessionExpiredHandler } from './api.js'
import { getOrCreateDeviceId, getDeviceName, isDeviceId } from './device.js'
import './AdminApp.css'

const statuses = { draft: 'Draft', diajukan: 'Diajukan', diverifikasi: 'Diverifikasi', ditolak: 'Ditolak', disetujui: 'Disetujui', dikerjakan: 'Dikerjakan', selesai: 'Selesai' }
const statusTone = { draft: 'muted', diajukan: 'blue', diverifikasi: 'violet', ditolak: 'red', disetujui: 'amber', dikerjakan: 'cyan', selesai: 'green' }
const roleLabel = { admin: 'Administrator', developer: 'Developer', operator: 'Operator' }
const roleOf = (user) => (user?.roles?.[0] || '').toLowerCase()
const unwrap = (r) => r?.data ?? r
const listOf = (r) => { const d = unwrap(r); return Array.isArray(d) ? d : Array.isArray(d?.items) ? d.items : [] }
const label = (key) => ({ judul: 'Judul', jenis: 'Jenis permintaan', deskripsi: 'Deskripsi', target_tanggal: 'Target tanggal', catatan: 'Catatan', prioritas: 'Prioritas', developer_id: 'Developer', nama: 'Nama lengkap', username: 'Username', email: 'Email', password: 'Password', password_confirmation: 'Konfirmasi password', role: 'Role', perangkat_daerah_id: 'Perangkat daerah', kode: 'Kode' }[key] || key.replaceAll('_', ' '))

function ErrorSummary({ error }) {
  if (!error) return null
  const fields = Object.entries(error.errors || {})
  return <div className="alert alert-error" role="alert"><b>{error.message}</b>{fields.length > 0 && <ul>{fields.flatMap(([field, messages]) => (Array.isArray(messages) ? messages : [messages]).map((message, i) => <li key={`${field}-${i}`}><strong>{label(field)}:</strong> {message}</li>))}</ul>}</div>
}
function Toast({ toast, close }) { return toast && <div className={`toast ${toast.type || 'success'}`} role="status">{toast.message}<button aria-label="Tutup" onClick={close}><MdClose aria-hidden="true" /></button></div> }
function Field({ spec, value, change, error, autoFocus }) {
  const id = `field-${spec.name}`, shared = { id, name: spec.name, required: spec.required, autoFocus, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined }
  const changed = (e) => change(spec.name, e.target.value)
  return <label className="form-field" htmlFor={id}>{spec.label || label(spec.name)}{spec.type === 'textarea' ? <textarea {...shared} rows={4} value={value ?? ''} onChange={changed} /> : spec.options ? <select {...shared} value={value ?? ''} onChange={changed}><option value="">Pilih {label(spec.name).toLowerCase()}</option>{spec.options.map((opt) => typeof opt === 'string' ? <option key={opt} value={opt}>{opt}</option> : <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select> : <input {...shared} type={spec.type || 'text'} value={spec.type === 'file' ? undefined : value ?? ''} onChange={spec.type === 'file' ? (e) => change(spec.name, Array.from(e.target.files || [])) : changed} accept={spec.accept} multiple={spec.multiple} />}{error && <span id={`${id}-error`} className="field-error">{error}</span>}{spec.hint && <span className="field-hint">{spec.hint}</span>}</label>
}
function Modal({ title, fields, initial = {}, onSubmit, onClose, submitLabel = 'Simpan' }) {
  const [values, setValues] = useState(initial), [error, setError] = useState(null), [busy, setBusy] = useState(false)
  useEffect(() => { const first = Object.keys(error?.errors || {})[0]; if (first) document.getElementById(`field-${first}`)?.focus() }, [error])
  const change = (key, value) => { setValues((v) => ({ ...v, [key]: value })); if (error?.errors?.[key]) setError(new APIError(error.message, { ...error, errors: Object.fromEntries(Object.entries(error.errors).filter(([k]) => k !== key)) })) }
  async function submit(e) { e.preventDefault(); setBusy(true); setError(null); try { await onSubmit(values); onClose() } catch (e2) { setError(e2) } finally { setBusy(false) } }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-head"><div><p className="eyebrow">FORMULIR</p><h2 id="modal-title">{title}</h2></div><button className="icon-button" aria-label="Tutup" onClick={onClose}><MdClose aria-hidden="true" /></button></header><form className="stack-form" onSubmit={submit}><ErrorSummary error={error} />{fields.map((f, i) => <Field key={f.name} spec={f} value={values[f.name]} change={change} error={error?.errors?.[f.name]?.join(' ')} autoFocus={!i} />)}<div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Batal</button><button className="button primary" disabled={busy}>{busy ? 'Menyimpan…' : submitLabel}</button></div></form></section></div>
}
function RequestModal({ item, onSubmit, onClose }) {
  const [values, setValues] = useState(item ? { judul: item.judul, jenis: item.jenis, deskripsi: item.deskripsi, target_tanggal: item.target_tanggal } : {}), [files, setFiles] = useState([]), [removeIds, setRemoveIds] = useState([]), [error, setError] = useState(null), [busy, setBusy] = useState(false)
  useEffect(() => { const first = Object.keys(error?.errors || {})[0]; if (first) document.getElementById(`field-${first}`)?.focus() }, [error])
  const change = (key, value) => setValues((v) => ({ ...v, [key]: value }))
  async function submit(e) { e.preventDefault(); if (files.length > 10) { setError(new APIError('Maksimal 10 lampiran.')); return }; if (files.some((f) => f.size > 2 * 1024 * 1024)) { setError(new APIError('Setiap lampiran maksimal 2 MB.')); return }; setBusy(true); const body = new FormData(); ['judul', 'jenis', 'deskripsi', 'target_tanggal'].forEach((key) => body.append(key, values[key] || '')); files.forEach((file, i) => body.append(`lampiran[${i}]`, file)); removeIds.forEach((id, i) => body.append(`hapus_lampiran_ids[${i}]`, String(id))); try { await onSubmit(body); onClose() } catch (e2) { setError(e2) } finally { setBusy(false) } }
  const specs = [{ name: 'judul', required: true }, { name: 'jenis', required: true, options: ['pengembangan', 'perbaikan', 'integrasi', 'lainnya'] }, { name: 'deskripsi', type: 'textarea', required: true }, { name: 'target_tanggal', type: 'date' }]
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal wide" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-head"><div><p className="eyebrow">OPERATOR</p><h2 id="modal-title">{item ? 'Ubah permintaan' : 'Buat permintaan baru'}</h2></div><button className="icon-button" aria-label="Tutup" onClick={onClose}><MdClose aria-hidden="true" /></button></header><form className="stack-form" onSubmit={submit}><ErrorSummary error={error} />{specs.map((f, i) => <Field key={f.name} spec={f} value={values[f.name]} change={change} error={error?.errors?.[f.name]?.join(' ')} autoFocus={!i} />)}{item?.lampiran?.length > 0 && <div className="attachment-list"><b>Lampiran tersimpan</b>{item.lampiran.map((a) => <label key={a.id} className="attachment-link"><span>{a.nama_file}</span><input type="checkbox" checked={removeIds.includes(a.id)} onChange={(e) => setRemoveIds((ids) => e.target.checked ? [...ids, a.id] : ids.filter((id) => id !== a.id))} /> Hapus</label>)}</div>}<Field spec={{ name: 'lampiran', label: 'Lampiran PDF/JPG/PNG (maks. 2 MB/file)', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', multiple: true }} value={files} change={(_, value) => setFiles(value)} /><div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Batal</button><button className="button primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan draft'}</button></div></form></section></div>
}
function App() {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false), [page, setPage] = useState('dashboard'), [toast, setToast] = useState(null), [notice, setNotice] = useState('')
  const [requests, setRequests] = useState([]), [users, setUsers] = useState([]), [departments, setDepartments] = useState([]), [query, setQuery] = useState(''), [filter, setFilter] = useState(''), [loading, setLoading] = useState(false), [detail, setDetail] = useState(null), [history, setHistory] = useState([]), [modal, setModal] = useState(null)
  const role = roleOf(user), admin = role === 'admin', operator = role === 'operator', developer = role === 'developer'
  const notify = useCallback((message, type = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000) }, [])
  const expire = useCallback(() => { setUser(null); setRequests([]); setDetail(null); setNotice('Sesi telah berakhir. Silakan masuk kembali.') }, [])
  useEffect(() => { setSessionExpiredHandler(expire); return () => setSessionExpiredHandler(null) }, [expire])
  useEffect(() => { let mounted = true; api('/api/session').then((r) => { setCsrfToken(r.csrf); return r.authenticated ? api('/api/auth/me') : null }).then((r) => { if (mounted && r?.user) setUser(r.user) }).catch((e) => { if (mounted && e.sessionExpired) setNotice('Sesi telah berakhir. Silakan masuk kembali.') }).finally(() => mounted && setReady(true)); return () => { mounted = false } }, [])
  const loadRequests = useCallback(async () => { setLoading(true); try { const p = new URLSearchParams({ per_page: '100' }); if (query.trim()) p.set('search', query.trim()); if (filter) p.set('status', filter); setRequests(listOf(await api(`/api/permintaan?${p}`))) } catch (e) { notify(e.message, 'error') } finally { setLoading(false) } }, [query, filter, notify])
  const loadUsers = useCallback(async () => { setLoading(true); try { setUsers(listOf(await api('/api/users?per_page=100'))) } catch (e) { notify(e.message, 'error') } finally { setLoading(false) } }, [notify])
  const loadDepartments = useCallback(async () => { setLoading(true); try { setDepartments(listOf(await api('/api/perangkat-daerah?per_page=100'))) } catch (e) { notify(e.message, 'error') } finally { setLoading(false) } }, [notify])
  // Fetching based on route/identity is an external synchronization effect.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!user) return; if (page === 'dashboard' || page === 'requests') loadRequests(); if (page === 'users' && admin) loadUsers(); if (page === 'departments' && admin) loadDepartments() }, [page, user, admin, loadRequests, loadUsers, loadDepartments])
  async function login(form) {
    let deviceId
    try {
      deviceId = getOrCreateDeviceId()
      if (!isDeviceId(deviceId)) throw new Error('Format device ID tidak valid.')
    } catch (e) {
      notify(e.message || 'Penyimpanan device ID bermasalah.', 'error')
      return
    }
    const r = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'X-Device-ID': deviceId },
      body: { ...form, device_id: deviceId, device_name: getDeviceName() },
    })
    setCsrfToken(r.csrf)
    setUser(r.user)
    setNotice('')
    setPage('dashboard')
    notify(r.message || 'Login berhasil.')
  }
  async function logout() { try { const r = await api('/api/auth/logout', { method: 'POST', body: {} }); setUser(null); setRequests([]); setCsrfToken(r.csrf); setNotice(''); notify(r.message || 'Logout berhasil.') } catch (e) { notify(e.message, 'error') } }
  async function openDetail(item) { setDetail({ loading: true }); try { const [r, h] = await Promise.all([api(`/api/permintaan/${item.id}`), api(`/api/permintaan/${item.id}/history`).catch(() => ({ data: { items: [] } }))]); setDetail(unwrap(r)); setHistory(listOf(h)) } catch (e) { setDetail(null); notify(e.message, 'error') } }
  async function refresh() { await loadRequests(); if (detail?.id) await openDetail(detail) }
  function actionDialog(title, fields, labelText, handler, initial = {}) { setModal({ title, fields, labelText, handler, initial }) }
  async function requestAction(action, item) {
    const id = item.id
    if (action === 'delete') { if (!confirm('Hapus permintaan ini?')) return; try { const r = await api(`/api/permintaan/${id}`, { method: 'DELETE' }); notify(r.message || 'Data berhasil dihapus.'); setDetail(null); await loadRequests() } catch (e) { notify(e.message, 'error') }; return }
    if (action === 'developer') { try { const devs = listOf(await api('/api/users?per_page=100&role=developer&is_active=true')).map((x) => ({ value: String(x.id), label: x.nama })); actionDialog('Tugaskan developer', [{ name: 'developer_id', label: 'Developer', options: devs, required: true }, { name: 'catatan', type: 'textarea' }], 'Tetapkan developer', async (v) => { const r = await api(`/api/permintaan/${id}/developer`, { method: 'PATCH', body: { ...v, developer_id: Number(v.developer_id) } }); notify(r.message || 'Developer berhasil ditugaskan.'); await refresh() }) } catch (e) { notify(e.message, 'error') }; return }
    const cfg = {
      submit: ['Ajukan permintaan', 'submit', 'POST', 'Ajukan sekarang', [{ name: 'catatan', type: 'textarea', label: 'Catatan pengajuan' }], 'Permintaan berhasil diajukan.'],
      verify: ['Verifikasi permintaan', 'verify', 'POST', 'Verifikasi', [{ name: 'catatan', type: 'textarea' }], 'Permintaan berhasil diverifikasi.'],
      reject: ['Tolak permintaan', 'reject', 'POST', 'Tolak permintaan', [{ name: 'catatan', type: 'textarea', label: 'Alasan penolakan', required: true }], 'Permintaan berhasil ditolak.'],
      priority: ['Atur prioritas', 'priority', 'PATCH', 'Simpan prioritas', [{ name: 'prioritas', options: ['rendah', 'sedang', 'tinggi'], required: true }], 'Prioritas berhasil diperbarui.'],
      start: ['Mulai pengerjaan', 'start', 'POST', 'Mulai', [{ name: 'catatan', type: 'textarea' }], 'Pekerjaan berhasil dimulai.'],
      progress: ['Catatan progres', 'progress-notes', 'POST', 'Simpan catatan', [{ name: 'catatan', type: 'textarea', required: true }], 'Catatan progres berhasil disimpan.'],
      complete: ['Selesaikan pekerjaan', 'complete', 'POST', 'Selesaikan', [{ name: 'catatan', type: 'textarea', label: 'Catatan penyelesaian', required: true }], 'Pekerjaan berhasil diselesaikan.'],
    }[action]
    if (!cfg) return
    const [title, endpoint, method, submitLabel, fields, success] = cfg
    actionDialog(title, fields, submitLabel, async (v) => { const r = await api(`/api/permintaan/${id}/${endpoint}`, { method, body: v }); notify(r.message || success); await refresh() }, action === 'priority' ? { prioritas: item.prioritas || 'sedang' } : {})
  }
  function actionsFor(item) {
    if (operator && ['draft', 'ditolak'].includes(item.status)) return [['Ubah draft', () => openRequest(item)], ['Ajukan', () => requestAction('submit', item)], ['Hapus', () => requestAction('delete', item)]]
    if (admin && item.status === 'diajukan') return [['Verifikasi', () => requestAction('verify', item)], ['Tolak', () => requestAction('reject', item)]]
    if (admin && ['diverifikasi', 'disetujui'].includes(item.status)) return [['Prioritas', () => requestAction('priority', item)], ['Tugaskan developer', () => requestAction('developer', item)]]
    if (developer && item.status === 'disetujui') return [['Mulai pengerjaan', () => requestAction('start', item)]]
    if (developer && item.status === 'dikerjakan') return [['Catat progres', () => requestAction('progress', item)], ['Selesaikan', () => requestAction('complete', item)]]
    return []
  }
  function openRequest(item = null) { setModal({ type: 'request', item, handler: async (body) => { const r = await api(item ? `/api/permintaan/${item.id}` : '/api/permintaan', { method: item ? 'PUT' : 'POST', body }); notify(r.message || (item ? 'Permintaan diperbarui.' : 'Draft berhasil dibuat.')); setDetail(null); await loadRequests() } }) }
  function editUser(item = null) { const edit = Boolean(item), fields = [{ name: 'nama', required: true }, { name: 'username', required: true }, { name: 'email', type: 'email', required: true }]; if (!edit) fields.push({ name: 'password', type: 'password', required: true, hint: 'Minimal 12 karakter.' }, { name: 'password_confirmation', type: 'password', required: true }, { name: 'role', options: ['admin', 'developer', 'operator'], required: true }); if (!edit || item.roles?.[0] === 'operator') fields.push({ name: 'perangkat_daerah_id', label: 'Perangkat daerah', options: departments.map((x) => ({ value: String(x.id), label: x.nama })) }); actionDialog(edit ? 'Ubah pengguna' : 'Tambah pengguna', fields, 'Simpan pengguna', async (v) => { const body = { ...v }; if (body.perangkat_daerah_id) body.perangkat_daerah_id = Number(body.perangkat_daerah_id); const r = await api(edit ? `/api/users/${item.id}` : '/api/users', { method: edit ? 'PUT' : 'POST', body }); notify(r.message || 'Data pengguna berhasil disimpan.'); await loadUsers() }, item ? { nama: item.nama, username: item.username, email: item.email, perangkat_daerah_id: String(item.perangkat_daerah?.id || '') } : {}) }
  async function changeUser(item, what) {
    if (what === 'password') {
      actionDialog(`Reset password · ${item.nama}`, [{ name: 'password', type: 'password', required: true }, { name: 'password_confirmation', type: 'password', required: true }], 'Reset password', async (values) => { const result = await api(`/api/users/${item.id}/password`, { method: 'PATCH', body: values }); notify(result.message || 'Password berhasil direset.'); await loadUsers() })
      return
    }
    try { let result; if (what === 'status') result = await api(`/api/users/${item.id}/status`, { method: 'PATCH', body: { is_active: !item.is_active } }); if (what === 'delete') { if (!confirm(`Hapus akun ${item.nama}?`)) return; result = await api(`/api/users/${item.id}`, { method: 'DELETE' }) } if (what === 'role') { const nextRole = prompt('Role baru: admin, developer, atau operator', item.roles?.[0]); if (!nextRole) return; const body = { role: nextRole }; if (nextRole === 'operator') body.perangkat_daerah_id = item.perangkat_daerah?.id; result = await api(`/api/users/${item.id}/role`, { method: 'PATCH', body }) } notify(result.message || 'Data berhasil diperbarui.'); await loadUsers() } catch (error) { notify(error.message, 'error') }
  }
  function editDepartment(item = null) { const edit = Boolean(item); actionDialog(edit ? 'Ubah perangkat daerah' : 'Tambah perangkat daerah', [{ name: 'nama', required: true }, { name: 'kode', required: true }, { name: 'jenis', required: true }], 'Simpan', async (v) => { const r = await api(edit ? `/api/perangkat-daerah/${item.id}` : '/api/perangkat-daerah', { method: edit ? 'PUT' : 'POST', body: v }); notify(r.message || 'Perangkat daerah berhasil disimpan.'); await loadDepartments() }, item ? { nama: item.nama, kode: item.kode, jenis: item.jenis } : {}) }
  async function removeDepartment(item) { if (!confirm(`Hapus perangkat daerah ${item.nama}?`)) return; try { const r = await api(`/api/perangkat-daerah/${item.id}`, { method: 'DELETE' }); notify(r.message || 'Data berhasil dihapus.'); await loadDepartments() } catch (e) { notify(e.message, 'error') } }
  const counts = useMemo(() => requests.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a }, {}), [requests])

  if (!ready) return <div className="startup"><div className="spinner" />Memeriksa sesi…</div>
  if (!user) return <><Login onLogin={login} notice={notice} /><Toast toast={toast} close={() => setToast(null)} /></>
  const nav = [{ id: 'dashboard', label: 'Ringkasan', icon: <MdDashboard aria-hidden="true" /> }, { id: 'requests', label: developer ? 'Tugas saya' : 'Permintaan', icon: <MdAssignment aria-hidden="true" /> }, ...(admin ? [{ id: 'users', label: 'Pengguna', icon: <MdPeople aria-hidden="true" /> }, { id: 'departments', label: 'Perangkat daerah', icon: <MdBusiness aria-hidden="true" /> }] : []), { id: 'profile', label: 'Profil', icon: <MdAccountCircle aria-hidden="true" /> }]
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">S</div><div><b>SPPPAPD</b><small>ADMIN PANEL</small></div></div><div className="workspace-label">RUANG KERJA</div><nav>{nav.map((n) => <button key={n.id} className={`nav-link ${page === n.id ? 'active' : ''}`} onClick={() => { setPage(n.id); setDetail(null) }}><span className="nav-icon">{n.icon}</span>{n.label}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><i /><div><b>Sistem aktif</b><small>API melalui server BFF</small></div></div><div className="user-mini"><div className="avatar">{(user.nama || 'U')[0]}</div><div className="user-mini-name"><b>{user.nama || user.username}</b><small>{roleLabel[role] || role}</small></div><button title="Keluar" onClick={logout} className="icon-button logout-button"><MdLogout aria-hidden="true" /></button></div></div></aside>
    <main className="main-panel"><header className="topbar"><div className="breadcrumbs">SPPPAPD <b>/</b> {nav.find((n) => n.id === page)?.label}</div><div className="topbar-right"><span className="secure-label"><MdShield aria-hidden="true" /> Koneksi aman</span><span className="top-avatar">{(user.nama || 'U')[0]}</span></div></header><div className="content">
      {page === 'dashboard' && <><div className="page-heading"><div><p className="eyebrow">DASHBOARD</p><h1>Selamat datang, {user.nama?.split(' ')[0] || user.username}</h1><p className="muted-text">Ringkasan aktivitas permintaan pengembangan aplikasi.</p></div><button className="button secondary" onClick={loadRequests}><MdRefresh aria-hidden="true" /> Perbarui</button></div><div className="stat-grid"><Stat label="Total permintaan" value={requests.length} icon={MdAssignment} tone="blue" /><Stat label="Menunggu verifikasi" value={counts.diajukan || 0} icon={MdHourglassEmpty} tone="amber" /><Stat label="Sedang dikerjakan" value={counts.dikerjakan || 0} icon={MdBuild} tone="violet" /><Stat label="Selesai" value={counts.selesai || 0} icon={MdCheckCircle} tone="green" /></div><RequestTable requests={requests.slice(0, 6)} loading={loading} open={openDetail} /><div className="table-footer-link"><button className="text-button" onClick={() => setPage('requests')}>Lihat semua permintaan <MdArrowForward aria-hidden="true" /></button></div></>}
      {page === 'requests' && <><div className="page-heading"><div><p className="eyebrow">MANAJEMEN</p><h1>{developer ? 'Tugas saya' : 'Permintaan'}</h1><p className="muted-text">Pantau status, detail, dan tindak lanjut permintaan.</p></div>{operator && <button className="button primary" onClick={() => openRequest()}><MdAdd aria-hidden="true" /> Buat permintaan</button>}</div><div className="toolbar"><label className="searchbox"><span className="search-icon"><MdSearch aria-hidden="true" /></span><input placeholder="Cari nomor atau judul…" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadRequests()} /></label><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Semua status</option>{Object.entries(statuses).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</select><button className="button secondary" onClick={loadRequests}>Cari</button></div><RequestTable requests={requests} loading={loading} open={openDetail} /></>}
      {page === 'users' && admin && <><div className="page-heading"><div><p className="eyebrow">ADMINISTRASI</p><h1>Pengguna</h1><p className="muted-text">Kelola akun, role, dan status pengguna.</p></div><button className="button primary" onClick={() => editUser()}><MdAdd aria-hidden="true" /> Tambah pengguna</button></div><div className="toolbar"><span className="searchbox"><MdPeople aria-hidden="true" /> {users.length} pengguna</span><button className="button secondary" onClick={loadUsers}><MdRefresh aria-hidden="true" /> Perbarui</button></div><UserTable items={users} loading={loading} edit={editUser} change={changeUser} /></>}
      {page === 'departments' && admin && <><div className="page-heading"><div><p className="eyebrow">ADMINISTRASI</p><h1>Perangkat daerah</h1><p className="muted-text">Kelola organisasi yang menggunakan layanan.</p></div><button className="button primary" onClick={() => editDepartment()}><MdAdd aria-hidden="true" /> Tambah perangkat daerah</button></div><div className="toolbar"><span className="searchbox"><MdBusiness aria-hidden="true" /> {departments.length} perangkat daerah</span><button className="button secondary" onClick={loadDepartments}><MdRefresh aria-hidden="true" /> Perbarui</button></div><DepartmentTable items={departments} loading={loading} edit={editDepartment} remove={removeDepartment} /></>}
      {page === 'profile' && <><div className="page-heading"><div><p className="eyebrow">AKUN</p><h1>Profil pengguna</h1><p className="muted-text">Informasi akun yang sedang digunakan.</p></div></div><section className="profile-card"><div className="profile-avatar">{(user.nama || 'U')[0]}</div><div><h2>{user.nama}</h2><p className="muted-text">@{user.username}</p><span className="role-chip">{roleLabel[role] || role}</span></div><div className="profile-info"><span>Email</span><b>{user.email || '—'}</b><span>Perangkat daerah</span><b>{user.perangkat_daerah?.nama || user.perangkat_daerah_id || '—'}</b></div><button className="button secondary" onClick={logout}>Keluar dari akun</button></section></>}
    </div></main><Toast toast={toast} close={() => setToast(null)} />
    {modal?.type === 'request' ? <RequestModal item={modal.item} onSubmit={modal.handler} onClose={() => setModal(null)} /> : modal && <Modal key={modal.title} title={modal.title} fields={modal.fields} initial={modal.initial} submitLabel={modal.labelText} onSubmit={modal.handler} onClose={() => setModal(null)} />}
    {detail && <RequestDetail item={detail} history={history} close={() => setDetail(null)} actions={detail.loading ? [] : actionsFor(detail)} download={async (file) => { try { const blob = await api(`/api/permintaan/${detail.id}/attachments/${file.id}/download`, { responseType: 'blob' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.nama_file; a.click(); URL.revokeObjectURL(a.href) } catch (e) { notify(e.message, 'error') } }} />}
  </div>
}
function Login({ onLogin, notice }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const loginError = getLoginErrorDisplay(error)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try { await onLogin(form) } catch (submitError) { setError(submitError) } finally { setBusy(false) }
  }

  return <main className="login-shell">
    <section className="login-card">
      <div className="brand-mark large">S</div>
      <p className="eyebrow">DISKOMINFO · ADMIN PANEL</p>
      <h1>Masuk ke SPPPAPD</h1>
      <p className="muted-text">Kelola permintaan pengembangan aplikasi perangkat daerah.</p>
      {notice && <div className="alert alert-info">{notice}</div>}
      <form className="stack-form" onSubmit={submit}>
        <label className="form-field">Username
          <input autoFocus autoComplete="username" required value={form.username} aria-invalid={Boolean(loginError.username)} aria-describedby={loginError.username ? 'login-username-error' : undefined} onChange={(event) => setForm({ ...form, username: event.target.value })} />
          {loginError.username && <span id="login-username-error" className="field-error">{loginError.username}</span>}
        </label>
        <label className="form-field">Password
          <span className="password-input-wrap">
            <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={form.password} aria-invalid={Boolean(loginError.password)} aria-describedby={loginError.password ? 'login-password-error' : undefined} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button className="password-toggle" type="button" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                <circle cx="12" cy="12" r="2.6" />
                {showPassword && <path d="m4 4 16 16" />}
              </svg>
            </button>
          </span>
          {loginError.password && <span id="login-password-error" className="field-error">{loginError.password}</span>}
        </label>
        <ErrorSummary error={loginError.summary} />
        <button className="button primary full" disabled={busy}>{busy ? 'Memeriksa akun…' : 'Masuk'}</button>
      </form>
      <div className="login-foot">Gunakan akun yang terdaftar pada sistem.</div>
    </section>
  </main>
}
function Stat({ label: title, value, icon: Icon, tone }) { return <div className="stat-card"><div><span className="stat-label">{title}</span><strong>{value}</strong><small>Data sesuai akses akun</small></div><span className={`stat-icon ${tone}`}><Icon aria-hidden="true" /></span></div> }
function RequestTable({ requests, loading, open }) { return <section className="panel table-panel"><div className="panel-heading"><div><h2>Daftar permintaan</h2><p>Perubahan terbaru pada sistem</p></div><span className="live-indicator"><i /> TERBARU</span></div>{loading ? <div className="empty-state"><div className="spinner" />Memuat data…</div> : !requests.length ? <div className="empty-state"><span className="empty-icon">▤</span><b>Belum ada data</b><p>Tidak ada permintaan yang cocok atau Anda belum memiliki data.</p></div> : <div className="table-scroll"><table><thead><tr><th>PERMINTAAN</th><th>PERANGKAT DAERAH</th><th>STATUS</th><th>PRIORITAS</th><th>TANGGAL</th><th /></tr></thead><tbody>{requests.map((x) => <tr key={x.id} onClick={() => open(x)} className="clickable-row"><td><div className="request-cell"><b>{x.judul || '(Tanpa judul)'}</b><small>{x.nomor || `#${x.id}`} · {x.jenis || '—'}</small></div></td><td>{x.perangkat_daerah?.nama || '—'}</td><td><span className={`status-badge ${statusTone[x.status] || 'muted'}`}><i />{x.status_label || statuses[x.status] || x.status}</span></td><td><span className={`priority ${x.prioritas || 'none'}`}>{x.prioritas || '—'}</span></td><td>{x.created_at ? new Date(x.created_at).toLocaleDateString('id-ID') : '—'}</td><td><button className="icon-button row-open" onClick={(e) => { e.stopPropagation(); open(x) }} aria-label="Buka detail"><MdOpenInNew aria-hidden="true" /></button></td></tr>)}</tbody></table></div>}<div className="panel-foot">Menampilkan {requests.length} data <span>Diperbarui sesuai akses Anda</span></div></section> }
function UserTable({ items, loading, edit, change }) { if (loading) return <div className="panel empty-state"><div className="spinner" />Memuat pengguna…</div>; if (!items.length) return <div className="panel empty-state">Belum ada pengguna.</div>; return <section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>PENGGUNA</th><th>PERANGKAT DAERAH</th><th>ROLE</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody>{items.map((x) => <tr key={x.id}><td><b>{x.nama}</b><small className="table-sub">@{x.username} · {x.email}</small></td><td>{x.perangkat_daerah?.nama || '—'}</td><td>{x.roles?.[0] || '—'}</td><td><span className={`status-badge ${x.is_active ? 'green' : 'red'}`}><i />{x.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td><div className="row-actions"><button className="text-button" onClick={() => edit(x)}>Ubah</button><button className="text-button" onClick={() => change(x, 'role')}>Role</button><button className="text-button" onClick={() => change(x, 'password')}>Reset sandi</button><button className="text-button" onClick={() => change(x, 'status')}>{x.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button><button className="text-button danger-text" onClick={() => change(x, 'delete')}>Hapus</button></div></td></tr>)}</tbody></table></div><div className="panel-foot">Menampilkan {items.length} pengguna</div></section> }
function DepartmentTable({ items, loading, edit, remove }) { if (loading) return <div className="panel empty-state"><div className="spinner" />Memuat perangkat daerah…</div>; if (!items.length) return <div className="panel empty-state">Belum ada perangkat daerah.</div>; return <section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>NAMA ORGANISASI</th><th>KODE</th><th>JENIS</th><th>PENGGUNA</th><th>PERMINTAAN</th><th>AKSI</th></tr></thead><tbody>{items.map((x) => <tr key={x.id}><td>{x.nama}</td><td><code>{x.kode}</code></td><td>{x.jenis}</td><td>{x.users_count ?? '—'}</td><td>{x.permintaan_count ?? '—'}</td><td><div className="row-actions"><button className="text-button" onClick={() => edit(x)}>Ubah</button><button className="text-button danger-text" onClick={() => remove(x)}>Hapus</button></div></td></tr>)}</tbody></table></div></section> }
function RequestDetail({ item, history, close, actions, download }) { if (item.loading) return <div className="modal-backdrop"><section className="modal detail-modal"><div className="empty-state"><div className="spinner" />Memuat detail…</div></section></div>; return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && close()}><section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><header className="modal-head"><div><p className="eyebrow">{item.nomor || `PERMINTAAN #${item.id}`}</p><h2 id="detail-title">{item.judul}</h2></div><button className="icon-button" onClick={close} aria-label="Tutup detail"><MdClose aria-hidden="true" /></button></header><div className="detail-body"><div className="detail-main"><span className={`status-badge ${statusTone[item.status] || 'muted'}`}><i />{item.status_label || statuses[item.status]}</span><h3>Deskripsi</h3><p className="preserve-lines">{item.deskripsi || 'Tidak ada deskripsi.'}</p><div className="detail-meta"><span>Perangkat daerah<b>{item.perangkat_daerah?.nama || '—'}</b></span><span>Pemohon<b>{item.pemohon?.nama || '—'}</b></span><span>Developer<b>{item.developer?.nama || 'Belum ditugaskan'}</b></span><span>Target tanggal<b>{item.target_tanggal || '—'}</b></span></div>{item.lampiran?.length > 0 && <><h3>Lampiran</h3><div className="attachment-list">{item.lampiran.map((f) => <button className="attachment-link" key={f.id} onClick={() => download(f)}>{f.nama_file} <span>Unduh ↓</span></button>)}</div></>}<h3>Riwayat aktivitas</h3>{history.length ? <div className="timeline">{history.map((h) => <div className="timeline-item" key={h.id}><i /><div><b>{statuses[h.status_ke] || h.status_ke || 'Catatan'}</b><small>{h.aktor?.nama || 'Sistem'} · {h.waktu ? new Date(h.waktu).toLocaleString('id-ID') : '—'}</small>{h.catatan && <p>{h.catatan}</p>}</div></div>)}</div> : <p className="muted-text">Belum ada riwayat status.</p>}</div><aside className="detail-actions"><h3>Tindakan</h3>{actions.length ? actions.map(([name, fn]) => <button key={name} className={`button ${name === 'Tolak' || name === 'Hapus' ? 'danger' : 'secondary'} full`} onClick={fn}>{name}</button>) : <p className="muted-text">Tidak ada tindakan untuk role atau status ini.</p>}<button className="text-button" onClick={close}><MdArrowBack aria-hidden="true" /> Kembali ke daftar</button></aside></div></section></div> }
export default App
