# SnapKita - photobooth online (mode gratis)

Web statis murni: HTML, CSS, dan JavaScript. Tanpa build, tanpa database, tanpa server khusus.

## Menjalankan di Laragon

1. Salin folder `snapkita` ke `C:\laragon\www\`.
2. Start semua layanan Laragon.
3. Buka **http://localhost/snapkita/** di browser.

### Penting: kamera butuh HTTPS atau localhost

Browser hanya mengizinkan kamera di alamat yang aman (`https://` atau `localhost`).

- `http://localhost/snapkita/` langsung bisa dipakai.
- `http://snapkita.test` (virtual host otomatis Laragon) **belum aman**, jadi kamera diblokir. Aktifkan SSL: klik kanan Laragon > Apache (atau Nginx) > SSL > Enabled, lalu buka `https://snapkita.test`. Kalau muncul peringatan sertifikat, pasang sertifikat Laragon sebagai tepercaya.
- Tes dari HP lewat IP laptop (`http://192.168.x.x/...`) juga diblokir untuk kamera langsung. Di HP, tombol "Ambil foto" otomatis berganti ke kamera bawaan HP (satu foto per ketukan), dan unggah dari galeri tetap jalan.

### Untuk dipakai publik (gratis)

Unggah seluruh folder ke Cloudflare Pages, Netlify, atau GitHub Pages. Ketiganya HTTPS secara otomatis, jadi kamera langsung dan mode "pasang di HP" (PWA) berfungsi penuh.

## Struktur

```
index.html            halaman depan
booth.html            aplikasi photobooth (atur > kamera > edit > unduh)
manifest.webmanifest  data PWA
sw.js                 cache offline (naikkan VERSION saat file berubah)
assets/
  css/style.css
  js/config.js        nama, WhatsApp, layout, filter, stiker, huruf
  js/themes.js        tema (digambar dengan canvas)
  js/render.js        mesin render bersama (pratinjau, unduh, cetak)
  js/home.js          logika halaman depan
  js/booth.js         logika booth
  icons/              ikon PWA
```

## Yang bisa kamu ubah sendiri

- **Nama dan WhatsApp**: `assets/js/config.js`, bagian `SK.brand`. Kalau nomor WhatsApp diisi, tombol "Tanya paket acara" muncul di halaman depan.
- **Tema baru**: tambahkan objek ke `SK.themes` di `themes.js`. Fungsi `bg(ctx, g, o)` menggambar latar. Nanti bisa diganti dengan `ctx.drawImage()` untuk bingkai buatanmu sendiri (PNG di `assets/frames/`).
- **Filter dan stiker**: `config.js`.
- **Layout**: `SK.layouts` di `config.js`. Ukuran sudah dihitung untuk 4R pada 300 dpi.

## Catatan teknis

- Foto diproses sepenuhnya di browser dan tidak dikirim ke server.
- Strip diekspor 600x1800 px (2x6 inci). Lembar dan kotak 1200x1800 px (4x6 inci).
- Filter memakai pengolahan piksel sendiri, jadi jalan juga di Safari.
- Font memakai font sistem agar bisa offline. Kalau mau font khusus, tambahkan file font di folder `assets/` dan daftarkan dengan `@font-face`.
- Foto HEIC (iPhone) belum bisa dibuka beberapa browser. HP iPhone biasanya sudah mengonversi ke JPG saat dipilih lewat galeri Safari.

## Belum ada (rencana berikutnya)

- Dinding Foto dan Foto Bareng (butuh penyimpanan online).
- QR code unduh (butuh tempat menyimpan foto sementara).
- Mode event: layar sentuh penuh, reset otomatis, galeri tamu, hapus foto otomatis, cetak langsung.

## Frame fakultas dan jurusan

Ada 12 frame fakultas: FEB, Teknik, Ilmu Komputer, Kedokteran dan Kesehatan, Hukum, FISIP, Ilmu Budaya,
FKIP, Pertanian, MIPA, Psikologi, serta Seni Rupa dan Desain. Semua ada di `assets/js/faculties.js`.

- **Fakultas = frame.** Tiap fakultas adalah satu tema (id `f-feb`, `f-teknik`, dan seterusnya) yang digambar
  dengan canvas: warna dasar, deretan ikon di sekeliling strip, dan footer yang dibuat tenang supaya teks terbaca.
- **Jurusan = teks dan stiker.** Memilih jurusan mengisi teks bawah (bisa diganti, misalnya dengan nama kampus)
  dan menampilkan paket stiker jurusan itu di urutan pertama tab Stiker.
- Alamat langsung ke satu frame: `booth.html?tema=f-teknik`.

Menambah jurusan: tambahkan `{ n: 'Nama Jurusan', s: ['🏭', '📦'] }` ke daftar `majors` fakultasnya. `s` adalah stiker
khusus jurusan (boleh dikosongkan, maka dipakai stiker fakultas).

Mengganti dengan frame buatan sendiri: ubah fungsi `bg(ctx, g)` sebuah tema agar memanggil `ctx.drawImage()`
dari file di `assets/frames/`. Data jurusan dan stiker tidak perlu diubah.

Catatan: jangan memakai logo atau lambang resmi kampus dan fakultas karena itu merek terdaftar.
