import { MdArrowForward, MdAssignment, MdBuild, MdCheckCircle, MdHourglassEmpty, MdRefresh } from 'react-icons/md'

export default function DashboardPage({ user, requests, counts, loadRequests, setPage, openDetail, loading, Stat, RequestTable }) {
  return <>
    <div className="page-heading"><div><p className="eyebrow">DASHBOARD</p><h1>Selamat datang, {user.nama?.split(' ')[0] || user.username}</h1><p className="muted-text">Ringkasan aktivitas permintaan pengembangan aplikasi.</p></div><button className="button secondary" onClick={loadRequests}><MdRefresh aria-hidden="true" /> Perbarui</button></div>
    <div className="stat-grid"><Stat label="Total permintaan" value={requests.length} icon={MdAssignment} tone="blue" /><Stat label="Menunggu verifikasi" value={counts.diajukan || 0} icon={MdHourglassEmpty} tone="amber" /><Stat label="Sedang dikerjakan" value={counts.dikerjakan || 0} icon={MdBuild} tone="violet" /><Stat label="Selesai" value={counts.selesai || 0} icon={MdCheckCircle} tone="green" /></div>
    <RequestTable requests={requests.slice(0, 6)} loading={loading} open={openDetail} compact />
    <div className="table-footer-link"><button className="text-button" onClick={() => setPage('requests')}>Lihat semua permintaan <MdArrowForward aria-hidden="true" /></button></div>
  </>
}
