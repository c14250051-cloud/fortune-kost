# Fortune Kost (versi gabungan, statis, tanpa Node.js)

Jalankan: buka folder ini di VS Code, klik kanan `index.html` > **Open with Live Server** -> http://127.0.0.1:5500
Halaman: `index.html` (beranda), `kamar.html` (ketersediaan + daftar), `admin.html` (pengelola).

## Mode DEMO
Selama `config.js` belum diisi, situs memakai data contoh (5 lokasi, 68 kamar). Pendaftaran tidak tersimpan.

## Mode LIVE (Supabase)
1. Buat proyek di https://supabase.com, SQL Editor: tempel seluruh `schema.sql`, Run.
2. Authentication > Users > Add user, lalu jalankan:
   `insert into admin_users(id,email) select id,email from auth.users where email='email-anda@contoh.com';`
3. Project Settings > API: salin Project URL dan anon public key ke `config.js` (jangan pernah pakai service_role).
4. Isi `WA_NUMBER` di `config.js` (format 62...).
