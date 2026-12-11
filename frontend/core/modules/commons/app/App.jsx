import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { MdAccountCircle, MdArrowBack, MdAssignment, MdBusiness, MdClose, MdDashboard, MdFileDownload, MdLogout, MdPeople } from 'react-icons/md'
import { api, APIError, setCsrfToken, setSessionExpiredHandler } from '@app/api/api.js'
import { getOrCreateDeviceId, getDeviceName, isDeviceId } from '@app/helpers/device.js'
import { roleLabel, roleOf, statuses, statusTone, fieldLabel as label } from '@app/helpers/ui.js'
import { pagePath, resolveRoute } from '@app/helpers/routes.js'
import AppHeader from '@app/modules/commons/header/Header.jsx'
import NotFound from '@app/modules/commons/pages/noroute/index.jsx'
import { DepartmentTable, RequestTable, Stat, UserTable } from '@app/modules/commons/tables/ServerPagedTables.jsx'
import SearchableSelect from '@app/modules/commons/searchable-select/SearchableSelect.jsx'
import '@app/theme/AdminApp.css'
import '@app/theme/mobile.css'

const LoginPage = lazy(() => Promise.all([import('@app/modules/login/pages/default/style.css'), import('@app/modules/login/pages/default/index.jsx')]).then(([, page]) => page))
const DashboardPage = lazy(() => Promise.all([import('@app/modules/dashboard/pages/default/style.css'), import('@app/modules/dashboard/pages/default/index.jsx')]).then(([, page]) => page))
const PermintaanPage = lazy(() => Promise.all([import('@app/modules/permintaan/pages/default/style.css'), import('@app/modules/permintaan/pages/default/index.jsx')]).then(([, page]) => page))
const PenggunaPage = lazy(() => Promise.all([import('@app/modules/pengguna/pages/default/style.css'), import('@app/modules/pengguna/pages/default/index.jsx')]).then(([, page]) => page))
const PerangkatDaerahPage = lazy(() => Promise.all([import('@app/modules/perangkatdaerah/pages/default/style.css'), import('@app/modules/perangkatdaerah/pages/default/index.jsx')]).then(([, page]) => page))
const ProfilPage = lazy(() => Promise.all([import('@app/modules/profil/pages/default/style.css'), import('@app/modules/profil/pages/default/index.jsx')]).then(([, page]) => page))

const unwrap = (r) => r?.data ?? r
const listOf = (r) => { const d = unwrap(r); return Array.isArray(d) ? d : Array.isArray(d?.items) ? d.items : [] }
const pageParams = (page, pageSize, search) => {
  const params = new URLSearchParams({ per_page: String(pageSize), page: String(page) })
  if (search?.trim()) params.set('search', search.trim())
  return params
}
const selectParams = (search, filters = {}) => {
  const params = new URLSearchParams({ per_page: '25', ...filters })
  if (search?.trim()) params.set('search', search.trim())
  return params
}
const pagedResponse = (response) => {
  const data = unwrap(response)
  return { items: Array.isArray(data?.items) ? data.items : [], total: Number(data?.meta?.total ?? data?.items?.length ?? 0) }
}

function ErrorSummary({ error }) {
  if (!error) return null
  const fields = Object.entries(error.errors || {})
  return <div className="alert alert-error" role="alert"><b>{error.message}</b>{fields.length > 0 && <ul>{fields.flatMap(([field, messages]) => (Array.isArray(messages) ? messages : [messages]).map((message, i) => <li key={`${field}-${i}`}><strong>{label(field)}:</strong> {message}</li>))}</ul>}</div>
}
function Toast({ toast, close }) { return toast && <div className={`toast ${toast.type || 'success'}`} role="status">{toast.message}<button aria-label="Tutup" onClick={close}><MdClose aria-hidden="true" /></button></div> }
function Field({ spec, value, change, error, autoFocus }) {
  const id = `field-${spec.name}`
  const shared = { id, name: spec.name, required: spec.required, autoFocus, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined }
  const changed = (event) => change(spec.name, event.target.value)
  let control
  if (spec.type === 'textarea') {
    control = <textarea {...shared} rows={4} value={value ?? ''} onChange={changed} />
  } else if (spec.options || spec.loadOptions) {
    control = <SearchableSelect
      id={id}
      value={value ?? ''}
      options={spec.options}
      loadOptions={spec.loadOptions}
      initialOption={spec.initialOption}
      placeholder={spec.placeholder || `Pilih atau cari ${label(spec.name).toLowerCase()}…`}
      invalid={Boolean(error)}
      required={spec.required}
      describedBy={error ? `${id}-error` : undefined}
      autoFocus={autoFocus}
      onChange={(nextValue) => change(spec.name, nextValue)}
    />
  } else {
    control = <input {...shared} type={spec.type || 'text'} value={spec.type === 'file' ? undefined : value ?? ''} onChange={spec.type === 'file' ? (event) => change(spec.name, Array.from(event.target.files || [])) : changed} accept={spec.accept} multiple={spec.multiple} />
  }
  return <div className="form-field"><label htmlFor={id}>{spec.label || label(spec.name)}</label>{control}{error && <span id={`${id}-error`} className="field-error">{error}</span>}{spec.hint && <span className="field-hint">{spec.hint}</span>}</div>
}
function Modal({ title, fields, initial = {}, onSubmit, onClose, submitLabel = 'Simpan' }) {
  const [values, setValues] = useState(initial), [error, setError] = useState(null), [busy, setBusy] = useState(false)
  const visibleFields = typeof fields === 'function' ? fields(values) : fields
  useEffect(() => { const first = Object.keys(error?.errors || {})[0]; if (first) document.getElementById(`field-${first}`)?.focus() }, [error])
  const change = (key, value) => { setValues((current) => ({ ...current, [key]: value })); if (error?.errors?.[key]) setError(new APIError(error.message, { ...error, errors: Object.fromEntries(Object.entries(error.errors).filter(([field]) => field !== key)) })) }
  async function submit(event) {
    event.preventDefault()
    const missing = visibleFields.find((field) => field.required && (field.options || field.loadOptions) && !values[field.name])
    if (missing) {
      const message = `Pilih ${label(missing.name).toLowerCase()}.`
      setError(new APIError('Periksa kembali data yang dimasukkan.', { errors: { [missing.name]: [message] } }))
      return
    }
    setBusy(true)
    setError(null)
    try { await onSubmit(values); onClose() } catch (submitError) { setError(submitError) } finally { setBusy(false) }
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-head"><div><p className="eyebrow">FORMULIR</p><h2 id="modal-title">{title}</h2></div><button className="icon-button" aria-label="Tutup" onClick={onClose}><MdClose aria-hidden="true" /></button></header><form className="stack-form" onSubmit={submit}><ErrorSummary error={error} />{visibleFields.map((field, index) => <Field key={field.name} spec={field} value={values[field.name]} change={change} error={error?.errors?.[field.name]?.join(' ')} autoFocus={!index} />)}<div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Batal</button><button className="button primary" disabled={busy}>{busy ? 'Menyimpan…' : submitLabel}</button></div></form></section></div>
}
function RequestModal({ item, onSubmit, onClose }) {
  const [values, setValues] = useState(item ? { judul: item.judul, jenis: item.jenis, deskripsi: item.deskripsi, target_tanggal: item.target_tanggal } : {}), [files, setFiles] = useState([]), [removeIds, setRemoveIds] = useState([]), [error, setError] = useState(null), [busy, setBusy] = useState(false)
  useEffect(() => { const first = Object.keys(error?.errors || {})[0]; if (first) document.getElementById(`field-${first}`)?.focus() }, [error])
  const change = (key, value) => setValues((v) => ({ ...v, [key]: value }))
  async function submit(e) { e.preventDefault(); const missing = specs.find((field) => field.required && field.options && !values[field.name]); if (missing) { const message = `Pilih ${label(missing.name).toLowerCase()}.`; setError(new APIError('Periksa kembali data yang dimasukkan.', { errors: { [missing.name]: [message] } })); return }; if (files.length > 10) { setError(new APIError('Maksimal 10 lampiran.')); return }; if (files.some((f) => f.size > 2 * 1024 * 1024)) { setError(new APIError('Setiap lampiran maksimal 2 MB.')); return }; setBusy(true); const body = new FormData(); ['judul', 'jenis', 'deskripsi', 'target_tanggal'].forEach((key) => body.append(key, values[key] || '')); files.forEach((file, i) => body.append(`lampiran[${i}]`, file)); removeIds.forEach((id, i) => body.append(`hapus_lampiran_ids[${i}]`, String(id))); try { await onSubmit(body); onClose() } catch (e2) { setError(e2) } finally { setBusy(false) } }
  const specs = [{ name: 'judul', required: true }, { name: 'jenis', required: true, options: ['pengembangan', 'perbaikan', 'integrasi', 'lainnya'] }, { name: 'deskripsi', type: 'textarea', required: true }, { name: 'target_tanggal', type: 'date' }]
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal wide" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-head"><div><p className="eyebrow">OPERATOR</p><h2 id="modal-title">{item ? 'Ubah permintaan' : 'Buat permintaan baru'}</h2></div><button className="icon-button" aria-label="Tutup" onClick={onClose}><MdClose aria-hidden="true" /></button></header><form className="stack-form" onSubmit={submit}><ErrorSummary error={error} />{specs.map((f, i) => <Field key={f.name} spec={f} value={values[f.name]} change={change} error={error?.errors?.[f.name]?.join(' ')} autoFocus={!i} />)}{item?.lampiran?.length > 0 && <div className="attachment-list"><b>Lampiran tersimpan</b>{item.lampiran.map((a) => <label key={a.id} className="attachment-link"><span>{a.nama_file}</span><input type="checkbox" checked={removeIds.includes(a.id)} onChange={(e) => setRemoveIds((ids) => e.target.checked ? [...ids, a.id] : ids.filter((id) => id !== a.id))} /> Hapus</label>)}</div>}<Field spec={{ name: 'lampiran', label: 'Lampiran PDF/JPG/PNG (maks. 2 MB/file)', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', multiple: true }} value={files} change={(_, value) => setFiles(value)} /><div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Batal</button><button className="button primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan draft'}</button></div></form></section></div>
}
function App() {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false), [route, setRoute] = useState(() => resolveRoute(window.location.pathname)), [toast, setToast] = useState(null), [notice, setNotice] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [requests, setRequests] = useState([]), [users, setUsers] = useState([]), [departments, setDepartments] = useState([]), [query, setQuery] = useState(''), [filter, setFilter] = useState(''), [userSearch, setUserSearch] = useState(''), [departmentSearch, setDepartmentSearch] = useState(''), [loading, setLoading] = useState(false), [detail, setDetail] = useState(null), [history, setHistory] = useState([]), [modal, setModal] = useState(null), [detailRefresh, setDetailRefresh] = useState(0)
  const [requestTotal, setRequestTotal] = useState(0), [usersTotal, setUsersTotal] = useState(0), [departmentsTotal, setDepartmentsTotal] = useState(0)
  const [requestPage, setRequestPage] = useState(1), [usersPage, setUsersPage] = useState(1), [departmentsPage, setDepartmentsPage] = useState(1)
  const [requestPageSize, setRequestPageSize] = useState(25), [usersPageSize, setUsersPageSize] = useState(25), [departmentsPageSize, setDepartmentsPageSize] = useState(25)
  const page = user && route.page === 'login' ? 'dashboard' : route.page
  const resetTableState = useCallback((targetPage) => {
    if (targetPage === 'requests') {
      setQuery('')
      setFilter('')
      setRequestPage(1)
      setRequestPageSize(25)
    } else if (targetPage === 'users') {
      setUserSearch('')
      setUsersPage(1)
      setUsersPageSize(25)
    } else if (targetPage === 'departments') {
      setDepartmentSearch('')
      setDepartmentsPage(1)
      setDepartmentsPageSize(25)
    }
  }, [])
  const navigate = useCallback((path, { replace = false } = {}) => {
    const target = path.startsWith('/') ? path : pagePath(path)
    if (window.location.pathname !== target) {
      if (replace) window.history.replaceState(null, '', target)
      else window.history.pushState(null, '', target)
    }
    const nextRoute = resolveRoute(target)
    resetTableState(nextRoute.page)
    setRoute(nextRoute)
    setDetail(nextRoute.detailId ? { loading: true, id: nextRoute.detailId } : null)
    setHistory([])
    if (nextRoute.detailId) setDetailRefresh((current) => current + 1)
  }, [resetTableState])
  const setPage = useCallback((nextPage) => navigate(pagePath(nextPage)), [navigate])
  const role = roleOf(user), admin = role === 'admin', operator = role === 'operator', developer = role === 'developer'
  const notify = useCallback((message, type = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000) }, [])
  const expire = useCallback(() => { setUser(null); setRequests([]); setDetail(null); setNotice('Sesi telah berakhir. Silakan masuk kembali.') }, [])
  useEffect(() => { setSessionExpiredHandler(expire); return () => setSessionExpiredHandler(null) }, [expire])
  useEffect(() => { let mounted = true; api('/api/session').then((r) => { setCsrfToken(r.csrf); return r.authenticated ? api('/api/auth/me') : null }).then((r) => { if (mounted && r?.user) setUser(r.user) }).catch((e) => { if (mounted && e.sessionExpired) setNotice('Sesi telah berakhir. Silakan masuk kembali.') }).finally(() => mounted && setReady(true)); return () => { mounted = false } }, [])
  useEffect(() => {
    if (!mobileMenuOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => { if (event.key === 'Escape') setMobileMenuOpen(false) }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [mobileMenuOpen])
  const loadRequests = useCallback(async () => {
    setLoading(true)
    try {
      const params = pageParams(requestPage, requestPageSize, query)
      if (filter) params.set('status', filter)
      const result = pagedResponse(await api(`/api/permintaan?${params}`))
      setRequests(result.items)
      setRequestTotal(result.total)
    } catch (error) { notify(error.message, 'error') } finally { setLoading(false) }
  }, [query, filter, requestPage, requestPageSize, notify])
  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const result = pagedResponse(await api(`/api/users?${pageParams(usersPage, usersPageSize, userSearch)}`))
      setUsers(result.items)
      setUsersTotal(result.total)
    } catch (error) { notify(error.message, 'error') } finally { setLoading(false) }
  }, [userSearch, usersPage, usersPageSize, notify])
  const loadDepartments = useCallback(async () => {
    setLoading(true)
    try {
      const result = pagedResponse(await api(`/api/perangkat-daerah?${pageParams(departmentsPage, departmentsPageSize, departmentSearch)}`))
      setDepartments(result.items)
      setDepartmentsTotal(result.total)
    } catch (error) { notify(error.message, 'error') } finally { setLoading(false) }
  }, [departmentSearch, departmentsPage, departmentsPageSize, notify])
  // Fetching based on route/identity is an external synchronization effect.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!user) return; if (page === 'dashboard' || page === 'requests') loadRequests(); if (page === 'users' && admin) loadUsers(); if (page === 'departments' && admin) loadDepartments() }, [page, user, admin, loadRequests, loadUsers, loadDepartments])
  useEffect(() => {
    const onPopState = () => {
      const nextRoute = resolveRoute(window.location.pathname)
      resetTableState(nextRoute.page)
      setRoute(nextRoute)
      setDetail(nextRoute.detailId ? { loading: true, id: nextRoute.detailId } : null)
      setHistory([])
      if (nextRoute.detailId) setDetailRefresh((current) => current + 1)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [resetTableState])
  useEffect(() => {
    if (user && route.page === 'login' && window.location.pathname === '/login') window.history.replaceState(null, '', '/')
  }, [user, route.page])
  useEffect(() => {
    if (!user || !route.detailId) return undefined
    const controller = new AbortController()
    async function loadDetail() {
      try {
        const [response, activity] = await Promise.all([
          api(`/api/permintaan/${route.detailId}`, { signal: controller.signal }),
          api(`/api/permintaan/${route.detailId}/history`, { signal: controller.signal }).catch((error) => {
            if (controller.signal.aborted) throw error
            return { data: { items: [] } }
          }),
        ])
        if (controller.signal.aborted) return
        setDetail(unwrap(response))
        setHistory(listOf(activity))
      } catch (error) {
        if (controller.signal.aborted) return
        setDetail(null)
        notify(error.message, 'error')
        navigate('/permintaan', { replace: true })
      }
    }
    loadDetail()
    return () => controller.abort()
  }, [user, route.detailId, detailRefresh, notify, navigate])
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
    if (page === 'login') navigate('/', { replace: true })
    notify(r.message || 'Login berhasil.')
  }
  async function logout() { try { const r = await api('/api/auth/logout', { method: 'POST', body: {} }); setUser(null); setRequests([]); setDetail(null); setCsrfToken(r.csrf); setNotice(''); navigate('/login', { replace: true }); notify(r.message || 'Logout berhasil.') } catch (e) { notify(e.message, 'error') } }
  function openDetail(item) { navigate(`/permintaan/${item.id}`) }
  async function closeDetail() { setDetail(null); navigate('/permintaan') }
  async function refresh() { await loadRequests(); if (detail?.id) { setDetail({ loading: true, id: String(detail.id) }); setDetailRefresh((current) => current + 1) } }
  function actionDialog(title, fields, labelText, handler, initial = {}) { setModal({ title, fields, labelText, handler, initial }) }
  async function requestAction(action, item) {
    const id = item.id
    if (action === 'delete') { if (!confirm('Hapus permintaan ini?')) return; try { const r = await api(`/api/permintaan/${id}`, { method: 'DELETE' }); notify(r.message || 'Data berhasil dihapus.'); setDetail(null); navigate('/permintaan'); await loadRequests() } catch (e) { notify(e.message, 'error') }; return }
    if (action === 'developer') { actionDialog('Tugaskan developer', [{ name: 'developer_id', label: 'Developer', loadOptions: async (search) => listOf(await api(`/api/users?${selectParams(search, { role: 'developer', is_active: 'true' })}`)).map((item) => ({ value: String(item.id), label: item.nama })), required: true }, { name: 'catatan', type: 'textarea' }], 'Tetapkan developer', async (values) => { const result = await api(`/api/permintaan/${id}/developer`, { method: 'PATCH', body: { ...values, developer_id: Number(values.developer_id) } }); notify(result.message || 'Developer berhasil ditugaskan.'); await refresh() }); return }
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
  function openRequest(item = null) { setModal({ type: 'request', item, handler: async (body) => { const r = await api(item ? `/api/permintaan/${item.id}` : '/api/permintaan', { method: item ? 'PUT' : 'POST', body }); notify(r.message || (item ? 'Permintaan diperbarui.' : 'Draft berhasil dibuat.')); setDetail(null); navigate('/permintaan'); await loadRequests() } }) }
  function editUser(item = null) {
    const editing = Boolean(item)
    const baseFields = [{ name: 'nama', required: true }, { name: 'username', required: true }, { name: 'email', type: 'email', required: true }]
    const departmentField = {
      name: 'perangkat_daerah_id',
      label: 'Perangkat daerah',
      required: true,
      loadOptions: async (search) => listOf(await api(`/api/perangkat-daerah?${selectParams(search)}`)).map((department) => ({ value: String(department.id), label: department.nama })),
      initialOption: item?.perangkat_daerah ? { value: String(item.perangkat_daerah.id), label: item.perangkat_daerah.nama } : undefined,
    }
    const fields = editing
      ? [...baseFields, ...(item.roles?.[0] === 'operator' ? [departmentField] : [])]
      : (values) => [
          ...baseFields,
          { name: 'password', type: 'password', required: true, hint: 'Minimal 12 karakter.' },
          { name: 'password_confirmation', type: 'password', required: true },
          { name: 'role', options: ['admin', 'developer', 'operator'], required: true },
          ...(values.role === 'operator' ? [departmentField] : []),
        ]
    actionDialog(editing ? 'Ubah pengguna' : 'Tambah pengguna', fields, 'Simpan pengguna', async (values) => {
      const body = { ...values }
      if (body.perangkat_daerah_id) body.perangkat_daerah_id = Number(body.perangkat_daerah_id)
      const result = await api(editing ? `/api/users/${item.id}` : '/api/users', { method: editing ? 'PUT' : 'POST', body })
      notify(result.message || 'Data pengguna berhasil disimpan.')
      await loadUsers()
    }, item ? { nama: item.nama, username: item.username, email: item.email, perangkat_daerah_id: String(item.perangkat_daerah?.id || '') } : {})
  }
  async function changeUser(item, what) {
    if (what === 'password') {
      actionDialog(`Reset password · ${item.nama}`, [{ name: 'password', type: 'password', required: true }, { name: 'password_confirmation', type: 'password', required: true }], 'Reset password', async (values) => {
        const result = await api(`/api/users/${item.id}/password`, { method: 'PATCH', body: values })
        notify(result.message || 'Password berhasil direset.')
        await loadUsers()
      })
      return
    }
    if (what === 'role') {
      const departmentField = {
        name: 'perangkat_daerah_id',
        label: 'Perangkat daerah',
        required: true,
        loadOptions: async (search) => listOf(await api(`/api/perangkat-daerah?${selectParams(search)}`)).map((department) => ({ value: String(department.id), label: department.nama })),
        initialOption: item.perangkat_daerah ? { value: String(item.perangkat_daerah.id), label: item.perangkat_daerah.nama } : undefined,
      }
      const fields = (values) => [
        { name: 'role', label: 'Role baru', required: true, options: [{ value: 'admin', label: 'Administrator' }, { value: 'developer', label: 'Developer' }, { value: 'operator', label: 'Operator' }] },
        ...(values.role === 'operator' ? [departmentField] : []),
      ]
      actionDialog(`Ubah role · ${item.nama}`, fields, 'Simpan perubahan', async (values) => {
        const body = { role: values.role }
        if (values.role === 'operator') body.perangkat_daerah_id = Number(values.perangkat_daerah_id)
        const result = await api(`/api/users/${item.id}/role`, { method: 'PATCH', body })
        notify(result.message || 'Role pengguna berhasil diperbarui.')
        await loadUsers()
      }, { role: item.roles?.[0] || '', perangkat_daerah_id: String(item.perangkat_daerah?.id || '') })
      return
    }
    try {
      let result
      if (what === 'status') result = await api(`/api/users/${item.id}/status`, { method: 'PATCH', body: { is_active: !item.is_active } })
      if (what === 'delete') {
        if (!confirm(`Hapus akun ${item.nama}?`)) return
        result = await api(`/api/users/${item.id}`, { method: 'DELETE' })
      }
      notify(result.message || 'Data berhasil diperbarui.')
      await loadUsers()
    } catch (error) {
      notify(error.message, 'error')
    }
  }
  function editDepartment(item = null) { const edit = Boolean(item); actionDialog(edit ? 'Ubah perangkat daerah' : 'Tambah perangkat daerah', [{ name: 'nama', required: true }, { name: 'kode', required: true }, { name: 'jenis', required: true }], 'Simpan', async (v) => { const r = await api(edit ? `/api/perangkat-daerah/${item.id}` : '/api/perangkat-daerah', { method: edit ? 'PUT' : 'POST', body: v }); notify(r.message || 'Perangkat daerah berhasil disimpan.'); await loadDepartments() }, item ? { nama: item.nama, kode: item.kode, jenis: item.jenis } : {}) }
  async function removeDepartment(item) { if (!confirm(`Hapus perangkat daerah ${item.nama}?`)) return; try { const r = await api(`/api/perangkat-daerah/${item.id}`, { method: 'DELETE' }); notify(r.message || 'Data berhasil dihapus.'); await loadDepartments() } catch (e) { notify(e.message, 'error') } }
  const counts = useMemo(() => requests.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a }, {}), [requests])

  if (!ready) return <div className="startup"><div className="spinner" />Memeriksa sesi…</div>
  if (!user) return <Suspense fallback={<div className="startup"><div className="spinner" />Memuat…</div>}><LoginPage onLogin={login} notice={notice} ErrorSummary={ErrorSummary} /><Toast toast={toast} close={() => setToast(null)} /></Suspense>
  if (page === 'login') return <div className="startup"><div className="spinner" />Membuka beranda…</div>
  if (page === 'notFound' || (!admin && ['users', 'departments'].includes(page))) return <NotFound home={() => setPage('dashboard')} />
  const nav = [{ id: 'dashboard', label: 'Ringkasan', icon: <MdDashboard aria-hidden="true" /> }, { id: 'requests', label: developer ? 'Tugas saya' : 'Permintaan', icon: <MdAssignment aria-hidden="true" /> }, ...(admin ? [{ id: 'users', label: 'Pengguna', icon: <MdPeople aria-hidden="true" /> }, { id: 'departments', label: 'Perangkat daerah', icon: <MdBusiness aria-hidden="true" /> }] : []), { id: 'profile', label: 'Profil', icon: <MdAccountCircle aria-hidden="true" /> }]
  return <div className="app-shell">{mobileMenuOpen && <button type="button" className="sidebar-overlay" aria-label="Tutup navigasi" onClick={() => setMobileMenuOpen(false)} />}<aside id="primary-sidebar" className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}><div className="brand"><div className="brand-mark">S</div><div><b>SPPPAPD</b><small>ADMIN PANEL</small></div></div><div className="workspace-label">RUANG KERJA</div><nav>{nav.map((n) => <button key={n.id} className={`nav-link ${page === n.id ? 'active' : ''}`} onClick={() => { setPage(n.id); setDetail(null); setMobileMenuOpen(false) }}><span className="nav-icon">{n.icon}</span>{n.label}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><i /><div><b>Sistem aktif</b><small>API melalui server BFF</small></div></div><div className="user-mini"><div className="avatar">{(user.nama || 'U')[0]}</div><div className="user-mini-name"><b>{user.nama || user.username}</b><small>{roleLabel[role] || role}</small></div><button title="Keluar" onClick={logout} className="icon-button logout-button"><MdLogout aria-hidden="true" /></button></div></div></aside>
    <main className="main-panel"><AppHeader nav={nav} page={page} user={user} mobileMenuOpen={mobileMenuOpen} onMenuToggle={() => setMobileMenuOpen((isOpen) => !isOpen)} /><div className="content">
      {page === 'dashboard' && <Suspense fallback={<div className="empty-state"><div className="spinner" />Memuat ringkasan…</div>}><DashboardPage user={user} requests={requests.slice(0, requestTotal)} counts={counts} loadRequests={loadRequests} setPage={setPage} openDetail={openDetail} loading={loading} Stat={Stat} RequestTable={RequestTable} /></Suspense>}
      {page === 'requests' && <Suspense fallback={<div className="empty-state"><div className="spinner" />Memuat permintaan…</div>}><PermintaanPage developer={developer} operator={operator} requests={requests} total={requestTotal} loading={loading} openDetail={openDetail} query={query} setQuery={(value) => { setQuery(value); setRequestPage(1) }} filter={filter} onFilterChange={(value) => { setFilter(value); setRequestPage(1) }} openRequest={openRequest} RequestTable={RequestTable} page={requestPage} pageSize={requestPageSize} onPageChange={setRequestPage} onPageSize={(size) => { setRequestPageSize(size); setRequestPage(1) }} /></Suspense>}
      {page === 'users' && admin && <Suspense fallback={<div className="empty-state"><div className="spinner" />Memuat pengguna…</div>}><PenggunaPage users={users} total={usersTotal} loading={loading} loadUsers={loadUsers} editUser={editUser} changeUser={changeUser} UserTable={UserTable} search={userSearch} onSearch={(value) => { setUserSearch(value); setUsersPage(1) }} page={usersPage} pageSize={usersPageSize} onPageChange={setUsersPage} onPageSize={(size) => { setUsersPageSize(size); setUsersPage(1) }} /></Suspense>}
      {page === 'departments' && admin && <Suspense fallback={<div className="empty-state"><div className="spinner" />Memuat perangkat daerah…</div>}><PerangkatDaerahPage departments={departments} total={departmentsTotal} loading={loading} loadDepartments={loadDepartments} editDepartment={editDepartment} removeDepartment={removeDepartment} DepartmentTable={DepartmentTable} search={departmentSearch} onSearch={(value) => { setDepartmentSearch(value); setDepartmentsPage(1) }} page={departmentsPage} pageSize={departmentsPageSize} onPageChange={setDepartmentsPage} onPageSize={(size) => { setDepartmentsPageSize(size); setDepartmentsPage(1) }} /></Suspense>}
      {page === 'profile' && <Suspense fallback={<div className="empty-state"><div className="spinner" />Memuat profil…</div>}><ProfilPage user={user} roleLabel={roleLabel} logout={logout} /></Suspense>}
    </div></main><Toast toast={toast} close={() => setToast(null)} />
    {modal?.type === 'request' ? <RequestModal item={modal.item} onSubmit={modal.handler} onClose={() => setModal(null)} /> : modal && <Modal key={modal.title} title={modal.title} fields={modal.fields} initial={modal.initial} submitLabel={modal.labelText} onSubmit={modal.handler} onClose={() => setModal(null)} />}
    {route.detailId && <RequestDetail item={detail && String(detail.id) === route.detailId ? detail : { loading: true, id: route.detailId }} history={history} close={closeDetail} actions={detail?.loading ? [] : actionsFor(detail || {})} download={async (file) => { try { const blob = await api(`/api/permintaan/${route.detailId}/attachments/${file.id}/download`, { responseType: 'blob' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.nama_file; a.click(); URL.revokeObjectURL(a.href) } catch (e) { notify(e.message, 'error') } }} />}
  </div>
}

function RequestDetail({ item, history, close, actions, download }) { if (item.loading) return <div className="modal-backdrop"><section className="modal detail-modal"><div className="empty-state"><div className="spinner" />Memuat detail…</div></section></div>; return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && close()}><section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><header className="modal-head"><div><p className="eyebrow">{item.nomor || `PERMINTAAN #${item.id}`}</p><h2 id="detail-title">{item.judul}</h2></div><button className="icon-button" onClick={close} aria-label="Tutup detail"><MdClose aria-hidden="true" /></button></header><div className="detail-body"><div className="detail-main"><span className={`status-badge ${statusTone[item.status] || 'muted'}`}><i />{item.status_label || statuses[item.status]}</span><h3>Deskripsi</h3><p className="preserve-lines">{item.deskripsi || 'Tidak ada deskripsi.'}</p><div className="detail-meta"><span>Perangkat daerah<b>{item.perangkat_daerah?.nama || '—'}</b></span><span>Pemohon<b>{item.pemohon?.nama || '—'}</b></span><span>Developer<b>{item.developer?.nama || 'Belum ditugaskan'}</b></span><span>Target tanggal<b>{item.target_tanggal || '—'}</b></span></div>{item.lampiran?.length > 0 && <><h3>Lampiran</h3><div className="attachment-list">{item.lampiran.map((f) => <button className="attachment-link" key={f.id} onClick={() => download(f)}><span className="attachment-filename">{f.nama_file}</span><span className="attachment-action"><MdFileDownload aria-hidden="true" /> Unduh</span></button>)}</div></>}<h3>Riwayat aktivitas</h3>{history.length ? <div className="timeline">{history.map((h) => <div className="timeline-item" key={h.id}><i /><div><b>{statuses[h.status_ke] || h.status_ke || 'Catatan'}</b><small>{h.aktor?.nama || 'Sistem'} · {h.waktu ? new Date(h.waktu).toLocaleString('id-ID') : '—'}</small>{h.catatan && <p>{h.catatan}</p>}</div></div>)}</div> : <p className="muted-text">Belum ada riwayat status.</p>}</div><aside className="detail-actions"><h3>Tindakan</h3>{actions.length ? actions.map(([name, fn]) => <button key={name} className={`button ${name === 'Tolak' || name === 'Hapus' ? 'danger' : 'secondary'} full`} onClick={fn}>{name}</button>) : <p className="muted-text">Tidak ada tindakan untuk role atau status ini.</p>}<button className="text-button" onClick={close}><MdArrowBack aria-hidden="true" /> Kembali ke daftar</button></aside></div></section></div> }
export default App
