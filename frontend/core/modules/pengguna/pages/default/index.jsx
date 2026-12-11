import { MdAdd, MdPeople, MdRefresh } from 'react-icons/md'

export default function PenggunaPage({ users, total, loading, loadUsers, editUser, changeUser, UserTable, search, onSearch, page, pageSize, onPageChange, onPageSize }) {
  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMINISTRASI</p><h1>Pengguna</h1><p className="muted-text">Kelola akun, role, dan status pengguna.</p></div><button className="button primary" onClick={() => editUser()}><MdAdd aria-hidden="true" /> Tambah pengguna</button></div>
    <div className="toolbar"><span className="searchbox"><MdPeople aria-hidden="true" /> {total} pengguna</span><button className="button secondary" onClick={loadUsers}><MdRefresh aria-hidden="true" /> Perbarui</button></div>
    <UserTable items={users} total={total} loading={loading} edit={editUser} change={changeUser} search={search} onSearch={onSearch} page={page} pageSize={pageSize} onPageChange={onPageChange} onPageSize={onPageSize} />
  </>
}
