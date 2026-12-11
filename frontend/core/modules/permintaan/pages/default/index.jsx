import { MdAdd } from 'react-icons/md'

export default function PermintaanPage({ developer, operator, requests, loading, openDetail, query, setQuery, filter, onFilterChange, openRequest, RequestTable, page, pageSize, total, onPageChange, onPageSize }) {
  return <>
    <div className="page-heading"><div><p className="eyebrow">MANAJEMEN</p><h1>{developer ? 'Tugas saya' : 'Permintaan'}</h1><p className="muted-text">Pantau status, detail, dan tindak lanjut permintaan.</p></div>{operator && <button className="button primary" onClick={() => openRequest()}><MdAdd aria-hidden="true" /> Buat permintaan</button>}</div>
    <RequestTable requests={requests} loading={loading} open={openDetail} page={page} pageSize={pageSize} total={total} onPageChange={onPageChange} onPageSize={onPageSize} search={query} onSearch={setQuery} filter={filter} onFilterChange={onFilterChange} />
  </>
}
