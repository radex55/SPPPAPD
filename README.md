# SPPPAPD

## Sistem Pengelolaan Permintaan Pengembangan Aplikasi Perangkat Daerah

Repository: [https://github.com/radex55/SPPPAPD](https://github.com/radex55/SPPPAPD)

Aplikasi untuk mengelola pengajuan, verifikasi, penugasan, pemantauan, dan penyelesaian permintaan pengembangan aplikasi dari perangkat daerah.

---

## 1. Identitas dan Teknologi

| Komponen                 | Teknologi                    | Versi    |
| ------------------------ | ---------------------------- | -------- |
| Backend                  | PHP                          | 8.5.13   |
| Backend Framework        | Laravel                      | 13.46.0  |
| Admin Backoffice Backend | Filament                     | 5.12.5   |
| Database                 | MariaDB                      | 12.3     |
| Frontend Web             | ReactJS + Vite               | 1.0.0    |
| Runtime Frontend         | Node.js                      | 26.14.0  |
| Mobile                   | Android Native (Java/Kotlin) | 26.12.10 |
| API Authentication       | Laravel Sanctum              | 4.x      |
| Containerization         | Docker dan Docker Compose    | 29.10.1  |

**Nama peserta:** ARIA DEKI SAPUTRA

## 2. Gambaran Umum

SPPPAPD merupakan sistem pengelolaan permintaan pengembangan aplikasi yang digunakan oleh perangkat daerah dan Diskominfo.

Sistem memiliki tiga kelompok aplikasi:

1. **Frontend Web:** aplikasi publik untuk pengguna, seperti operator, yang berkomunikasi dengan backend melalui REST API.
2. **Backend Laravel:** pusat pemrosesan bisnis, autentikasi, otorisasi, validasi, REST API, dan pengelolaan database.
3. **Mobile Android:** aplikasi native untuk mengakses data permintaan dan menjalankan tindakan sesuai hak akses pengguna.

Selain itu, backend menyediakan Backoffice menggunakan Filament untuk administrasi dan pengelolaan data.

Frontend web dan aplikasi mobile tidak memiliki koneksi langsung ke database. Seluruh pertukaran data dilakukan melalui backend.

## 3. Arsitektur Sistem

```mermaid
flowchart TB
    subgraph CLIENT["Client Applications"]
        WEB["Frontend Web - ReactJS / Vite"]
        MOBILE["Mobile Android - Java / Kotlin"]
    end

    subgraph SERVER["Backend Server"]
        API["REST API - Laravel"]
        FILAMENT["Backoffice - Filament"]
        SERVICE["Business Logic / Service / Policy"]
    end

    DB[("MariaDB 12.3")]

    WEB -->|"HTTP / JSON"| API
    MOBILE -->|"HTTP / JSON"| API
    FILAMENT --> SERVICE
    API --> SERVICE
    SERVICE --> DB
```

### Penjelasan komponen

**Frontend Web**

- Dibangun menggunakan ReactJS dan Vite.
- Digunakan oleh pengguna melalui browser.
- Mengakses data dan menjalankan operasi melalui REST API.
- Konfigurasi alamat backend berada di file `.env` frontend.
- Tidak mengakses database secara langsung.

**Mobile Android**

- Menggunakan pengembangan Android native dengan Java/Kotlin.
- Berkomunikasi dengan REST API Laravel.
- Alamat backend dikonfigurasi melalui `Helper.java`.
- Mendukung autentikasi, data permintaan, profil, dan konfirmasi tindakan berdasarkan role.

**Backend Laravel**

- Menangani seluruh aturan bisnis aplikasi.
- Menyediakan REST API untuk frontend dan mobile.
- Menangani autentikasi dan otorisasi.
- Menjalankan validasi dan transisi status permintaan.
- Menyimpan data ke MariaDB.
- Menyediakan Backoffice Filament.

**Database MariaDB**

- Menyimpan data pengguna, perangkat daerah, permintaan, riwayat status, lampiran, dan data pendukung lainnya.
- Hanya diakses oleh backend.

## 4. Role dan Hak Akses

| Role      | Hak akses utama                                                                                                 |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| GOD       | Akses penuh terhadap fitur dan data melalui Backoffice                                                          |
| Admin     | Mengelola pengguna dan perangkat daerah, memverifikasi, menolak, mengatur prioritas, serta menugaskan developer |
| Developer | Melihat permintaan yang ditugaskan, memulai pekerjaan, memperbarui progres, dan menyelesaikan pekerjaan         |
| Operator  | Membuat, mengubah, mengajukan, mengajukan ulang, serta memantau permintaan miliknya                             |

Pembatasan akses diterapkan pada backend menggunakan Laravel Policy, middleware, dan Spatie Laravel Permission.

Menyembunyikan tombol pada frontend bukan satu-satunya mekanisme keamanan. Backend tetap memvalidasi setiap tindakan.

## 5. Alur Bisnis Permintaan

```mermaid
flowchart TD
    A["OPERATOR"] --> B["Buat Draft"]
    B --> C["Lengkapi Data dan Lampiran"]
    C --> D["Ajukan Permintaan"]
    D --> E["ADMIN Memeriksa"]

    E -->|"Ditolak"| F["Alasan Penolakan Wajib"]
    F --> G["Operator Melakukan Revisi"]
    G --> H["Ajukan Ulang"]
    H --> E

    E -->|"Diverifikasi"| I["Atur Prioritas"]
    I --> J["Tugaskan Developer"]
    J --> K["DISETUJUI"]

    K --> L["DEVELOPER"]
    L --> M["DIKERJAKAN"]
    M --> N["Tambahkan Catatan Progres"]
    N --> O["SELESAI"]
    O --> P["Catatan Penyelesaian Wajib"]
```

### Status permintaan

| Status         | Penjelasan                              |
| -------------- | --------------------------------------- |
| `draft`        | Operator sedang membuat permintaan      |
| `diajukan`     | Permintaan telah diajukan               |
| `diverifikasi` | Admin telah memverifikasi permintaan    |
| `ditolak`      | Admin menolak permintaan dengan alasan  |
| `disetujui`    | Developer telah ditugaskan              |
| `dikerjakan`   | Developer sedang mengerjakan permintaan |
| `selesai`      | Developer telah menyelesaikan pekerjaan |

Ketentuan bisnis:

- Operator dapat mengubah permintaan berstatus draft atau ditolak.
- Penolakan wajib disertai alasan.
- Permintaan yang ditolak dapat diperbaiki dan diajukan ulang.
- Setiap pengajuan berhasil menambah jumlah pengajuan.
- Admin mengatur prioritas dan menetapkan developer.
- Penugasan developer mengubah status menjadi disetujui.
- Developer yang ditugaskan dapat memulai pekerjaan dan menambahkan catatan progres.
- Penyelesaian pekerjaan wajib memiliki catatan penyelesaian.
- Perubahan status dicatat dalam riwayat, termasuk pengguna, waktu, status sebelumnya, status berikutnya, dan catatan.

## 6. Fitur Aplikasi

### 6.1 Backend Laravel dan REST API

- Autentikasi API menggunakan Laravel Sanctum.
- Manajemen pengguna.
- Manajemen perangkat daerah.
- Manajemen permintaan.
- Draft, pengajuan, dan pengajuan ulang.
- Verifikasi dan penolakan permintaan.
- Pengaturan prioritas.
- Penugasan developer.
- Pengelolaan progres pekerjaan.
- Penyelesaian pekerjaan.
- Riwayat perubahan status.
- Pengelolaan lampiran.
- Validasi input dan transisi status.
- Pembatasan akses berdasarkan role dan kepemilikan data.

### 6.2 Backoffice Filament

Backoffice merupakan antarmuka administrasi yang berjalan pada backend Laravel.

Alamat:

```text
http://localhost:8000/backoffice
```

Fitur yang dikembangkan mencakup:

- Pengelolaan data perangkat daerah.
- Pengelolaan data permintaan.
- Daftar dan detail permintaan.
- Filter dan pencarian permintaan.
- Verifikasi permintaan.
- Penolakan permintaan.
- Pengaturan prioritas.
- Penugasan developer.
- Tampilan riwayat status.
- Tampilan dan unduhan lampiran privat.

### 6.3 Frontend Web

Frontend web merupakan aplikasi publik yang diakses pengguna melalui browser.

Teknologi:

- ReactJS.
- Vite.
- Node.js.

Frontend berkomunikasi dengan backend melalui REST API dan tidak memiliki koneksi langsung ke database.

Konfigurasi alamat API disimpan pada file `.env` frontend.

Daftar halaman dan fitur frontend mengikuti implementasi aktual pada source code.

### 6.4 Mobile Android

Aplikasi mobile dikembangkan menggunakan Android Native dengan Java/Kotlin.

Fitur yang tersedia dalam cakupan pengerjaan:

- Login pengguna.
- Menampilkan daftar permintaan.
- Menampilkan data permintaan sesuai hak akses.
- Mengubah profil pengguna.
- Konfirmasi tindakan sesuai role pengguna.
- Komunikasi dengan backend menggunakan REST API.
- Konfigurasi alamat backend melalui `Helper.java`.

**Batasan fitur mobile:**

Belum terdapat integrasi notifikasi internal seperti in-app messaging atau notifikasi perubahan status secara otomatis. Fitur tersebut belum diimplementasikan karena keterbatasan waktu pengerjaan.

Aplikasi mobile menggunakan mekanisme pengambilan data melalui REST API.

## 7. Kebutuhan Sistem

Persyaratan untuk menjalankan proyek:

- Docker Desktop atau Docker Engine.
- Docker Compose.
- Git.
- Browser modern.
- Koneksi internet untuk mengunduh dependency.

Runtime aplikasi disediakan melalui container Docker sesuai konfigurasi `docker-compose.yml`.

## 8. Struktur Repository

```text
SPPPAPD/
├── backend/
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── public/
│   ├── resources/
│   ├── routes/
│   ├── storage/
│   ├── tests/
│   ├── .env.example
│   └── composer.json
│
├── docker/
│
├── docs/
│   ├── erd.*
│   ├── postman/
│   ├── screenshots/
│   └── pernyataan-ai.md
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── .env.example
│   └── package.json
│
├── mobile/
│   └── Android Native source code
│
├── instruksi-aplikasi/
│
├── release/
│   └── *.apk
│
├── docker-compose.yml
└── README.md
```

## 9. Instalasi dan Menjalankan Aplikasi

Seluruh perintah Docker Compose dijalankan dari direktori root repository.

### 9.1 Clone Repository

```cmd
git clone https://github.com/radex55/SPPPAPD.git
cd SPPPAPD
```

### 9.2 Menjalankan Docker

```cmd
docker compose down
docker compose build --no-cache --progress=plain php
docker compose up -d
```

Periksa container:

```cmd
docker compose ps
```

### 9.3 Menyiapkan Backend Laravel

Salin file environment:

```cmd
copy backend\.env.example backend\.env
```

Sesuaikan konfigurasi database pada `backend/.env`:

```env
BASE_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=mariadb
DB_PORT=3306
DB_DATABASE=db_seleksi
DB_USERNAME=user_seleksi
DB_PASSWORD=password_seleksi
```

Install dependency:

```cmd
docker compose exec php composer install
```

Generate application key:

```cmd
docker compose exec php php artisan key:generate
```

Jalankan migrasi:

```cmd
docker compose exec php php artisan migrate
```

Jalankan seeder:

```cmd
docker compose exec php php artisan db:seed
```

Atau jika ingin menjalankan migrasi dan seeder sekaligus:

```cmd
docker compose exec php php artisan migrate --seed
```

Seeder harus menyediakan akun uji, perangkat daerah fiktif, permintaan contoh, dan riwayat status sesuai ketentuan tugas.

Backend dan REST API:

```text
http://localhost:8000
```

Backoffice Filament:

```text
http://localhost:8000/backoffice
```

### 9.4 Menyiapkan Frontend Web

Salin file environment:

```cmd
copy frontend\.env.example frontend\.env
```

Konfigurasi frontend:

```env
BASE_URL=http://localhost:5173
REST_API=http://localhost:8000
TOKEN_TENANT=
# PUBLIC_ORIGINS=https://fe.karin-sa.my.id,http://localhost:5173  # opsional; Compose sudah mengaturnya

```

Keterangan:

- `BASE_URL`: alamat frontend web.
- `REST_API`: alamat REST API Laravel.
- `PUBLIC_ORIGINS`: daftar origin yang diizinkan, dipisahkan koma. Docker Compose memasukkan domain publik serta `localhost` dan `127.0.0.1`; sesuaikan domain publik jika berbeda. BFF membandingkan Origin request dengan daftar tetap ini. `PUBLIC_ORIGIN` tetap didukung untuk satu origin.
- `TOKEN_TENANT`: token tenant yang diperoleh melalui pengelolaan API Client di backend. BFF memerlukannya sebagai konfigurasi server; variabel dari `backend/.env` tidak otomatis tersedia di container frontend.
- Di Docker Compose, frontend mengakses Laravel melalui `REST_API=http://nginx` (network service Docker), bukan `localhost:8000` yang menunjuk ke container frontend sendiri. `TRUST_PROXY=1` diaktifkan untuk menerima host/protokol HTTPS dari Cloudflare Tunnel/reverse proxy.
- Saat menjalankan frontend langsung dari host, atur `REST_API=http://localhost:8000`; set `TRUST_PROXY=1` hanya jika host berada di belakang trusted HTTPS proxy.
- Letakkan token tenant aktif di `frontend/.env` sebagai `TOKEN_TENANT=...` atau environment service frontend. Jangan gunakan prefix `VITE_`, jangan commit atau bagikan nilai token. Setelah mengubah `.env`, restart service frontend.

Alur request: browser memanggil endpoint same-origin `/api/*` pada BFF (`server/dev.js`/`server/prod.js`). Login browser tetap memakai `/api/auth/login`; BFF memetakannya ke endpoint Laravel `/api/login`. BFF meneruskan request yang diizinkan berdasarkan `REST_API` serta menambahkan tenant token dan user bearer token di server.

Debug BFF: jalankan `npm run dev` di terminal dan lihat baris `[BFF]`. Untuk Docker gunakan `docker compose logs -f frontend`. Pada `origin_rejected`, log memuat Origin yang diterima, origin yang diharapkan, serta header host/protokol proxy untuk membandingkan konfigurasi; log tidak mencatat password atau token.

Install dependency:

```cmd
docker compose exec frontend npm install
```

Jalankan frontend:

```cmd
docker compose exec frontend npm run dev -- --host
```

Frontend dapat diakses melalui:

```text
http://localhost:5173
```

Catatan: nama variabel environment harus sesuai dengan mekanisme pembacaan konfigurasi pada source code frontend. Jika menggunakan Vite secara langsung dari browser, perhatikan ketentuan prefix `VITE_`.

### 9.5 Menyiapkan Aplikasi Mobile

Aplikasi mobile menggunakan Android Native Java/Kotlin.

Konfigurasi alamat backend berada pada:

```text
Helper.java
```

Untuk menghubungkan aplikasi dengan backend, sesuaikan alamat REST API pada konfigurasi tersebut.

Contoh alamat server lokal:

```text
http://192.168.x.x:8000
```

Gunakan alamat IP komputer yang menjalankan Docker ketika pengujian dilakukan menggunakan perangkat Android fisik. Jangan menggunakan `localhost` dari perangkat fisik karena alamat tersebut mengarah ke perangkat Android itu sendiri.

Pastikan perangkat dapat menjangkau komputer melalui jaringan lokal dan konfigurasi server mengizinkan koneksi tersebut.

### 9.6 Memasang APK

File APK hasil build disimpan pada:

```text
release/
```

Langkah pemasangan:

1. Salin APK ke perangkat Android.
2. Izinkan instalasi aplikasi dari sumber yang digunakan jika diperlukan.
3. Pasang APK.
4. Sesuaikan alamat backend melalui konfigurasi `Helper.java` sebelum build apabila diperlukan.
5. Jalankan aplikasi dan lakukan login.

Target kompatibilitas minimum mengikuti ketentuan Android 10 atau lebih baru.

## 10. Akun Pengujian

Akun berikut merupakan data uji yang ditetapkan dalam spesifikasi tugas.

| Role      | Username             | Password        | Perangkat Daerah   |
| --------- | -------------------- | --------------- | ------------------ |
| Admin     | `admin`              | `Admin#2026`    | Diskominfo         |
| Developer | `dev1`               | `Dev#2026`      | Diskominfo         |
| Developer | `dev2`               | `Dev#2026`      | Diskominfo         |
| Operator  | `operator.dinas`     | `Operator#2026` | Dinas Contoh A     |
| Operator  | `operator.kecamatan` | `Operator#2026` | Kecamatan Contoh B |

Pastikan akun tersebut tersedia pada seeder sebelum digunakan untuk pengujian.

Kredensial ini hanya untuk lingkungan pengujian dan tidak boleh digunakan pada lingkungan produksi.

## 11. REST API

REST API menggunakan HTTP dengan format JSON.

Autentikasi menggunakan Laravel Sanctum dan token tenant sesuai konfigurasi backend.

### 11.1 Endpoint Wajib

| Metode | Endpoint               | Autentikasi  | Fungsi                               |
| ------ | ---------------------- | ------------ | ------------------------------------ |
| POST   | `/api/login`           | Tidak        | Login pengguna                       |
| POST   | `/api/logout`          | Bearer Token | Logout                               |
| GET    | `/api/me`              | Bearer Token | Informasi pengguna aktif             |
| GET    | `/api/permintaan`      | Bearer Token | Daftar permintaan sesuai hak akses   |
| GET    | `/api/permintaan/{id}` | Bearer Token | Detail permintaan dan riwayat status |

Daftar endpoint tambahan, termasuk manajemen pengguna, perangkat daerah, lampiran, dan proses permintaan, didokumentasikan pada koleksi Postman.

### 11.2 Header Request

```http
Accept: application/json
Content-Type: application/json
Authorization: Bearer {ACCESS_TOKEN}
X-Tenant-Token: {TENANT_TOKEN}
```

Header autentikasi digunakan sesuai kebutuhan middleware pada endpoint terkait.

### 11.3 Contoh Login

```http
POST /api/login
Accept: application/json
Content-Type: application/json
```

Request body:

```json
{
    "username": "operator.dinas",
    "password": "Operator#2026"
}
```

### 11.4 Contoh Respons

```json
{
    "success": true,
    "message": "Data berhasil diambil",
    "data": {}
}
```

Format respons kesalahan:

```json
{
    "success": false,
    "message": "Validasi gagal",
    "errors": {}
}
```

### 11.5 HTTP Status Code

| Kode | Keterangan                |
| ---- | ------------------------- |
| 200  | Berhasil                  |
| 401  | Autentikasi tidak valid   |
| 403  | Tidak memiliki hak akses  |
| 404  | Data tidak ditemukan      |
| 422  | Validasi gagal            |
| 500  | Kesalahan internal server |

Koleksi Postman untuk pengujian API tersedia pada:

```text
docs/postman/
```

Gunakan koleksi tersebut sebagai referensi utama untuk path, metode, parameter, header, dan format request aktual.

## 12. Database

Database menggunakan MariaDB 12.3.

Entitas utama meliputi:

- `users`
- `perangkat_daerah`
- `permintaan`
- `riwayat_status`
- `media`
- Tabel pendukung autentikasi, permission, dan API client.

Struktur database dibuat melalui Laravel Migration.

Seeder digunakan untuk menyediakan data awal dan data pengujian.

Entity Relationship Diagram tersedia pada:

```text
docs/
```

Nama file ERD mengikuti file yang tersedia di repository.

## 13. Keamanan

Mekanisme keamanan yang diterapkan:

- Password disimpan dalam bentuk hash.
- Autentikasi API menggunakan Laravel Sanctum.
- Otorisasi menggunakan Laravel Policy dan Spatie Laravel Permission.
- Pembatasan data berdasarkan role dan kepemilikan permintaan.
- Validasi input di backend.
- Validasi transisi status di backend.
- Unggahan lampiran hanya menerima PDF, JPEG, dan PNG.
- Ukuran maksimum setiap lampiran adalah 2 MB.
- Lampiran disimpan pada penyimpanan privat.
- Akses unduhan lampiran dilindungi autentikasi dan otorisasi.
- Riwayat perubahan status dipertahankan.
- Penghapusan permintaan menggunakan soft delete.
- Kredensial dan konfigurasi rahasia disimpan dalam `.env`.
- File `.env` tidak boleh di-commit ke repository.
- Respons kesalahan produksi tidak menampilkan stack trace.

## 14. Library dan Teknologi Pihak Ketiga

### Backend

| Library                   | Fungsi                        |
| ------------------------- | ----------------------------- |
| Laravel                   | Framework backend             |
| Filament                  | Backoffice                    |
| Laravel Sanctum           | Autentikasi API               |
| Spatie Laravel Permission | Role dan permission           |
| Filament Shield           | Integrasi permission Filament |
| Spatie Media Library      | Pengelolaan lampiran          |

State Pengerjaan: Selesai

### Frontend

- ReactJS.
- Vite.
- Library pendukung sesuai dependency pada `frontend/package.json`.

State Pengerjaan: Belum Selesai

### Mobile

- Android Native.
- Java dan/atau Kotlin.
- Library pendukung sesuai dependency proyek mobile.

State Pengerjaan: Belum Selesai

### Infrastruktur

- Docker.
- Docker Compose.
- MariaDB.

## 15. Fitur yang Belum Diimplementasikan

Beberapa fitur belum tersedia dalam prototipe ini karena keterbatasan waktu pengerjaan:

1. Integrasi notifikasi internal atau in-app messaging.
2. Notifikasi otomatis kepada pengguna ketika status permintaan berubah.
3. Fitur tambahan mobile di luar cakupan login, data permintaan, profil, dan konfirmasi tindakan sesuai role.

Keterangan ini merupakan batasan implementasi saat ini, bukan pernyataan bahwa fitur tersebut tidak dapat dikembangkan.

## 16. Dokumentasi Tambahan

| Dokumen                     | Lokasi                  |
| --------------------------- | ----------------------- |
| Entity Relationship Diagram | `docs/`                 |
| Koleksi Postman             | `docs/postman/`         |
| Screenshot aplikasi         | `docs/screenshots/`     |
| Pernyataan penggunaan AI    | `docs/pernyataan-ai.md` |
| APK Android                 | `release/`              |

## 17. Repository

Source code:

[https://github.com/radex55/SPPPAPD](https://github.com/radex55/SPPPAPD)

Pastikan repository tidak berisi:

- File `.env` asli.
- Password dan token aktif.
- Kredensial database produksi.
- Folder `vendor`.
- Folder `node_modules`.
- File konfigurasi yang mengandung secret.

Sediakan `.env.example` untuk backend dan frontend agar aplikasi dapat disiapkan dari hasil clone repository.

---

**Catatan:** Dokumentasi ini menjelaskan arsitektur dan fitur berdasarkan implementasi proyek. Versi dependency, daftar endpoint lengkap, akun seeder, serta nama file dokumentasi harus disesuaikan dengan isi repository aktual sebelum pengumpulan.
