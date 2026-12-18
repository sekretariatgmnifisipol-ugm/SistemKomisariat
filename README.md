# Sistem Komisariat · DPK GMNI Fisipol UGM

Rumah kerja pengurus dan anggota dalam satu situs: agenda dan karya, relasi alumni, masterclass, pelaporan kegiatan, daftar tugas acara, sewa sekretariat, perjalanan dinas, serta arsip AD/ART dan peraturan.

Dokumen ini untuk sekretaris dan pengurus penerus. Bacalah sekali dari atas sebelum mengubah apa pun.

## Isi situs

| Menu | Alamat | Yang dikerjakan |
| --- | --- | --- |
| Beranda | `#/` | Acara yang berlangsung, akan datang, dan sedang digarap; bagian Ajukan (sewa sekre dan usulan agenda); karya terbaru (YouTube, podcast); hal yang sedang menunggu keputusan. |
| Relasi | `#/relasi` | Alumni dalam empat folder instansi: Pemerintah, Swasta, LSM, Mantan Anggota. Dalam folder bisa dicari, disaring per departemen dan karakteristik, dan diurutkan. Halaman tiap alumni menampilkan pohon riwayat kerja sama. |
| Masterclass | `#/masterclass` | Kelas video (YouTube) dan kelas teks dalam tiga jalur: Project, Riset dan Jurnal, Lomba. Kelas ditulis dan disunting langsung oleh kader pengajar. |
| Pelaporan | `#/pelaporan` | Unggah proposal, LPJ, dan evaluasi; berkas otomatis masuk folder Drive yang rapi. Daftar tugas acara dengan email ke pelaksana dan centang oleh koordinator ada di `#/pelaporan/tugas`. |
| Sewa | `#/sewa` | Kalender pemakaian sekre per tanggal dan jam, peminjaman sekretariat dan peralatan dengan jam mulai–selesai, cek bentrok otomatis, total biaya, pembayaran QRIS, lalu ACC oleh Rumah Tangga / BPH. |
| Dinas | `#/dinas` | Pengajuan perjalanan dinas dengan target dan KPI. Alurnya: Bendahara memeriksa, Komisaris menyetujui, pengaju melaporkan capaian KPI. |
| Arsip | `#/arsip` | AD/ART, peraturan organisasi, notulen, dan dokumen lain, bisa dibaca langsung di situs. |

## Cara kerjanya

```
Situs (GitHub Pages)  ──GET / POST──▶  Google Apps Script  ──▶  Google Sheet (data)
 HTML, CSS, JS biasa                    apps-script/Code.gs  ──▶  Google Drive (berkas)
                                                             ──▶  Gmail (notifikasi)
```

- Situs tidak punya langkah build. Ubah berkas, simpan, unggah. Semua teks antarmuka ada di `js/halaman/*.js`.
- Data tinggal di satu Google Sheet, satu tab per tabel (`agenda`, `alumni`, `progres`, `kelas`, `dokumen`, `tugas`, `sewa`, `dinas`, `arsip`, `konten`). Pengurus boleh membuka dan mengoreksi Sheet itu langsung.
- Berkas unggahan disimpan di Drive pemilik skrip, di bawah folder **Sistem Komisariat GMNI Fisipol UGM**:
  - `Laporan Kegiatan / 2026-2027 / <nama kegiatan> / Proposal | LPJ | Evaluasi`
  - `Sewa / 2026-2027 / Bukti bayar`
- Kolom pribadi (`kontak`, `email`, `pelaksana_email`, `perangkat`, `id_perangkat`, `dikirim`) disimpan di Sheet tetapi **tidak pernah dikirim ke situs**. Situs bisa dibuka siapa pun yang tahu alamatnya, jadi jangan menaruh data pribadi di kolom lain.

### Siapa mengajukan apa

Setiap pengajuan (sewa, usulan agenda, dokumen, perjalanan dinas) mencatat nama pengaju, waktu kirim, jenis perangkat dan peramban (misalnya `iPhone · Safari · layar 390×844`), dan `id_perangkat`, kode acak yang menetap di peramban itu. Dengan kode ini, pengajuan dari HP yang sama bisa dikenali walau namanya berbeda.

Tindakan yang memakai kode akses (ACC sewa, centang tugas, persetujuan dinas, ubah agenda, dan lainnya) meminta nama orangnya, lalu mencatatnya.

Semua tindakan juga ditulis ke tab **`riwayat`** di Sheet: waktu, aksi, data mana, oleh siapa, peran, perangkat. Tab ini tidak pernah tampil di situs. Jangan hapus isinya; itu jejak pertanggungjawaban.

Situs tidak bisa membaca akun Google orang yang membukanya. Yang tercatat adalah nama yang mereka tulis, kontak, dan perangkatnya.

### Mode contoh

Selama `SCRIPT_URL` di `js/konfigurasi.js` masih kosong, situs berjalan dalam **mode contoh**: datanya dari `js/data-contoh.js` (semua nama alumni di sana fiktif), perubahan hanya tersimpan di peramban yang dipakai, dan kode akses apa pun diterima. Pita kuning di atas halaman menandai mode ini. Pakai mode ini untuk mencoba dan melatih pengurus baru.

Untuk mengulang data contoh: buka konsol peramban lalu jalankan `localStorage.removeItem("gmni-sistem:2026/2027:contoh")`, atau hapus data situs dari pengaturan peramban.

## Kode akses

Membaca terbuka untuk semua anggota. Menulis dan memutuskan butuh kode sesuai peran:

| Peran | Properti | Dipakai untuk |
| --- | --- | --- |
| Pengurus | `KODE_PENGURUS` | Agenda, karya, alumni dan progres, status dokumen, daftar tugas dan centangnya, laporan KPI, arsip |
| Pengajar | `KODE_PENGAJAR` | Menulis dan menyunting kelas masterclass |
| Rumah Tangga | `KODE_RUMAHTANGGA` | ACC dan menolak pengajuan sewa |
| Bendahara | `KODE_BENDAHARA` | Memeriksa pengajuan dinas |
| Komisaris | `KODE_KOMISARIS` | Persetujuan akhir perjalanan dinas |

Kode Rumah Tangga, Bendahara, dan Komisaris juga bisa dipakai untuk pekerjaan Pengurus dan Pengajar; kode Pengurus juga berlaku untuk Pengajar; kode Komisaris juga bisa memberi ACC sewa. Pemeriksaan Bendahara hanya bisa dengan kode Bendahara, dan persetujuan dinas hanya dengan kode Komisaris. Mengunggah proposal/LPJ/evaluasi dan mengajukan sewa atau dinas tidak memerlukan kode.

Ganti semua kode setiap pergantian kepengurusan.

## Pemasangan yang sudah ada (Desember 2026)

- Google Sheet: **Sistem Komisariat GMNI Fisipol UGM** di Drive akun sekretariat (`https://docs.google.com/spreadsheets/d/1DWlXus3erCO9vPR020t8ThYceoQm12hDz38JD37vJBM`).
- Apps Script terikat ke Sheet itu. `apps-script/.clasp.json` menyimpan ID-nya, jadi pengurus yang memakai `clasp` bisa langsung `clasp push`.
- `SCRIPT_URL` di `js/konfigurasi.js` sudah terisi URL web app.

## Memasang dari nol

Kerjakan dengan akun Google sekretariat, karena Drive dan email akan atas nama akun itu.

1. **Buat Google Sheet** baru, misalnya "Sistem Komisariat GMNI Fisipol UGM".
2. Di Sheet itu buka **Ekstensi → Apps Script**. Hapus isi `Code.gs`, tempel isi `apps-script/Code.gs`.
   Buka **Setelan proyek**, centang *Tampilkan file manifes "appsscript.json"*, lalu tempel isi `apps-script/appsscript.json`.
3. Muat ulang spreadsheet, lalu klik menu **Sistem Komisariat → Siapkan tab, folder, dan pengingat** dan izinkan aksesnya. (Cara lain: di editor Apps Script pilih fungsi **`pasang`**, tekan **Jalankan**.) Fungsi ini membuat semua tab Sheet, folder Drive induk, pengingat harian pukul 07.00, dan baris arsip AD/ART.
4. Buka **Setelan proyek → Properti skrip** dan isi:
   - `KODE_PENGURUS`, `KODE_PENGAJAR`, `KODE_RUMAHTANGGA`, `KODE_BENDAHARA`, `KODE_KOMISARIS`: kode akses, buat sendiri, jangan pakai tanggal lahir atau nama.
   - `EMAIL_SEKRETARIS`, `EMAIL_RUMAHTANGGA`, `EMAIL_BENDAHARA`, `EMAIL_KOMISARIS`: penerima notifikasi. Boleh lebih dari satu, dipisah koma (misalnya dua bendahara).
   - `SITUS_URL`: alamat situs, dipakai untuk tombol di email.
   - `PERIODE`: misalnya `2026/2027`. Nama folder Drive mengikuti ini.
   - `BAGIKAN_TAUTAN`: `ya` bila berkas di Drive boleh dibuka siapa saja yang punya tautan; `tidak` (bawaan) bila hanya akun sekretariat.
5. Jalankan **`ujiEmail`** sekali. Bila email sampai ke `EMAIL_SEKRETARIS`, notifikasi sudah jalan.
6. **Terapkan → Deployment baru → Aplikasi web.** Jalankan sebagai: *Saya*. Siapa yang memiliki akses: *Siapa saja*. Salin URL yang berakhiran `/exec`.
7. Tempel URL itu ke `SCRIPT_URL` di `js/konfigurasi.js`. Mode contoh mati dengan sendirinya.

Setiap kali `Code.gs` diubah, buka **Terapkan → Kelola deployment → Edit → Versi baru**. Jangan membuat deployment baru, karena URL-nya akan berganti.

## Menerbitkan situs

Situs diterbitkan lewat GitHub Pages dari akun GitHub sekretariat.

1. Buat repositori, misalnya `SistemKomisariat`, lalu unggah seluruh isi folder ini (tanpa folder `.claude`).
2. **Settings → Pages → Source: Deploy from a branch → `main` / root.**
3. Situs tersedia di `https://<akun>.github.io/SistemKomisariat/`. Samakan `SITUS_URL` di properti skrip.

Situs memakai `noindex`, jadi tidak muncul di mesin pencari. Bagikan tautannya lewat grup internal saja.

## Yang wajib diganti sebelum dipakai

- [ ] **QRIS**: ganti `assets/qris.svg` dengan gambar QRIS asli komisariat (boleh `.png`; sesuaikan `QRIS_GAMBAR` di `js/konfigurasi.js`). Gambar yang ada sekarang hanya contoh dan tidak bisa dipindai.
- [ ] **AD/ART**: tempel teks resmi ke `dokumen/ad.md` dan `dokumen/art.md`. Sengaja dibiarkan kosong agar tidak ada pasal karangan.
- [ ] **Tata tertib dan alur pelaporan**: `dokumen/tata-tertib-sekretariat.md` dan `dokumen/alur-pelaporan.md` masih draf. Sahkan atau ubah dalam rapat BPH.
- [ ] **Tarif dan inventaris**: periksa `INVENTARIS` di `js/konfigurasi.js` (harga umum, harga kader, stok).
- [ ] **Nama pengurus**: `PERAN` dan `BIRO` di `js/konfigurasi.js`.
- [ ] **Data**: data contoh tidak ikut ke Sheet. Isi alumni, kelas, dan agenda yang sebenarnya lewat situs atau langsung di Sheet.

## Serah terima kepengurusan

Setiap pergantian periode, sekretaris lama dan baru duduk bersama dan mengerjakan ini:

1. Ubah `PERIODE` di properti skrip **dan** di `js/konfigurasi.js`. Folder Drive periode baru terbentuk otomatis saat ada unggahan pertama; folder lama tetap utuh.
2. Ganti kelima kode akses dan alamat email penerima notifikasi.
3. Perbarui `PERAN` dan `BIRO` di `js/konfigurasi.js`.
4. Pindahkan kepemilikan Sheet, proyek Apps Script, dan folder Drive bila akun sekretariat berganti. Kalau pemiliknya berganti, deployment harus diterapkan ulang oleh pemilik baru dan `SCRIPT_URL` diperbarui.
5. Alihkan akses repositori GitHub ke pengurus baru.
6. Data alumni, kelas, dan arsip **jangan dihapus**. Itu warisan untuk angkatan berikutnya.

## Perawatan

- **Membersihkan data uji**: jalankan `hapusTes` di Apps Script. Fungsi ini menghapus semua baris yang judul atau namanya diawali `TES`.
- **Pengingat tugas**: `pengingatHarian` mengirim email ke pelaksana dua hari sebelum tenggat dan pada hari tenggat. Masing-masing dikirim sekali; tugas yang sudah dicentang tidak diingatkan lagi.
- **Batas unggah**: 15 MB per berkas (`MAKS_UNGGAH_MB`). Apps Script menolak berkas yang jauh lebih besar; untuk dokumen besar, unggah ke Drive manual lalu tempel tautannya di arsip.
- **Kuota email**: akun Gmail biasa bisa mengirim sekitar 100 email per hari lewat Apps Script. Lebih dari cukup untuk pemakaian komisariat.
- **Bila situs tidak memuat data**: buka URL `/exec?aksi=semua` di peramban. Bila muncul `ok: true`, masalahnya di situs; bila muncul galat, buka **Eksekusi** di Apps Script untuk melihat sebabnya.

## Peta berkas

```
index.html                 kerangka halaman dan menu
css/gaya.css               semua tampilan
js/konfigurasi.js          satu-satunya berkas yang rutin diubah
js/data-contoh.js          data fiktif untuk mode contoh
js/inti.js                 router, pengiriman data, kode akses, komponen bersama
js/halaman/*.js            satu berkas per menu
dokumen/*.md               teks yang dibaca di menu Arsip
assets/                    logo, pola, foto, QRIS
apps-script/Code.gs        server: Sheet, Drive, email, pengingat
apps-script/appsscript.json  manifes izin Apps Script
```

Tampilan mengikuti situs pendataan cakader: kuning `#FFC629`, ungu `#370E5B`, krem `#FFF6E3`, merah `#D31F2B`, huruf Plus Jakarta Sans, dan pola KTD.
