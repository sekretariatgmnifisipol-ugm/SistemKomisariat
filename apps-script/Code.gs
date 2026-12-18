/**
 * SISTEM KOMISARIAT · DPK GMNI Fisipol UGM
 * Backend untuk situs sistem-komisariat: Google Sheet sebagai basis data,
 * Google Drive untuk berkas, Gmail untuk notifikasi.
 *
 * Cara pasang ada di README.md bagian "Menyambungkan ke Google".
 * Ringkasnya: tempel file ini ke Extensions > Apps Script di Google Sheet
 * sekretariat, jalankan fungsi `pasang` sekali, isi Script Properties,
 * lalu Deploy > Web app (Execute as: Me, Who has access: Anyone).
 */

/* ===================== SKEMA TABEL ===================== */
// Urutan kolom = urutan di Sheet. Kolom baru boleh ditambah di ujung.
const KOLOM = {
  agenda:  ['id', 'judul', 'status', 'mulai', 'selesai', 'tempat', 'biro', 'ringkas', 'gambar', 'tautan', 'diusulkan_oleh', 'dikirim', 'perangkat', 'id_perangkat'],
  konten:  ['id', 'jenis', 'judul', 'seri', 'durasi', 'tayang', 'status', 'tautan', 'ringkas'],
  alumni:  ['id', 'nama', 'angkatan', 'kategori', 'instansi', 'departemen', 'jabatan', 'kota', 'karakter', 'keahlian', 'pic', 'kontak'],
  progres: ['id', 'alumni_id', 'tanggal', 'tahap', 'judul', 'catatan', 'oleh'],
  kelas:   ['id', 'judul', 'jalur', 'ringkas', 'pembuat', 'angkatan_pembuat', 'biro', 'youtube', 'durasi', 'tingkat', 'materi', 'diperbarui', 'penyunting'],
  dokumen: ['id', 'jenis', 'kegiatan', 'biro', 'pengaju', 'email', 'tanggal', 'nama_file', 'tautan', 'folder', 'catatan', 'status', 'dikirim', 'perangkat', 'id_perangkat'],
  tugas:   ['id', 'kegiatan', 'judul', 'pelaksana', 'pelaksana_email', 'koordinator', 'tenggat', 'selesai', 'selesai_pada', 'catatan', 'dibuat', 'diingatkan'],
  sewa:    ['id', 'peminjam', 'status_peminjam', 'kontak', 'barang', 'mulai', 'selesai', 'jam_mulai', 'jam_selesai', 'keperluan', 'biaya', 'bukti', 'status', 'diputuskan_oleh', 'catatan_rt', 'dibuat', 'dikirim', 'perangkat', 'id_perangkat'],
  dinas:   ['id', 'pengaju', 'biro', 'email', 'tujuan', 'instansi', 'berangkat', 'pulang', 'anggaran', 'total', 'kpi', 'target', 'status', 'catatan_bendahara', 'catatan_komisaris', 'laporan', 'dibuat', 'dikirim', 'perangkat', 'id_perangkat'],
  arsip:   ['id', 'judul', 'kategori', 'tahun', 'nomor', 'ringkas', 'tautan', 'berkas'],
  // Buku riwayat: setiap tindakan dari situs, siapa, dari perangkat apa. Tidak pernah dikirim ke situs.
  riwayat: ['waktu', 'aksi', 'tabel', 'id_data', 'oleh', 'peran', 'perangkat', 'id_perangkat', 'keterangan']
};
// Urutan tab di spreadsheet: yang paling sering dibuka pengurus di depan.
const URUTAN_TAB = ['sewa', 'agenda', 'dokumen', 'dinas', 'tugas', 'riwayat', 'alumni', 'progres', 'kelas', 'konten', 'arsip'];
// Keterangan tiap kolom, tampil sebagai catatan saat kursor diarahkan ke judul kolom.
const KETERANGAN = {
  id: 'Kode unik baris. Jangan diubah.', status: 'Tahap pengajuan saat ini.', dibuat: 'Tanggal pengajuan masuk.',
  dikirim: 'Waktu persis pengajuan dikirim dari situs.', perangkat: 'Jenis HP/laptop, peramban, dan ukuran layar pengirim.',
  id_perangkat: 'Kode acak yang menetap di peramban pengirim. Kode sama = perangkat sama.',
  peminjam: 'Nama peminjam atau organisasi.', status_peminjam: 'Kader (tarif kader) atau Umum.', kontak: 'WhatsApp atau email peminjam. Tidak tampil di situs.',
  barang: 'Barang dan jumlahnya, misal sekre:1,proyektor:1.', mulai: 'Tanggal mulai (yyyy-mm-dd).', selesai: 'Tanggal selesai (yyyy-mm-dd).',
  jam_mulai: 'Jam mulai pakai, berlaku tiap hari dalam rentang tanggal.', jam_selesai: 'Jam selesai pakai.', biaya: 'Total biaya dalam rupiah.',
  bukti: 'Tautan bukti bayar QRIS di Drive.', diputuskan_oleh: 'Nama pengurus Rumah Tangga yang memberi keputusan.', catatan_rt: 'Catatan Rumah Tangga untuk peminjam.',
  diusulkan_oleh: 'Nama anggota yang mengusulkan agenda.', pengaju: 'Nama pengaju.', email: 'Email pengaju. Tidak tampil di situs.',
  waktu: 'Kapan tindakan terjadi.', aksi: 'Jenis tindakan dari situs.', tabel: 'Tab yang berubah.', id_data: 'Kode baris yang berubah.',
  oleh: 'Nama orang yang melakukan tindakan.', peran: 'Kode akses yang dipakai (pengurus, rumahtangga, bendahara, komisaris).', keterangan: 'Ringkasan tindakan.'
};
// Tabel yang tidak dibagikan ke situs sama sekali.
const RAHASIA = ['riwayat'];
// Kolom pribadi: tersimpan di Sheet, TIDAK pernah dikirim ke situs.
const PRIBADI = ['kontak', 'email', 'pelaksana_email', 'diingatkan', 'perangkat', 'id_perangkat', 'dikirim'];
// Kolom JSON (daftar) dan tanggal.
const JSON_KOLOM = ['anggaran', 'kpi'];
const TGL_KOLOM = ['mulai', 'selesai', 'tayang', 'tanggal', 'tenggat', 'selesai_pada', 'dibuat', 'diperbarui', 'berangkat', 'pulang'];
const AWALAN = { riwayat: 'RW', agenda: 'AG', konten: 'KN', alumni: 'AL', progres: 'PR', kelas: 'KL', dokumen: 'DK', tugas: 'TG', sewa: 'SW', dinas: 'DN', arsip: 'AR' };
// Siapa boleh menyimpan atau menghapus baris di tabel lewat aksi umum "simpan"/"hapus".
const IZIN_TABEL = { agenda: 'pengurus', konten: 'pengurus', alumni: 'pengurus', progres: 'pengurus', arsip: 'pengurus', kelas: 'pengajar' };

const ZONA = 'Asia/Jakarta';

/* ===================== PENGATURAN ===================== */
function prop_(k, bawaan) { const v = PropertiesService.getScriptProperties().getProperty(k); return v == null || v === '' ? (bawaan || '') : v; }
const PROPERTI_AWAL = {
  PERIODE: '2026/2027',
  SITUS_URL: 'https://sekretariatgmnifisipol-ugm.github.io/SistemKomisariat/',
  KODE_PENGURUS: '', KODE_PENGAJAR: '', KODE_RUMAHTANGGA: '', KODE_BENDAHARA: '', KODE_KOMISARIS: '',
  EMAIL_SEKRETARIS: '', EMAIL_RUMAHTANGGA: '', EMAIL_BENDAHARA: '', EMAIL_KOMISARIS: '',
  FOLDER_INDUK_ID: '',
  BAGIKAN_TAUTAN: 'tidak'
};

/* ===================== PASANG (jalankan sekali) ===================== */
/** Membuat semua sheet, folder Drive induk, properti kosong, dan pengingat harian. */
function pasang() {
  URUTAN_TAB.forEach(function (t) { sheet_(t); });
  // Buang lembar bawaan yang kosong ("Sheet1" / "Lembar1").
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.getSheets().forEach(function (sh) { if (!KOLOM[sh.getName()] && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh); });
  URUTAN_TAB.forEach(function (t, i) { ss.setActiveSheet(ss.getSheetByName(t)); ss.moveActiveSheet(i + 1); });
  ss.setActiveSheet(ss.getSheetByName(URUTAN_TAB[0]));
  const p = PropertiesService.getScriptProperties();
  Object.keys(PROPERTI_AWAL).forEach(function (k) { if (p.getProperty(k) == null) p.setProperty(k, PROPERTI_AWAL[k]); });
  if (!prop_('FOLDER_INDUK_ID')) {
    const f = DriveApp.createFolder('Sistem Komisariat GMNI Fisipol UGM');
    p.setProperty('FOLDER_INDUK_ID', f.getId());
  }
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'pengingatHarian'; })) {
    ScriptApp.newTrigger('pengingatHarian').timeBased().everyDays(1).atHour(7).inTimezone(ZONA).create();
  }
  if (sheet_('arsip').getLastRow() < 2) {
    [['AR-01', 'Anggaran Dasar GMNI', 'AD/ART', '', '', 'Anggaran Dasar organisasi.', '', 'dokumen/ad.md'],
     ['AR-02', 'Anggaran Rumah Tangga GMNI', 'AD/ART', '', '', 'Anggaran Rumah Tangga organisasi.', '', 'dokumen/art.md'],
     ['AR-03', 'Tata tertib sekretariat dan peminjaman', 'Peraturan Organisasi', '2026', '', 'Aturan memakai sekretariat, peminjaman alat, dan tarif sewa.', '', 'dokumen/tata-tertib-sekretariat.md'],
     ['AR-04', 'Alur pelaporan kegiatan dan perjalanan dinas', 'Peraturan Organisasi', '2026', '', 'Siapa menyetujui apa.', '', 'dokumen/alur-pelaporan.md']
    ].forEach(function (r) { sheet_('arsip').appendRow(r); });
  }
  const pesan = 'Selesai. Semua tab sudah dibuat.\n\nFolder berkas unggahan: https://drive.google.com/drive/folders/' + prop_('FOLDER_INDUK_ID') +
    '\n\nLangkah berikutnya: isi kode akses dan email di Ekstensi > Apps Script > Setelan proyek > Properti skrip.';
  Logger.log(pesan);
  try { SpreadsheetApp.getUi().alert('Sistem Komisariat', pesan, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {}
}

/* Menu di spreadsheet, supaya pengurus tidak perlu membuka editor skrip. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sistem Komisariat')
    .addItem('Siapkan tab, folder, dan pengingat', 'pasang')
    .addItem('Kirim email uji ke sekretaris', 'ujiEmailMenu')
    .addSeparator()
    .addItem('Hapus data uji (judul/nama diawali TES)', 'hapusTes')
    .addToUi();
}
function ujiEmailMenu() {
  const n = kirimEmail_(prop_('EMAIL_SEKRETARIS'), 'Uji email sistem', '<p>Kalau email ini sampai, notifikasi sistem sudah berjalan.</p>');
  SpreadsheetApp.getUi().alert(n ? 'Email uji terkirim ke ' + prop_('EMAIL_SEKRETARIS') + '.' : 'EMAIL_SEKRETARIS belum diisi di Properti skrip.');
}

/* ===================== SHEET ===================== */
function sheet_(t) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(t);
  if (!sh) {
    sh = ss.insertSheet(t);
    // Semua sel teks biasa: nomor HP tidak kehilangan angka 0, tanggal tetap yyyy-mm-dd.
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
    sh.getRange(1, 1, 1, KOLOM[t].length).setValues([KOLOM[t]]);
    rapikan_(sh, KOLOM[t].length);
  } else {
    // Tambah kolom yang belum ada (saat skema diperbarui).
    const ada = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
    KOLOM[t].forEach(function (k) { if (ada.indexOf(k) < 0) sh.getRange(1, sh.getLastColumn() + 1).setValue(k).setFontWeight('bold'); });
  }
  return sh;
}
/* Baris judul ungu, baris belang, kolom selebar isinya: supaya Sheet mudah dibaca pengurus. */
function rapikan_(sh, n) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setFontColor('#FFFDF7').setBackground('#370E5B');
  try { sh.getRange(1, 1, sh.getMaxRows(), n).applyRowBanding(SpreadsheetApp.BandingTheme.YELLOW, true, false); } catch (e) {}
  sh.setColumnWidths(1, n, 150);
  const kepala = sh.getRange(1, 1, 1, n).getValues()[0];
  sh.getRange(1, 1, 1, n).setNotes([kepala.map(function (k) { return KETERANGAN[k] || ''; })]);
}
function kepala_(sh) { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String); }
function nilaiKeluar_(k, v) {
  if (k === 'selesai' && TGL_KOLOM.indexOf(k) < 0) return v === true || String(v).toUpperCase() === 'TRUE';
  if (typeof v === 'string' && v.charAt(0) === "'") v = v.slice(1);
  if (v instanceof Date) return TGL_KOLOM.indexOf(k) >= 0 ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : v.toISOString();
  if (JSON_KOLOM.indexOf(k) >= 0) { try { return JSON.parse(v || '[]'); } catch (e) { return []; } }
  return v;
}
function baca_(t, termasukPribadi) {
  const sh = sheet_(t);
  const n = sh.getLastRow();
  if (n < 2) return [];
  const h = kepala_(sh);
  return sh.getRange(2, 1, n - 1, h.length).getValues().filter(function (r) { return r[0] !== ''; }).map(function (r) {
    const o = {};
    h.forEach(function (k, i) { if (k && (termasukPribadi || PRIBADI.indexOf(k) < 0)) o[k] = nilaiKeluar_(k, r[i]); });
    return o;
  });
}
function publik_(t, o) {
  const b = { _tabel: t };
  Object.keys(o).forEach(function (k) { if (PRIBADI.indexOf(k) < 0) b[k] = nilaiKeluar_(k, o[k]); });
  return b;
}
function bersih_(v, maks) {
  if (v === true || v === false) return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return v;
  if (v != null && typeof v === 'object') return JSON.stringify(v).slice(0, 20000);
  let s = String(v == null ? '' : v).slice(0, maks || 5000);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula injection
  return s;
}
function cariBaris_(sh, id) {
  const n = sh.getLastRow();
  if (n < 2) return 0;
  const ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
/** Simpan (tambah atau ubah) satu baris. Kolom yang tidak dikirim tidak diubah. */
function tulis_(t, data) {
  const sh = sheet_(t);
  const h = kepala_(sh);
  if (!data.id) data.id = idBaru_(AWALAN[t]);
  const i = cariBaris_(sh, data.id);
  const lama = i ? sh.getRange(i, 1, 1, h.length).getValues()[0] : h.map(function () { return ''; });
  const baru = h.map(function (k, j) {
    if (!(k in data)) return lama[j];
    const maks = k === 'materi' ? 45000 : k === 'laporan' || k === 'keahlian' || k === 'target' ? 3000 : 1000;
    return bersih_(data[k], maks);
  });
  if (i) sh.getRange(i, 1, 1, h.length).setValues([baru]); else sh.appendRow(baru);
  const o = {};
  h.forEach(function (k, j) { o[k] = baru[j]; });
  return o;
}
function satu_(t, id) { return baca_(t, true).filter(function (o) { return String(o.id) === String(id); })[0]; }
function idBaru_(awal) { return awal + '-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 36).toString(36).toUpperCase(); }
function hariIni_() { return Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd'); }

/* ===================== IZIN ===================== */
const TINGKAT = {
  pengurus: ['KODE_PENGURUS', 'KODE_RUMAHTANGGA', 'KODE_BENDAHARA', 'KODE_KOMISARIS'],
  pengajar: ['KODE_PENGAJAR', 'KODE_PENGURUS', 'KODE_RUMAHTANGGA', 'KODE_BENDAHARA', 'KODE_KOMISARIS'],
  rumahtangga: ['KODE_RUMAHTANGGA', 'KODE_KOMISARIS'],
  bendahara: ['KODE_BENDAHARA'],
  komisaris: ['KODE_KOMISARIS']
};
function izin_(peran, kode) {
  kode = String(kode || '');
  if (!kode) return false;
  return (TINGKAT[peran] || []).some(function (k) { const v = prop_(k); return v && v === kode; });
}

/* ===================== DRIVE ===================== */
function folder_(jalan) {
  let f = DriveApp.getFolderById(prop_('FOLDER_INDUK_ID'));
  jalan.forEach(function (nama) {
    nama = String(nama).replace(/[\\/:*?"<>|]/g, '-').trim().slice(0, 100) || 'Tanpa nama';
    const it = f.getFoldersByName(nama);
    f = it.hasNext() ? it.next() : f.createFolder(nama);
  });
  return f;
}
function simpanBerkas_(berkas, jalan, awalanNama) {
  if (!berkas || !berkas.isi) return null;
  const bytes = Utilities.base64Decode(berkas.isi);
  if (bytes.length > 15 * 1048576) throw new Error('besar');
  const nama = (awalanNama ? awalanNama + ' - ' : '') + String(berkas.nama || 'berkas').slice(0, 120);
  const file = folder_(jalan).createFile(Utilities.newBlob(bytes, berkas.tipe || 'application/octet-stream', nama));
  if (prop_('BAGIKAN_TAUTAN') === 'ya') file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: file.getUrl(), nama: nama };
}

/* ===================== EMAIL ===================== */
function kirimEmail_(ke, judul, isiHtml) {
  ke = String(ke || '').split(/[,;\s]+/).filter(function (e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); }).join(',');
  if (!ke) return 0;
  const situs = prop_('SITUS_URL');
  MailApp.sendEmail({
    to: ke, subject: '[GMNI Fisipol UGM] ' + judul, name: 'Sistem Komisariat GMNI Fisipol UGM',
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#370E5B;max-width:560px">' + isiHtml +
      '<p style="margin-top:24px;font-size:13px;color:#6B5A7E">Email otomatis dari Sistem Komisariat DPK GMNI Fisipol UGM' + (situs ? ' · <a href="' + situs + '">buka sistem</a>' : '') + '.</p></div>'
  });
  return ke.split(',').length;
}
function e_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function tautan_(jalan, teks) { const s = prop_('SITUS_URL'); return s ? '<p><a href="' + s + '#/' + encodeURI(jalan) + '" style="display:inline-block;background:#D31F2B;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">' + e_(teks) + '</a></p>' : ''; }
function rp_(n) { return 'Rp' + Math.round(+n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function tabelHtml_(baris) { return '<table style="border-collapse:collapse">' + baris.map(function (r) { return '<tr><td style="padding:4px 14px 4px 0;color:#6B5A7E">' + e_(r[0]) + '</td><td style="padding:4px 0;font-weight:bold">' + e_(r[1]) + '</td></tr>'; }).join('') + '</table>'; }

/* ===================== WEB APP ===================== */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  const aksi = e && e.parameter && e.parameter.aksi;
  if (aksi === 'semua') {
    const data = {};
    Object.keys(KOLOM).forEach(function (t) { if (RAHASIA.indexOf(t) < 0) data[t] = baca_(t, false); });
    return json_({ ok: true, data: data, periode: prop_('PERIODE') });
  }
  return json_({ ok: true, sistem: 'Sistem Komisariat GMNI Fisipol UGM', periode: prop_('PERIODE') });
}

function doPost(e) {
  let p;
  try { p = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'format' }); }
  const f = AKSI[p.aksi];
  if (!f) return json_({ ok: false, error: 'aksi' });
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const hasil = f(p);
    if (hasil && hasil.ok) catat_(p, hasil);
    return json_(hasil);
  }
  catch (err) {
    console.error(err);
    if (err.message === 'kode') return json_({ ok: false, error: 'kode' });
    if (err.message === 'besar') return json_({ ok: false, error: 'besar', pesan: 'Berkas terlalu besar.' });
    return json_({ ok: false, error: 'server', pesan: 'Gagal menyimpan: ' + err.message });
  } finally { lock.releaseLock(); }
}
/* Tulis satu baris di tab riwayat: kapan, aksi apa, data mana, siapa, dari perangkat apa. */
function catat_(p, hasil) {
  try {
    const b = (hasil.baris || [])[0] || {};
    const d = p.baris || {};
    sheet_('riwayat').appendRow([
      Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH:mm:ss'), teks_(p.aksi, 40), teks_(b._tabel || p.tabel || (hasil.hapus && hasil.hapus.tabel), 20),
      teks_(hasil.id || p.id || b.id || (hasil.hapus && hasil.hapus.id), 40), teks_(p.oleh || d.pengaju || d.peminjam, 80), teks_(p.peran, 20),
      teks_(p.perangkat, 120), teks_(p.id_perangkat, 20), teks_(d.judul || d.kegiatan || d.keperluan || p.status || p.catatan || '', 200)
    ].map(function (v) { return bersih_(v); }));
  } catch (e) { console.error(e); }
}
/* Kolom jejak untuk baris pengajuan baru. */
function jejak_(p) { return { dikirim: Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH:mm:ss'), perangkat: teks_(p.perangkat, 120), id_perangkat: teks_(p.id_perangkat, 20) }; }
function jam_(v) { v = teks_(v, 5); return /^\d{2}:\d{2}$/.test(v) ? v : ''; }

function wajib_(peran, p) { if (!izin_(peran, p.kode)) throw new Error('kode'); }
function teks_(v, maks) { return String(v == null ? '' : v).trim().slice(0, maks || 200); }

const AKSI = {
  /* Simpan baris di tabel umum (agenda, konten, alumni, progres, kelas, arsip). */
  simpan: function (p) {
    const t = p.tabel;
    if (!IZIN_TABEL[t]) return { ok: false, error: 'tabel' };
    wajib_(IZIN_TABEL[t], p);
    const d = p.baris || {};
    const izinKolom = KOLOM[t];
    const data = {};
    Object.keys(d).forEach(function (k) { if (izinKolom.indexOf(k) >= 0) data[k] = d[k]; });
    if (t === 'kelas') data.diperbarui = hariIni_();
    const o = tulis_(t, data);
    return { ok: true, id: o.id, baris: [publik_(t, o)] };
  },

  hapus: function (p) {
    const t = p.tabel;
    if (!IZIN_TABEL[t]) return { ok: false, error: 'tabel' };
    wajib_(IZIN_TABEL[t], p);
    const sh = sheet_(t);
    const i = cariBaris_(sh, p.id);
    if (i) sh.deleteRow(i);
    return { ok: true, hapus: { tabel: t, id: p.id } };
  },

  /* Pelaporan: unggah proposal / LPJ / evaluasi ke Drive. Terbuka untuk semua anggota. */
  unggah_dokumen: function (p) {
    const d = p.baris || {};
    const jenis = ['Proposal', 'LPJ', 'Evaluasi'].indexOf(d.jenis) >= 0 ? d.jenis : '';
    const kegiatan = teks_(d.kegiatan, 100);
    if (!jenis || !kegiatan || !teks_(d.pengaju) || !p.berkas) return { ok: false, error: 'data', pesan: 'Data belum lengkap.' };
    const periode = prop_('PERIODE').replace('/', '-');
    const jalan = ['Laporan Kegiatan', periode, kegiatan, jenis];
    const b = simpanBerkas_(p.berkas, jalan, jenis + ' ' + kegiatan);
    const o = tulis_('dokumen', Object.assign({ jenis: jenis, kegiatan: kegiatan, biro: teks_(d.biro, 60), pengaju: teks_(d.pengaju, 60), email: teks_(d.email, 80),
      tanggal: hariIni_(), nama_file: b.nama, tautan: b.url, folder: jalan.join('/'), catatan: teks_(d.catatan, 500), status: 'Diterima' }, jejak_(p)));
    kirimEmail_(prop_('EMAIL_SEKRETARIS'), jenis + ' masuk: ' + kegiatan,
      '<p><b>' + e_(o.pengaju) + '</b> (' + e_(o.biro) + ') mengunggah <b>' + e_(jenis) + '</b> untuk <b>' + e_(kegiatan) + '</b>.</p>' +
      (o.catatan ? '<p>Catatan: ' + e_(o.catatan) + '</p>' : '') + '<p><a href="' + b.url + '">Buka berkas di Drive</a></p>' + tautan_('pelaporan', 'Periksa di sistem'));
    return { ok: true, id: o.id, baris: [publik_('dokumen', o)] };
  },

  dokumen_status: function (p) {
    wajib_('pengurus', p);
    const status = ['Diterima', 'Perlu revisi', 'Disetujui'].indexOf(p.status) >= 0 ? p.status : 'Diterima';
    const o = tulis_('dokumen', { id: p.id, status: status, catatan: teks_(p.catatan, 500) });
    if (status !== 'Diterima' && o.email) {
      kirimEmail_(o.email, o.jenis + ' ' + o.kegiatan + ': ' + status,
        '<p>' + e_(o.jenis) + ' <b>' + e_(o.kegiatan) + '</b> berstatus <b>' + e_(status) + '</b>.</p>' + (o.catatan ? '<p>Catatan sekretaris: ' + e_(o.catatan) + '</p>' : '') + tautan_('pelaporan', 'Lihat di sistem'));
    }
    return { ok: true, baris: [publik_('dokumen', o)] };
  },

  /* Tugas persiapan acara: koordinator membagi tugas, pelaksana menerima email. */
  tugas_tambah: function (p) {
    wajib_('pengurus', p);
    const daftar = (Array.isArray(p.daftar) ? p.daftar : []).slice(0, 40);
    let email = 0;
    const baris = daftar.filter(function (t) { return teks_(t.judul) && teks_(t.pelaksana) && teks_(t.tenggat); }).map(function (t) {
      const o = tulis_('tugas', { kegiatan: teks_(t.kegiatan, 100), judul: teks_(t.judul, 160), pelaksana: teks_(t.pelaksana, 60), pelaksana_email: teks_(t.pelaksana_email, 80),
        koordinator: teks_(t.koordinator, 60), tenggat: teks_(t.tenggat, 10), selesai: false, selesai_pada: '', catatan: '', dibuat: hariIni_(), diingatkan: '' });
      email += kirimEmail_(o.pelaksana_email, 'Tugas untukmu: ' + o.judul,
        '<p>Halo ' + e_(o.pelaksana) + ',</p><p>' + e_(o.koordinator) + ' memberimu tugas persiapan <b>' + e_(o.kegiatan) + '</b>:</p>' +
        tabelHtml_([['Tugas', o.judul], ['Tenggat', o.tenggat], ['Koordinator', o.koordinator]]) +
        '<p>Kabari koordinator kalau sudah beres, supaya tugas ini dicentang.</p>' + tautan_('pelaporan/tugas/' + o.kegiatan, 'Lihat semua tugas acara'));
      return publik_('tugas', o);
    });
    return { ok: true, email: email, baris: baris };
  },

  tugas_cek: function (p) {
    wajib_('pengurus', p);
    const o = tulis_('tugas', { id: p.id, selesai: !!p.selesai, selesai_pada: p.selesai ? hariIni_() : '' });
    return { ok: true, baris: [publik_('tugas', o)] };
  },

  /* Usulan agenda dari anggota: masuk dengan status "usulan", baru tampil setelah pengurus mengubah statusnya. */
  agenda_usul: function (p) {
    const d = p.baris || {};
    if (!teks_(d.judul) || !teks_(d.mulai) || !teks_(p.oleh)) return { ok: false, error: 'data', pesan: 'Nama, kegiatan, dan tanggal wajib diisi.' };
    const o = tulis_('agenda', Object.assign({ judul: teks_(d.judul, 100), status: 'usulan', mulai: teks_(d.mulai, 10), selesai: teks_(d.selesai || d.mulai, 10),
      tempat: teks_(d.tempat, 80), biro: teks_(d.biro, 60), ringkas: teks_(d.ringkas, 300), gambar: '', tautan: '', diusulkan_oleh: teks_(p.oleh, 60) }, jejak_(p)));
    kirimEmail_(prop_('EMAIL_SEKRETARIS'), 'Usulan agenda: ' + o.judul,
      '<p>Ada usulan agenda baru dari anggota.</p>' + tabelHtml_([['Pengusul', o.diusulkan_oleh], ['Kegiatan', o.judul], ['Biro', o.biro], ['Tanggal', o.mulai + ' s.d. ' + o.selesai], ['Tempat', o.tempat], ['Ringkasan', o.ringkas]]) +
      tautan_('', 'Tinjau di menu Kelola agenda'));
    return { ok: true, id: o.id, baris: [publik_('agenda', o)] };
  },

  /* Sewa: terbuka untuk umum, keputusan oleh Rumah Tangga. */
  sewa_ajukan: function (p) {
    const d = p.baris || {};
    if (!teks_(d.peminjam) || !teks_(d.kontak) || !teks_(d.mulai) || !teks_(d.barang)) return { ok: false, error: 'data', pesan: 'Data belum lengkap.' };
    const biaya = Math.max(0, +d.biaya || 0);
    if (biaya > 0 && !p.berkas) return { ok: false, error: 'data', pesan: 'Bukti bayar belum diunggah.' };
    const jm = jam_(d.jam_mulai) || '00:00', js = jam_(d.jam_selesai) || '23:59';
    if (js <= jm) return { ok: false, error: 'data', pesan: 'Jam selesai harus setelah jam mulai.' };
    const mulai = teks_(d.mulai, 10), selesai = teks_(d.selesai || d.mulai, 10);
    if (/(^|,)sekre:/.test(String(d.barang))) {
      const tabrak = baca_('sewa', false).filter(function (s) {
        return (s.status === 'Disetujui' || s.status === 'Menunggu ACC') && /(^|,)sekre:/.test(String(s.barang)) &&
          !(String(s.selesai || s.mulai) < mulai || selesai < String(s.mulai)) && (s.jam_mulai || '00:00') < js && jm < (s.jam_selesai || '23:59');
      })[0];
      if (tabrak) return { ok: false, error: 'bentrok', pesan: 'Sekre sudah dipakai ' + tabrak.peminjam + ' pada jam itu (' + (tabrak.jam_mulai || '') + '–' + (tabrak.jam_selesai || '') + '). Pilih jam lain.' };
    }
    const b = p.berkas ? simpanBerkas_(p.berkas, ['Sewa', prop_('PERIODE').replace('/', '-'), 'Bukti bayar'], teks_(d.mulai, 10) + ' ' + teks_(d.peminjam, 60)) : null;
    const o = tulis_('sewa', Object.assign({ peminjam: teks_(d.peminjam, 80), status_peminjam: d.status_peminjam === 'Kader' ? 'Kader' : 'Umum', kontak: teks_(d.kontak, 80),
      barang: teks_(d.barang, 200), mulai: mulai, selesai: selesai, jam_mulai: jm, jam_selesai: js, keperluan: teks_(d.keperluan, 160),
      biaya: biaya, bukti: b ? b.url : '', status: 'Menunggu ACC', diputuskan_oleh: '', catatan_rt: '', dibuat: hariIni_() }, jejak_(p)));
    kirimEmail_(prop_('EMAIL_RUMAHTANGGA'), 'Pengajuan sewa: ' + o.peminjam,
      '<p>Ada pengajuan peminjaman yang menunggu ACC Rumah Tangga.</p>' +
      tabelHtml_([['Peminjam', o.peminjam + ' (' + o.status_peminjam + ')'], ['Kontak', o.kontak], ['Barang', o.barang], ['Tanggal', o.mulai + ' s.d. ' + o.selesai], ['Jam', o.jam_mulai + '–' + o.jam_selesai], ['Keperluan', o.keperluan], ['Biaya', biaya ? rp_(biaya) : 'Gratis'], ['Perangkat', o.perangkat]]) +
      (b ? '<p><a href="' + b.url + '">Lihat bukti bayar</a>. Cocokkan dengan mutasi QRIS sebelum memberi ACC.</p>' : '') + tautan_('sewa', 'Beri ACC di sistem'));
    return { ok: true, id: o.id, baris: [publik_('sewa', o)] };
  },

  sewa_putus: function (p) {
    wajib_('rumahtangga', p);
    const status = ['Disetujui', 'Ditolak', 'Selesai'].indexOf(p.status) >= 0 ? p.status : '';
    if (!status) return { ok: false, error: 'data' };
    const o = tulis_('sewa', { id: p.id, status: status, catatan_rt: teks_(p.catatan, 400), diputuskan_oleh: teks_(p.oleh, 60) || 'Rumah Tangga (BPH)' });
    if (status !== 'Selesai') kirimEmail_(o.kontak, 'Peminjaman ' + status.toLowerCase() + ': ' + o.barang,
      '<p>Halo ' + e_(o.peminjam) + ', pengajuan peminjamanmu untuk ' + e_(o.mulai) + ' pukul ' + e_(o.jam_mulai) + '–' + e_(o.jam_selesai) + ' <b>' + e_(status.toLowerCase()) + '</b>.</p>' + (o.catatan_rt ? '<p>Catatan Rumah Tangga: ' + e_(o.catatan_rt) + '</p>' : '') +
      (status === 'Ditolak' && +o.biaya > 0 ? '<p>Uang sewa akan dikembalikan penuh. Balas email ini dengan nomor rekening atau e-wallet tujuan.</p>' : ''));
    return { ok: true, baris: [publik_('sewa', o)] };
  },

  /* Perjalanan dinas: pengaju → Bendahara → Komisaris → laporan KPI. */
  dinas_ajukan: function (p) {
    const d = p.baris || {};
    const kpi = (Array.isArray(d.kpi) ? d.kpi : []).slice(0, 15).map(function (k) { return { indikator: teks_(k.indikator, 120), target: +k.target || 0, satuan: teks_(k.satuan, 20), realisasi: '' }; }).filter(function (k) { return k.indikator; });
    const anggaran = (Array.isArray(d.anggaran) ? d.anggaran : []).slice(0, 30).map(function (a) { return { item: teks_(a.item, 100), jumlah: Math.max(0, +a.jumlah || 0) }; }).filter(function (a) { return a.item; });
    if (!teks_(d.pengaju) || !teks_(d.tujuan) || !teks_(d.berangkat) || !kpi.length) return { ok: false, error: 'data', pesan: 'Data belum lengkap.' };
    const total = anggaran.reduce(function (n, a) { return n + a.jumlah; }, 0);
    const o = tulis_('dinas', Object.assign({ pengaju: teks_(d.pengaju, 60), biro: teks_(d.biro, 60), email: teks_(d.email, 80), tujuan: teks_(d.tujuan, 60), instansi: teks_(d.instansi, 160),
      berangkat: teks_(d.berangkat, 10), pulang: teks_(d.pulang, 10), anggaran: anggaran, total: total, kpi: kpi, target: teks_(d.target, 800),
      status: 'Menunggu Bendahara', catatan_bendahara: '', catatan_komisaris: '', laporan: '', dibuat: hariIni_() }, jejak_(p)));
    kirimEmail_(prop_('EMAIL_BENDAHARA'), 'Pengajuan dinas: ' + o.pengaju + ' ke ' + o.tujuan, ringkasDinas_(o, 'Pengajuan perjalanan dinas menunggu pemeriksaan Bendahara.') + tautan_('dinas/' + o.id, 'Periksa pengajuan'));
    return { ok: true, id: o.id, baris: [publik_('dinas', o)] };
  },

  dinas_putus: function (p) {
    const tahap = p.tahap === 'komisaris' ? 'komisaris' : 'bendahara';
    wajib_(tahap, p);
    const lama = satu_('dinas', p.id);
    if (!lama) return { ok: false, error: 'data' };
    const harus = tahap === 'bendahara' ? 'Menunggu Bendahara' : 'Menunggu Komisaris';
    if (lama.status !== harus) return { ok: false, error: 'tahap', pesan: 'Pengajuan ini tidak sedang menunggu ' + tahap + '.' };
    const catatan = teks_(p.catatan, 500);
    let o;
    if (tahap === 'bendahara') {
      o = tulis_('dinas', { id: p.id, catatan_bendahara: catatan, status: p.setuju ? 'Menunggu Komisaris' : 'Ditolak' });
      if (p.setuju) kirimEmail_(prop_('EMAIL_KOMISARIS'), 'Persetujuan dinas: ' + o.pengaju + ' ke ' + o.tujuan, ringkasDinas_(o, 'Bendahara sudah memeriksa dan meneruskan pengajuan ini. Catatan Bendahara: ' + (catatan || '-')) + tautan_('dinas/' + o.id, 'Beri keputusan'));
      else kirimEmail_(o.email, 'Pengajuan dinas ditolak Bendahara', ringkasDinas_(o, 'Pengajuanmu ditolak Bendahara. Alasan: ' + (catatan || '-')));
    } else {
      o = tulis_('dinas', { id: p.id, catatan_komisaris: catatan, status: p.setuju ? 'Disetujui' : 'Ditolak' });
      kirimEmail_([o.email, prop_('EMAIL_BENDAHARA')].join(','), 'Keputusan Komisaris: dinas ke ' + o.tujuan + ' ' + (p.setuju ? 'disetujui' : 'ditolak'),
        ringkasDinas_(o, 'Komisaris ' + (p.setuju ? 'menyetujui' : 'menolak') + ' perjalanan ini. Catatan: ' + (catatan || '-')) +
        (p.setuju ? '<p>Setelah pulang, laporkan angka realisasi setiap KPI di sistem paling lambat satu minggu.</p>' : '') + tautan_('dinas/' + o.id, 'Buka pengajuan'));
    }
    return { ok: true, baris: [publik_('dinas', o)] };
  },

  dinas_lapor: function (p) {
    wajib_('pengurus', p);
    const lama = satu_('dinas', p.id);
    if (!lama || lama.status !== 'Disetujui') return { ok: false, error: 'tahap', pesan: 'Hanya perjalanan yang sudah disetujui yang bisa dilaporkan.' };
    const kpi = (lama.kpi || []).map(function (k, i) { const r = (p.kpi || [])[i] || {}; return Object.assign({}, k, { realisasi: teks_(r.realisasi, 20) }); });
    const o = tulis_('dinas', { id: p.id, kpi: kpi, laporan: teks_(p.laporan, 3000), status: 'Selesai' });
    kirimEmail_(prop_('EMAIL_BENDAHARA'), 'Laporan KPI dinas: ' + o.tujuan, ringkasDinas_(o, 'Pengaju sudah melaporkan hasil perjalanan.') + '<p>' + e_(o.laporan) + '</p>' + tautan_('dinas/' + o.id, 'Lihat laporan'));
    return { ok: true, baris: [publik_('dinas', o)] };
  }
};

function ringkasDinas_(o, pembuka) {
  const kpi = nilaiKeluar_('kpi', o.kpi), ang = nilaiKeluar_('anggaran', o.anggaran);
  return '<p>' + e_(pembuka) + '</p>' +
    tabelHtml_([['Pengaju', o.pengaju + ' (' + o.biro + ')'], ['Tujuan', o.tujuan + ': ' + o.instansi], ['Tanggal', o.berangkat + ' s.d. ' + o.pulang], ['Total anggaran', rp_(o.total)]]) +
    '<p><b>Rincian anggaran</b><br>' + ang.map(function (a) { return e_(a.item) + ': ' + rp_(a.jumlah); }).join('<br>') + '</p>' +
    '<p><b>KPI</b><br>' + kpi.map(function (k) { return e_(k.indikator) + ': target ' + e_(k.target) + ' ' + e_(k.satuan) + (k.realisasi !== '' && k.realisasi != null ? ', realisasi ' + e_(k.realisasi) : ''); }).join('<br>') + '</p>' +
    '<p><b>Target</b><br>' + e_(o.target) + '</p>';
}

/* ===================== PENGINGAT HARIAN ===================== */
/** Dijalankan otomatis tiap pagi (dipasang oleh fungsi pasang). */
function pengingatHarian() {
  const sh = sheet_('tugas');
  const h = kepala_(sh);
  const n = sh.getLastRow();
  if (n < 2) return;
  const rows = sh.getRange(2, 1, n - 1, h.length).getValues();
  const col = function (k) { return h.indexOf(k); };
  const hari = new Date(hariIni_() + 'T00:00:00');
  rows.forEach(function (r, i) {
    if (String(r[col('selesai')]).toUpperCase() === 'TRUE' || !r[col('pelaksana_email')] || !r[col('tenggat')]) return;
    const t = r[col('tenggat')] instanceof Date ? r[col('tenggat')] : new Date(String(r[col('tenggat')]) + 'T00:00:00');
    const sisa = Math.round((t - hari) / 864e5);
    const kunci = sisa === 2 ? 'H-2' : sisa === 0 ? 'H' : '';
    if (!kunci || String(r[col('diingatkan')]).indexOf(kunci + ';') >= 0) return;
    kirimEmail_(r[col('pelaksana_email')], (sisa ? 'Dua hari lagi: ' : 'Hari ini tenggat: ') + r[col('judul')],
      '<p>Halo ' + e_(r[col('pelaksana')]) + ', pengingat untuk tugas persiapan <b>' + e_(r[col('kegiatan')]) + '</b>:</p>' +
      tabelHtml_([['Tugas', r[col('judul')]], ['Tenggat', Utilities.formatDate(t, ZONA, 'd MMMM yyyy')], ['Koordinator', r[col('koordinator')]]]) + tautan_('pelaporan/tugas/' + r[col('kegiatan')], 'Lihat tugas'));
    sh.getRange(i + 2, col('diingatkan') + 1).setValue(String(r[col('diingatkan')] || '') + kunci + ';');
  });
}

/* ===================== ALAT BANTU ADMIN ===================== */
/** Hapus baris uji (nama/judul diawali "TES ") dari semua tabel. Jalankan dari editor. */
function hapusTes() {
  Object.keys(KOLOM).forEach(function (t) {
    const sh = sheet_(t);
    const n = sh.getLastRow();
    if (n < 2) return;
    const h = kepala_(sh);
    const v = sh.getRange(2, 1, n - 1, h.length).getValues();
    for (let i = v.length - 1; i >= 0; i--) if (v[i].some(function (x) { return /^TES /.test(String(x)); })) sh.deleteRow(i + 2);
  });
}
/** Kirim email uji ke Sekretaris untuk memastikan izin Gmail sudah aktif. */
function ujiEmail() { Logger.log(kirimEmail_(prop_('EMAIL_SEKRETARIS'), 'Uji email sistem', '<p>Kalau email ini sampai, notifikasi sistem sudah berjalan.</p>')); }
