# SPPPAPD Frontend

Frontend React 19 + Vite. Browser requests stay same-origin and pass through the Node BFF; Laravel is the REST API and database access is never exposed to the browser.

## Jalankan dan periksa

Dari folder `frontend/`:

- `npm run dev` — Vite dan BFF untuk pengembangan.
- `npm run build` — build produksi ke `dist/`.
- `npm start` — server produksi untuk `dist/` dan BFF.
- `npm run lint` — ESLint.

Empat test yang disebutkan pada `error.log` serta `src/api.test.js` juga merupakan test otomatis dan telah dihapus sesuai permintaan. Karena suite frontend dihapus, script `npm test` juga dihilangkan. `server/dev.js` dan `server/prod.js` bukan test: keduanya entry point runtime untuk development dan produksi, jadi harus dipertahankan agar `npm run dev` dan `npm start` berfungsi.

Alamat REST API dan token tenant harus dikonfigurasi pada environment service frontend. Jangan menaruh token dalam kode browser atau menulis kredensial ke dokumentasi.

## Peta kode

| Area | Lokasi | Tanggung jawab |
| --- | --- | --- |
| HTML dan entry React | `index.html`, `src/main.jsx` | Root aplikasi; memuat Roboto dan `AdminApp.jsx`. |
| Alur aplikasi dan menu | `src/AdminApp.jsx` | Pemeriksaan sesi/login/logout, role, navigasi, halaman, aksi, tabel, formulir, dan dialog detail. |
| Tampilan | `src/AdminApp.css` | Font, layout, responsivitas, serta ukuran teks tabel. |
| HTTP browser | `src/api.js` | Request same-origin ke `/api/*`, CSRF header, penanganan error, dan respons blob unduhan. |
| Identitas perangkat | `src/device.js` | Pembuatan dan validasi device ID serta nama browser singkat. |
| BFF/security | `server/bff.js` | Allowlist endpoint, validasi Origin/CSRF, cookie sesi, penyimpanan token Laravel di server, proxy ke Laravel, dan unduhan sementara. |
| Server dev | `server/dev.js` | Menggabungkan middleware Vite dengan BFF. |
| Server produksi | `server/prod.js` | Menyajikan hasil build dengan header keamanan dan BFF. |
| Konfigurasi Vite | `vite.config.js` | Konfigurasi build dan kebijakan keamanan development. |

## Menu dan role

Definisi menu terdapat di `src/AdminApp.jsx` pada `nav` di dalam `App()`; aturan akses aksi ada di `actionsFor()` dan `requestAction()`.

- Semua role: Ringkasan dan Profil.
- Admin: Permintaan, Pengguna, Perangkat daerah. Admin dapat memverifikasi/menolak, mengatur prioritas, menugaskan developer, dan mengelola data admin.
- Operator: Permintaan. Operator dapat membuat/mengubah draft, mengajukan atau mengajukan ulang, menghapus draft, dan memantau permintaannya.
- Developer: Tugas saya. Developer dapat memulai pekerjaan, mencatat progres, dan menyelesaikan tugas yang ditugaskan.

Tabel permintaan, pengguna, dan perangkat daerah berada pada komponen `RequestTable`, `UserTable`, dan `DepartmentTable` di `src/AdminApp.jsx`. Detail permintaan dan riwayat ada pada `RequestDetail`.

## Alur unduhan lampiran

Browser meminta endpoint same-origin `/api/permintaan/{id}/attachments/{id}/download` melalui `src/api.js`. BFF meneruskan request terautentikasi ke Laravel, menulis hasil ke folder privat `unduhan/{id_user}/`, lalu mengirimkannya ke browser. Nama file server diawali ID acak agar unduhan bernama sama tidak saling menimpa.

Folder default berada di `frontend/unduhan/`; dapat diganti dengan environment `DOWNLOAD_DIR`. Folder ini tidak disajikan sebagai konten publik dan diabaikan Git. Berkas berukuran lebih dari 25 MB ditolak. BFF menghapus berkas lebih tua dari 24 jam saat startup, berkala setiap jam, dan sebelum menyimpan unduhan baru. Penghapusan berkala dapat terlambat sampai satu jam dari batas usia.

## Backend dan proyek lain

- Endpoint REST dan middleware Laravel: `../backend/routes/api.php` dan `../backend/app/Http/Controllers/Api/`.
- Aturan bisnis/policy: `../backend/app/Services/` dan `../backend/app/Policies/`.
- Android: source berada di `../mobile/`.
- Docker dan service: `../docker-compose.yml`.
