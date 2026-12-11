export default function ProfilPage({ user, roleLabel, logout }) {
  const role = (user?.roles?.[0] || '').toLowerCase()
  return <>
    <div className="page-heading"><div><p className="eyebrow">AKUN</p><h1>Profil pengguna</h1><p className="muted-text">Informasi akun yang sedang digunakan.</p></div></div>
    <section className="profile-card"><div className="profile-avatar">{(user.nama || 'U')[0]}</div><div><h2>{user.nama}</h2><p className="muted-text">@{user.username}</p><span className="role-chip">{roleLabel[role] || role}</span></div><div className="profile-info"><span>Email</span><b>{user.email || '—'}</b><span>Perangkat daerah</span><b>{user.perangkat_daerah?.nama || user.perangkat_daerah_id || '—'}</b></div><button className="button secondary" onClick={logout}>Keluar dari akun</button></section>
  </>
}
