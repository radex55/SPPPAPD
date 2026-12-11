import { MdAdd, MdBusiness, MdRefresh } from 'react-icons/md'

export default function PerangkatDaerahPage({ departments, total, loading, loadDepartments, editDepartment, removeDepartment, DepartmentTable, search, onSearch, page, pageSize, onPageChange, onPageSize }) {
  return <>
    <div className="page-heading"><div><p className="eyebrow">ADMINISTRASI</p><h1>Perangkat daerah</h1><p className="muted-text">Kelola organisasi yang menggunakan layanan.</p></div><button className="button primary" onClick={() => editDepartment()}><MdAdd aria-hidden="true" /> Tambah perangkat daerah</button></div>
    <div className="toolbar"><span className="searchbox"><MdBusiness aria-hidden="true" /> {total} perangkat daerah</span><button className="button secondary" onClick={loadDepartments}><MdRefresh aria-hidden="true" /> Perbarui</button></div>
    <DepartmentTable items={departments} total={total} loading={loading} edit={editDepartment} remove={removeDepartment} search={search} onSearch={onSearch} page={page} pageSize={pageSize} onPageChange={onPageChange} onPageSize={onPageSize} />
  </>
}
