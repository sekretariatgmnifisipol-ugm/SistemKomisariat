/* =====================================================================
   KONFIGURASI SISTEM KOMISARIAT · GMNI Fisipol UGM
   ---------------------------------------------------------------------
   Ini satu-satunya file yang perlu diubah saat pergantian kepengurusan.
   Baca README.md bagian "Serah terima" sebelum mengubah.
   ===================================================================== */
window.KONFIG = {
  /* URL Web App Apps Script (berakhiran /exec). Kosong = MODE CONTOH:
     semua data diambil dari js/data-contoh.js dan perubahan hanya
     tersimpan di browser ini. Cocok untuk mencoba tanpa merusak data. */
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzeiFpwRX-tT4zjOn27cCyqhqtt5SZ0ZiC4gquRpGr7rlvVScg0eEeZM89jKV4XqF1F3A/exec",

  PERIODE: "2026/2027",
  NAMA: "GMNI Fisipol UGM",
  NAMA_PANJANG: "Dewan Pengurus Komisariat GMNI Fisipol UGM",
  INSTAGRAM: "gmnifisipolugm",
  YOUTUBE: "https://www.youtube.com/@gmnifisipolugm",
  EMAIL_SEKRETARIAT: "sekretariat.gmni.fisipol@gmail.com",

  /* Pemegang peran. Email di sini hanya ditampilkan; email yang benar-benar
     dipakai untuk kirim notifikasi diatur di Apps Script (Script Properties)
     supaya tidak tersebar di GitHub. */
  PERAN: {
    komisaris:   { jabatan: "Komisaris",              nama: "M. Salman Alfarisi Putra" },
    sekjen:      { jabatan: "Sekretaris Jenderal",    nama: "Fayyaz Iftikhar" },
    sekretaris:  { jabatan: "Sekretaris",             nama: "Hassan" },
    bendahara:   { jabatan: "Bendahara",              nama: "Azzahra Mutiara, Benjamin Rasyad" },
    rumahtangga: { jabatan: "Rumah Tangga (BPH)",     nama: "Badan Pengurus Harian" }
  },

  BIRO: [
    "Media dan Informasi", "Pengembangan Kader", "Kajian Strategis", "Ekonomi Kreatif",
    "Gerakan Sarinah", "Hubungan Eksternal", "Pengabdian Masyarakat", "Penjaringan Anggota",
    "Badan Pengurus Harian"
  ],

  /* Relasi alumni: empat folder instansi. Urutan = urutan tampil. */
  INSTANSI: [
    { id: "pemerintah", nama: "Pemerintah",     ket: "Kementerian, lembaga negara, pemerintah daerah, BUMN." },
    { id: "swasta",     nama: "Swasta",         ket: "Perusahaan, media, konsultan, startup." },
    { id: "lsm",        nama: "LSM",            ket: "NGO, lembaga bantuan hukum, organisasi masyarakat sipil." },
    { id: "mantan",     nama: "Mantan Anggota", ket: "Alumni komisariat yang bisa dihubungi lintas bidang." }
  ],
  /* Karakteristik yang bisa dipakai menyortir alumni. Tambah sesuka hati. */
  KARAKTER: [
    "Kebijakan publik", "Riset dan data", "Advokasi hukum", "Media dan komunikasi", "Diplomasi",
    "Pembangunan desa", "Ekonomi dan bisnis", "Gender dan inklusi", "Lingkungan", "Teknologi",
    "Mentor lomba", "Pembicara diskusi", "Bisa menerima magang"
  ],
  /* Tahap kerja sama yang muncul di cabang pohon progres. */
  TAHAP: ["Kontak awal", "Audiensi", "Diskusi atau kelas", "Kerja sama program", "Magang kader", "Pendanaan", "Tindak lanjut"],

  /* Masterclass: tiga jalur kelas. */
  JALUR: [
    { id: "project", nama: "Project",                  ket: "Membuat program, kampanye, acara, dan produk dari ide sampai jalan." },
    { id: "riset",   nama: "Riset dan Jurnal",         ket: "Pengambilan data, analisis, menulis kajian dan jurnal." },
    { id: "lomba",   nama: "Lomba",                    ket: "Esai, KTI, debat, MUN, business plan: persiapan sampai juara." }
  ],

  /* Pelaporan kegiatan */
  JENIS_DOKUMEN: ["Proposal", "LPJ", "Evaluasi"],
  MAKS_UNGGAH_MB: 15,

  /* Sewa sekretariat dan peralatan. Tarif dalam rupiah per hari.
     Tarif khusus kader = untuk kegiatan internal biro. */
  INVENTARIS: [
    { id: "sekre",     nama: "Ruang sekretariat",          satuan: "hari", tarif: 50000, kader: 0, stok: 1 },
    { id: "proyektor", nama: "Proyektor dan layar",        satuan: "hari", tarif: 40000, kader: 0, stok: 1 },
    { id: "sound",     nama: "Sound portable dan 2 mic",   satuan: "hari", tarif: 60000, kader: 15000, stok: 1 },
    { id: "tikar",     nama: "Tikar (paket 5 lembar)",     satuan: "hari", tarif: 15000, kader: 0, stok: 3 },
    { id: "banner",    nama: "Stand banner",               satuan: "hari", tarif: 10000, kader: 0, stok: 2 },
    { id: "toa",       nama: "Megafon / toa",              satuan: "hari", tarif: 20000, kader: 0, stok: 2 }
  ],
  /* Gambar QRIS komisariat. Ganti file assets/qris.svg dengan QRIS asli (png/jpg juga bisa). */
  QRIS_GAMBAR: "assets/qris.svg",
  QRIS_NAMA: "GMNI FISIPOL UGM",

  /* Kategori arsip */
  ARSIP: ["AD/ART", "Peraturan Organisasi", "SK dan Surat", "Arsip Kegiatan", "Keuangan"]
};
