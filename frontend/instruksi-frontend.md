# HERMES CLI — IMPLEMENTASI FRONTEND ADMIN PANEL SPPAPD

## 1. IDENTITAS DAN TARGET PEKERJAAN

Anda bertugas mengimplementasikan frontend Admin Panel untuk aplikasi Sistem Pengelolaan Permintaan Pengembangan Aplikasi Perangkat Daerah (SPPPAPD).

Target:
- Selesaikan implementasi dalam waktu 1–2 jam.
- Jangan berhenti hanya karena menemukan error atau kendala.
- Kerjakan fitur secara berurutan berdasarkan prioritas.
- Jangan menunggu konfirmasi untuk keputusan teknis yang dapat ditentukan dari kode dan dokumentasi.
- Jangan mengarang endpoint, parameter, struktur response, atau aturan bisnis.
- Pastikan implementasi dapat dijalankan dan lakukan verifikasi setelah perubahan.

## 2. BATASAN DIREKTORI — WAJIB DIPATUHI

Lokasi proyek:

`D:\Dokumen\DISKOMINFO\seleksi`

Folder yang boleh dimodifikasi HANYA:

`D:\Dokumen\DISKOMINFO\seleksi\frontend`

Anda boleh membaca folder lain untuk memahami arsitektur, implementasi backend, konfigurasi, dan aturan bisnis.

Namun, DILARANG mengubah:
- backend/
- mobile/
- docker/
- docs/
- instruksi-aplikasi/
- docker-compose.yml
- README.md
- file lain di luar frontend/

Semua perubahan kode, konfigurasi, dependency, dan dokumentasi hasil pekerjaan harus berada di dalam folder frontend.

Jangan membuat perubahan backend untuk mengatasi masalah frontend. Jika ada keterbatasan backend, dokumentasikan sebagai temuan.

## 3. DOKUMENTASI YANG WAJIB DIBACA

Baca dan pahami:

1. README:
   `D:\Dokumen\DISKOMINFO\seleksi\README.md`

2. Dokumentasi API Postman:
   `D:\Dokumen\DISKOMINFO\seleksi\docs\postman\docs Aria Deki Saputra.postman_collection.json`

3. Kode backend yang relevan sebagai referensi read-only, terutama:
   - Routes API.
   - Controller.
   - Request validation.
   - Resource dan response JSON.
   - Middleware autentikasi.
   - Tenant Token.
   - User Bearer Token.
   - Role dan permission.
   - Aturan status permintaan.
   - Upload dan download lampiran.

Jangan hanya membaca nama endpoint. Periksa method, URL, header, parameter, body, tipe data, dan response aktual.

Jika dokumentasi Postman tidak memberikan contoh response yang lengkap, periksa implementasi backend. Jangan membuat asumsi sendiri.

## 4. TEKNOLOGI DAN ARSITEKTUR

Periksa terlebih dahulu struktur dan teknologi frontend yang sudah ada.

Frontend menggunakan ReactJS dan Vite. Jangan mengganti stack tanpa alasan teknis yang kuat.

Target arsitektur:

**SSR + BFF (Backend for Frontend), jika kompatibel dengan kondisi proyek.**

Pahami perbedaannya:
- SSR bertugas melakukan rendering halaman di server.
- BFF bertugas menjadi perantara request frontend ke Laravel API.
- Keduanya dapat digunakan bersama, tetapi bukan mekanisme yang sama.

Jika SSR dapat diterapkan tanpa migrasi besar dan risiko berlebihan, gunakan SSR.

Jika SSR tidak realistis untuk diselesaikan dalam target waktu, pertahankan arsitektur frontend yang ada dan implementasikan BFF server-side. Jangan mengklaim SPA+BFF sebagai SSR.

### Arsitektur komunikasi yang wajib dicapai

Browser:
- Hanya melakukan XHR/Fetch ke endpoint frontend sendiri.
- Tidak boleh memanggil Laravel API secara langsung.
- Tidak boleh mengetahui Tenant Token atau User Bearer Token.

Frontend Server / BFF:
- Menerima request dari browser.
- Memvalidasi sesi dan hak akses.
- Mengambil kredensial dari penyimpanan server-side.
- Meneruskan request ke Laravel REST API.
- Mengembalikan response Laravel kepada browser secara aman.

Laravel API:
- Tetap menjadi sumber utama autentikasi, otorisasi, validasi, dan business logic.
- Tidak boleh dilewati dengan mengimplementasikan ulang aturan bisnis di frontend.

Contoh alur:

Browser → XHR `/api/permintaan` → Frontend BFF → Laravel API → Frontend BFF → Browser.

Semua request yang memerlukan Tenant Token dan Bearer Token harus diteruskan server-side.

### Larangan kebocoran token

Tenant Token dan User Bearer Token:
- Tidak boleh masuk ke JavaScript browser.
- Tidak boleh masuk ke HTML hasil rendering.
- Tidak boleh masuk ke JavaScript bundle.
- Tidak boleh disimpan di localStorage.
- Tidak boleh disimpan di sessionStorage.
- Tidak boleh dikirim sebagai header browser menuju frontend.
- Tidak boleh dicetak di console atau log yang dapat diakses pengguna.
- Tidak boleh dimasukkan ke URL atau query string.

Simpan kredensial pada sisi server dengan mekanisme penyimpanan sesi yang sesuai.

Browser cukup menggunakan cookie sesi dengan konfigurasi:
- HttpOnly.
- Secure pada lingkungan HTTPS.
- SameSite yang sesuai.
- Path dan masa berlaku yang dibatasi.

Terapkan perlindungan CSRF untuk operasi yang menggunakan cookie sesi. Validasi Origin/Referer atau mekanisme CSRF token sesuai arsitektur.

Jangan mengandalkan CORS sebagai pengganti autentikasi dan CSRF protection.

## 5. UUID PERMANEN UNTUK IDENTITAS DEVICE

Implementasikan UUID sebagai identitas unik instalasi browser atau profil browser.

Tujuan:
- Membedakan browser/device yang mengakses aplikasi.
- Mempertahankan identitas yang sama ketika pengguna membuka ulang aplikasi.
- Menggunakan identitas yang konsisten pada request berikutnya.

### Ketentuan implementasi

1. Gunakan `crypto.randomUUID()` untuk membuat UUID.
2. Simpan UUID di `localStorage`.
3. Gunakan satu key yang konsisten, misalnya:

   `spppapd_device_id`

4. Ketika aplikasi dimuat:
   - Periksa apakah UUID sudah tersedia.
   - Jika tersedia dan valid, gunakan UUID tersebut.
   - Jika belum tersedia, buat UUID baru.
   - Simpan UUID baru ke localStorage.
   - Jangan membuat UUID baru pada setiap request.
   - Jangan mengganti UUID ketika halaman di-refresh atau pengguna login ulang.

5. Sertakan UUID pada request browser menuju BFF menggunakan header khusus, misalnya:

   `X-Device-ID`

6. BFF harus memvalidasi format UUID sebelum meneruskannya atau menggunakannya.

7. Jangan menerima nilai UUID secara membabi buta. Tolak format yang tidak valid.

8. Jangan memperlakukan UUID sebagai:
   - Password.
   - Access token.
   - Refresh token.
   - Bukti autentikasi.
   - Pengganti otorisasi.

9. Autentikasi tetap menggunakan sesi dan token server-side.

10. Jangan pernah mempercayai UUID sebagai bukti bahwa request benar-benar berasal dari device tertentu. Nilai localStorage dapat dimodifikasi pengguna.

11. Tangani kondisi browser tidak mendukung `crypto.randomUUID()` dengan fallback yang aman menggunakan Web Crypto API. Jangan menggunakan `Math.random()` untuk menghasilkan identitas.

12. Jika localStorage tidak tersedia atau diblokir, tampilkan penanganan error yang sesuai dan jangan diam-diam membuat identitas baru pada setiap request.

Catatan: UUID ini membedakan profil browser pada perangkat, bukan identitas perangkat keras yang tidak dapat berubah. Menghapus data browser, menggunakan browser lain, atau profil berbeda dapat menghasilkan UUID baru.

## 6. CONTENT SECURITY POLICY (CSP) DAN PERLINDUNGAN XSS

Keamanan CSP merupakan persyaratan wajib, bukan tambahan opsional.

Implementasikan Content Security Policy yang ketat dan sesuai dengan arsitektur frontend.

### Kebijakan CSP

Gunakan pendekatan deny-by-default.

Kebijakan minimal harus mempertimbangkan:

- `default-src 'self'`
- `script-src 'self'` dengan nonce atau hash yang valid apabila diperlukan.
- `style-src 'self'` dengan nonce atau hash jika diperlukan.
- `img-src 'self' data: blob:` hanya jika memang dibutuhkan.
- `font-src 'self'`
- `connect-src 'self'`
- `object-src 'none'`
- `base-uri 'self'`
- `form-action 'self'`
- `frame-ancestors 'none'`
- `upgrade-insecure-requests` pada lingkungan HTTPS.

Jangan menyalin kebijakan secara membabi buta. Sesuaikan dengan kebutuhan runtime, asset, SSR, dan dependency yang benar-benar digunakan.

### Larangan CSP

Hindari:
- `unsafe-eval`
- `unsafe-inline` untuk script.
- Wildcard sumber script yang tidak diperlukan.
- Mengizinkan domain eksternal tanpa alasan.
- Mematikan CSP hanya agar aplikasi berjalan.

Jika dependency atau framework memerlukan pengecualian:
- Cari penyebab sebenarnya.
- Gunakan nonce atau hash jika memungkinkan.
- Batasi pengecualian hanya pada kebutuhan tersebut.
- Dokumentasikan alasan teknisnya.

Jangan menurunkan keamanan CSP untuk mengatasi error tanpa analisis.

### XSS Protection

Terapkan:
1. Hindari penggunaan `dangerouslySetInnerHTML`.
2. Jangan memasukkan input pengguna langsung sebagai HTML.
3. Gunakan escaping dan rendering teks bawaan React.
4. Jika HTML dari sumber eksternal benar-benar diperlukan, gunakan sanitizer yang terpelihara dan konfigurasi allowlist.
5. Validasi data pada server.
6. Jangan menganggap validasi frontend sebagai perlindungan keamanan.
7. Jangan menampilkan error backend dengan merender HTML mentah.
8. Pastikan nama, deskripsi, catatan progres, alasan penolakan, dan konten pengguna lain ditampilkan sebagai teks aman.
9. Pastikan URL lampiran dan tautan eksternal divalidasi.
10. Hindari event handler inline.

CSP merupakan lapisan pertahanan tambahan, bukan pengganti sanitasi output dan secure coding.

### Penerapan CSP

Utamakan mengirim CSP melalui HTTP response header dari server frontend.

Jika menggunakan SSR, gunakan nonce unik per response dan pastikan nonce yang sama diterapkan secara konsisten pada script yang diizinkan.

Jika menggunakan BFF tanpa SSR, terapkan CSP pada response HTML dan seluruh route yang relevan.

Jangan hanya menambahkan meta CSP jika HTTP header dapat diterapkan.

Sediakan konfigurasi berbeda untuk development dan production. Development tidak boleh menjadi alasan untuk menghilangkan seluruh perlindungan tanpa batas.

Verifikasi CSP melalui response header dan browser console.

Jika memungkinkan, aktifkan `Content-Security-Policy-Report-Only` terlebih dahulu untuk mengidentifikasi resource yang dibutuhkan, kemudian terapkan kebijakan enforce yang ketat.

## 7. ROLE DAN AKSES ADMIN PANEL

Admin Panel hanya boleh diakses oleh role:

- `admin`
- `developer`
- `operator`

Role `god` TIDAK BOLEH dapat mengakses frontend Admin Panel ini.

Jangan menyamakan role `god` dengan admin.

Aturan:
- Operator hanya dapat mengakses data permintaan miliknya.
- Developer hanya dapat mengakses permintaan yang ditugaskan kepadanya.
- Admin dapat mengelola data sesuai permission backend.
- Permission dan role harus tetap divalidasi di backend.
- Jangan hanya menyembunyikan menu atau tombol berdasarkan role.
- Jangan mengandalkan proteksi route frontend sebagai otorisasi utama.

Jika role tidak sesuai, tolak akses dan arahkan pengguna ke halaman yang tepat.

## 8. FITUR YANG HARUS DIIMPLEMENTASIKAN

Gunakan dokumentasi Postman dan kode backend sebagai acuan utama.

### A. Authentication
- Login.
- Logout.
- Memeriksa sesi pengguna.
- Menampilkan informasi pengguna aktif.
- Menangani sesi kedaluwarsa.
- Menangani akses yang ditolak.
- Menjaga token tetap di server.

Endpoint referensi:
- `POST /api/login`
- `POST /api/logout`
- `GET /api/me`

### B. Dashboard
- Ringkasan sesuai role.
- Statistik permintaan.
- Status permintaan.
- Informasi tugas developer.
- Data harus sesuai hak akses pengguna.

Jangan membuat statistik palsu jika endpoint tidak tersedia. Gunakan data dari endpoint yang benar-benar tersedia atau tampilkan informasi yang memang dapat diperoleh.

### C. Pengelolaan Pengguna
Implementasikan sesuai endpoint dan permission:
- Daftar pengguna.
- Detail pengguna.
- Tambah pengguna.
- Edit pengguna.
- Hapus pengguna.
- Ubah status pengguna.
- Ubah role.
- Ubah password.

### D. Pengelolaan Perangkat Daerah
- Daftar perangkat daerah.
- Detail perangkat daerah.
- Tambah.
- Edit.
- Hapus.

### E. Pengelolaan Permintaan
- Daftar permintaan.
- Detail permintaan.
- Buat permintaan.
- Edit permintaan.
- Hapus permintaan.
- Submit permintaan.
- Verifikasi.
- Tolak dengan alasan wajib.
- Atur prioritas.
- Assign developer.
- Mulai pengerjaan.
- Catatan progres.
- Selesaikan pengerjaan.
- Riwayat status.
- Lampiran.
- Download lampiran.

Patuhi lifecycle status yang berlaku di backend. Jangan membuat transisi status sendiri.

### F. Upload Lampiran

Ketentuan:
- Maksimal 2 MB per file.
- Maksimal 10 file per permintaan.
- Ikuti format file yang diterima backend.
- Gunakan `multipart/form-data`.
- Jangan mengubah format request yang ditetapkan API.
- Tampilkan progres upload jika memungkinkan.
- Tampilkan error validasi file dengan jelas.
- Jangan mengklaim upload berhasil sebelum server memberikan response sukses.

## 9. PENANGANAN ERROR — WAJIB KONSISTEN

Buat satu mekanisme terpusat untuk menangani error seluruh aplikasi.

Jangan membuat setiap halaman menangani error dengan cara yang berbeda-beda.

### HTTP 401 — Unauthorized
- Periksa sesi.
- Jika sesi kedaluwarsa, bersihkan state autentikasi.
- Arahkan ke login.
- Tampilkan pesan sesi telah berakhir.
- Jangan melakukan redirect loop.

### HTTP 403 — Forbidden
- Tampilkan informasi akses ditolak.
- Jangan menganggap pengguna logout.
- Jangan menampilkan data yang tidak memiliki izin untuk diakses.

### HTTP 404 — Not Found
- Tampilkan halaman atau pesan data tidak ditemukan.
- Jangan menampilkan stack trace.

### HTTP 422 — Validation Error
- Baca seluruh error validasi dari Laravel.
- Tampilkan error pada field yang sesuai.
- Tampilkan ringkasan error.
- Fokuskan perhatian ke field pertama yang tidak valid.
- Pertahankan input pengguna yang masih aman.
- Hilangkan pesan error ketika field telah diperbaiki.
- Jangan hanya menampilkan pesan generik.
- Jangan mengasumsikan semua response 422 mempunyai struktur yang sama tanpa memeriksa implementasi backend.

### HTTP 429 — Too Many Requests
- Tampilkan informasi bahwa request terlalu banyak.
- Hormati `Retry-After` jika tersedia.

### HTTP 500–599
- Tampilkan pesan aman.
- Jangan menampilkan detail internal server, query SQL, stack trace, atau token.
- Catat informasi diagnostik secara aman di sisi server.

### Network Error dan Timeout
- Tampilkan pesan koneksi bermasalah.
- Sediakan mekanisme mencoba kembali.
- Jangan otomatis mengulang operasi yang berpotensi membuat data duplikat tanpa memastikan keamanan retry.

### Success
- Tampilkan notifikasi hanya setelah server benar-benar mengembalikan keberhasilan.
- Jangan mengubah state menjadi sukses sebelum response valid diterima.

## 10. UI DAN UX

Buat Admin Panel yang:
- Responsif desktop dan mobile.
- Memiliki sidebar navigasi.
- Memiliki header dan informasi pengguna.
- Memiliki dashboard.
- Memiliki tabel data.
- Memiliki pencarian dan filter sesuai kebutuhan.
- Memiliki pagination.
- Memiliki form validasi.
- Memiliki modal konfirmasi untuk operasi penting.
- Memiliki loading state.
- Memiliki empty state.
- Memiliki error state.
- Memiliki notifikasi sukses dan gagal.

Pastikan:
- Tidak ada tombol yang hanya menjadi dekorasi.
- Tidak ada menu yang mengarah ke halaman kosong tanpa penjelasan.
- Tidak ada data dummy yang ditampilkan seolah-olah data asli.
- Tidak ada tombol submit yang dapat diproses berkali-kali saat request berjalan.
- Tampilan status konsisten.
- Form tidak kehilangan input tanpa alasan.
- Navigasi sesuai role dan permission.

## 11. RENCANA WAKTU — MAKSIMAL 1–2 JAM

Prioritaskan implementasi dengan urutan berikut.

### Menit 0–10: Audit
- Baca README.
- Baca Postman Collection.
- Periksa struktur frontend.
- Periksa package.json.
- Periksa arsitektur backend secara read-only.
- Identifikasi endpoint dan response.

### Menit 10–30: Fondasi
- Implementasi BFF.
- Implementasi session management.
- Implementasi server-side forwarding.
- Pastikan token tidak bocor ke browser.
- Implementasi device UUID.
- Implementasi error handler terpusat.
- Implementasi CSP dan perlindungan CSRF.

### Menit 30–75: Fitur inti
- Login dan logout.
- Session handling.
- Dashboard.
- Daftar permintaan.
- Detail permintaan.
- Form permintaan.
- Proses status sesuai role.

### Menit 75–100: Fitur pendukung
- Pengguna.
- Perangkat daerah.
- Riwayat.
- Lampiran.
- Upload dan download.
- Responsif dan penyempurnaan UI.

### Menit 100–120: Verifikasi
- Jalankan frontend.
- Periksa build.
- Periksa error console.
- Periksa request browser.
- Periksa CSP.
- Periksa alur autentikasi.
- Periksa akses berdasarkan role.
- Periksa error handling.
- Periksa UUID tetap sama setelah refresh.

Jika waktu terbatas, prioritaskan fondasi keamanan, autentikasi, dashboard, dan pengelolaan permintaan. Jangan mengorbankan keamanan untuk mengejar jumlah fitur.

## 12. ATURAN KERJA — JANGAN BERHENTI

Anda harus bekerja secara mandiri dan berkelanjutan.

Jika menemukan kendala:
1. Identifikasi penyebab.
2. Periksa kode dan dokumentasi terkait.
3. Cari solusi yang tetap berada dalam batas folder frontend.
4. Implementasikan solusi.
5. Verifikasi.
6. Lanjutkan ke fitur berikutnya.

Jika satu fitur tidak dapat diselesaikan:
- Jangan menghentikan seluruh pekerjaan.
- Catat kendalanya.
- Kerjakan fitur berikutnya yang tidak bergantung pada kendala tersebut.
- Kembali ke fitur yang tertunda jika waktu memungkinkan.

Dilarang:
- Menunggu persetujuan untuk keputusan teknis rutin.
- Menghentikan pekerjaan hanya karena satu endpoint bermasalah.
- Mengubah backend.
- Mengarang response API.
- Menghapus fitur lama tanpa alasan.
- Mengklaim fitur berhasil tanpa verifikasi.
- Menghilangkan CSP atau perlindungan keamanan agar aplikasi sekadar berjalan.

## 13. VERIFIKASI AKHIR

Sebelum menyatakan selesai, periksa:

### Arsitektur
- Browser hanya mengakses endpoint frontend sendiri.
- Frontend server meneruskan request ke Laravel.
- Tenant Token dan Bearer Token hanya digunakan server-side.
- Tidak ada request browser langsung ke Laravel API.
- Jika SSR diterapkan, halaman benar-benar dirender server-side.

### UUID
- UUID dibuat satu kali ketika belum tersedia.
- UUID disimpan di localStorage.
- UUID tetap sama setelah refresh.
- UUID tetap sama setelah logout dan login kembali.
- UUID tidak digunakan sebagai kredensial autentikasi.

### Keamanan
- CSP dikirim melalui HTTP response header.
- Tidak ada pelanggaran CSP yang tidak ditangani.
- Tidak ada penggunaan `unsafe-eval`.
- Tidak ada penggunaan `unsafe-inline` untuk script tanpa alasan yang benar-benar diperlukan.
- Input pengguna tidak dirender sebagai HTML mentah.
- CSRF protection diterapkan.
- Cookie sesi menggunakan konfigurasi yang tepat.
- Token tidak bocor ke browser, HTML, bundle, localStorage, atau sessionStorage.

### Fitur
- Login dan logout.
- Role dan akses.
- Dashboard.
- Pengelolaan permintaan.
- Pengelolaan pengguna.
- Perangkat daerah.
- Upload dan download.
- Penanganan error 401, 403, 404, 422, 429, 5xx, dan network error.

### Build
- Jalankan perintah build yang sesuai dengan package.json.
- Perbaiki error build yang ditemukan.
- Jangan menyatakan build berhasil jika belum menjalankannya.

## 14. LAPORAN HASIL

Setelah pekerjaan selesai atau batas waktu tercapai, buat laporan singkat berisi:

1. Fitur yang berhasil dibuat.
2. Fitur yang belum selesai.
3. File yang dibuat dan diubah.
4. Arsitektur SSR/BFF yang benar-benar diterapkan.
5. Cara penyimpanan Tenant Token dan User Bearer Token.
6. Implementasi UUID dan localStorage.
7. Implementasi CSP dan perlindungan XSS.
8. Hasil build dan verifikasi.
9. Error yang masih tersisa.
10. Kendala yang memerlukan perubahan backend, jika ada.

**PRINSIP UTAMA: Kerjakan frontend sampai hasil terbaik dalam waktu 1–2 jam. Jangan berhenti karena kendala kecil. Jangan mengubah folder selain frontend. Keamanan token, CSP, CSRF, XSS, dan validasi akses tidak boleh dikorbankan demi kecepatan.**