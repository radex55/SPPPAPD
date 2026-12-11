export const statuses = { draft: 'Draft', diajukan: 'Diajukan', diverifikasi: 'Diverifikasi', ditolak: 'Ditolak', disetujui: 'Disetujui', dikerjakan: 'Dikerjakan', selesai: 'Selesai' }
export const statusTone = { draft: 'muted', diajukan: 'blue', diverifikasi: 'violet', ditolak: 'red', disetujui: 'amber', dikerjakan: 'cyan', selesai: 'green' }
export const roleLabel = { admin: 'Administrator', developer: 'Developer', operator: 'Operator' }
export const roleOf = (user) => (user?.roles?.[0] || '').toLowerCase()
export const fieldLabel = (key) => ({ judul: 'Judul', jenis: 'Jenis permintaan', deskripsi: 'Deskripsi', target_tanggal: 'Target tanggal', catatan: 'Catatan', prioritas: 'Prioritas', developer_id: 'Developer', nama: 'Nama lengkap', username: 'Username', email: 'Email', password: 'Password', password_confirmation: 'Konfirmasi password', role: 'Role', perangkat_daerah_id: 'Perangkat daerah', kode: 'Kode' }[key] || key.replaceAll('_', ' '))
