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
| HTML dan entry React | `index.html`, `core/bootstrap.jsx` | Root aplikasi; memuat Roboto dan shell React. |
| Shell aplikasi dan navigasi | `core/modules/commons/app/App.jsx` | Pemeriksaan sesi/login/logout, role, shell, aksi, tabel, formulir, dan dialog detail. |
| Halaman menu | `core/modules/{login,dashboard,permintaan,pengguna,perangkatdaerah,profil}/pages/default/index.jsx` | UI menu dimuat sebagai chunk terpisah saat dibuka. |
| Tampilan bersama | `core/theme/AdminApp.css` | Font, layout, responsivitas, serta ukuran teks tabel. |
| HTTP browser | `core/api/api.js` | Request same-origin ke `/api/*`, CSRF header, penanganan error, dan respons blob unduhan. |
| Identitas perangkat | `core/helpers/device.js` | Pembuatan dan validasi device ID serta nama browser singkat. |
| Resolusi override | `core/middlewares/source-resolver.js` | Memilih file `src/` jika tersedia; fallback ke `core/`. |
| BFF/security | `server/bff.js` | Allowlist endpoint, validasi Origin/CSRF, cookie sesi, penyimpanan token Laravel di server, proxy ke Laravel, dan unduhan sementara. |
| Server dev/produksi | `server/dev.js`, `server/prod.js` | Menjalankan BFF dan menyajikan aplikasi; produksi hanya menyajikan `dist/`. |
| Konfigurasi Vite | `vite.config.js` | Plugin resolver, CSP development, dan pengamanan folder unduhan. |

## Menu dan role

Definisi menu terdapat di `core/modules/commons/app/App.jsx` pada `nav` di dalam `App()`; komponen per menu berada pada `core/modules/<menu>/pages/default/index.jsx`. Aturan akses aksi ada di `actionsFor()` dan `requestAction()` di `core/modules/commons/app/App.jsx`.

- Semua role: Ringkasan dan Profil.
- Admin: Permintaan, Pengguna, Perangkat daerah. Admin dapat memverifikasi/menolak, mengatur prioritas, menugaskan developer, dan mengelola data admin.
- Operator: Permintaan. Operator dapat membuat/mengubah draft, mengajukan atau mengajukan ulang, menghapus draft, dan memantau permintaannya.
- Developer: Tugas saya. Developer dapat memulai pekerjaan, mencatat progres, dan menyelesaikan tugas yang ditugaskan.

Tabel permintaan, pengguna, dan perangkat daerah, beserta detail/riwayat, berada pada komponen bersama di `core/modules/commons/app/App.jsx`. Komponen dropdown pencarian interaktif tersedia di `core/modules/commons/searchable-select/SearchableSelect.jsx`. Halaman menu dimuat secara dinamis saat dipilih, sehingga output build berisi chunk terpisah. Untuk override, buat file dengan path yang sama di `src/`; resolver memilih file tersebut. Jika tidak ada, implementasi dari `core/` yang digunakan. `src/` hanya berisi README dan tempat penambahan custom; jangan mengedit `core/` untuk perubahan lokal.

Folder `core/`, `src/`, dan `server/` tidak disajikan sebagai file mentah oleh server produksi; server produksi hanya melayani `dist/` dan endpoint BFF. Kode frontend yang dikirim ke browser tetap dapat dilihat melalui bundle/DevTools; jangan simpan rahasia di kode client. Vite development menyajikan modul yang diperlukan browser untuk HMR.

## Alur unduhan lampiran

Browser meminta endpoint same-origin `/api/permintaan/{id}/attachments/{id}/download` melalui `core/api/api.js`. BFF meneruskan request terautentikasi ke Laravel, menulis hasil sementara ke `public/unduhan/{id_user}/`, lalu mengirimkannya ke browser. Nama file server diawali ID acak agar unduhan bernama sama tidak saling menimpa.

Lokasi default filesystem adalah `frontend/public/unduhan/`, tetapi direktori ini bersifat privat: akses URL `/unduhan/*` ditolak pada server dev dan produksi, serta isinya dibuang dari `dist/` saat build. Jangan sajikan folder tersebut langsung melalui web server/reverse proxy lain. Lokasi dapat diganti dengan `DOWNLOAD_DIR`. Folder diabaikan Git. Berkas berukuran lebih dari 25 MB ditolak. BFF menghapus berkas lebih tua dari 24 jam saat startup, berkala setiap jam, dan sebelum menyimpan unduhan baru. Penghapusan berkala dapat terlambat sampai satu jam dari batas usia.

## Backend dan proyek lain

- Endpoint REST dan middleware Laravel: `../backend/routes/api.php` dan `../backend/app/Http/Controllers/Api/`.
- Aturan bisnis/policy: `../backend/app/Services/` dan `../backend/app/Policies/`.
- Android: source berada di `../mobile/`.
- Docker dan service: `../docker-compose.yml`.
