/* =====================================================================
   INTI: alat bantu, penyimpanan data, pengirim aksi, router, komponen.
   Halaman-halaman ada di js/halaman/*.js dan mendaftar lewat App.rute().
   ===================================================================== */
(function () {
  const K = window.KONFIG;
  const MODE_CONTOH = !K.SCRIPT_URL;
  const KUNCI_UMUM = "gmni-sistem";
  const KUNCI = KUNCI_UMUM + ":" + K.PERIODE;

  /* ---------- alat bantu ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const BLN = BULAN.map((b) => b.slice(0, 3));

  function tgl(s) {
    if (!s) return null;
    if (s instanceof Date) return s;
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
  }
  function hariIni() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function isoTgl(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  const fmt = {
    tanggal(s, pendek) { const d = tgl(s); if (!d || isNaN(d)) return "-"; return d.getDate() + " " + (pendek ? BLN : BULAN)[d.getMonth()] + " " + d.getFullYear(); },
    rentang(a, b) {
      const x = tgl(a), y = tgl(b);
      if (!x) return "Tanggal menyusul";
      if (!y || +x === +y) return fmt.tanggal(x);
      if (x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth()) return x.getDate() + "–" + y.getDate() + " " + BULAN[y.getMonth()] + " " + y.getFullYear();
      return fmt.tanggal(x, true) + " – " + fmt.tanggal(y, true);
    },
    rupiah(n) { return "Rp" + Math.round(+n || 0).toLocaleString("id-ID"); },
    jarak(s) {
      const d = tgl(s); if (!d) return "";
      const h = Math.round((d - hariIni()) / 864e5);
      if (h === 0) return "hari ini";
      if (h === 1) return "besok";
      if (h === -1) return "kemarin";
      return h > 0 ? h + " hari lagi" : -h + " hari lalu";
    },
    sisaHari(s) { const d = tgl(s); return d ? Math.round((d - hariIni()) / 864e5) : null; },
    inisial(n) { return String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase(); }
  };

  /* Warna identitas per orang: stabil dari namanya, pucat, hanya untuk inisial. */
  const RONA = ["#E9DDF7", "#FFE3A3", "#F9D3D5", "#DDEBD3", "#D7E6F5", "#F7DCC4"];
  function rona(nama) { let h = 0; for (const c of String(nama)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return RONA[h % RONA.length]; }

  function idBaru(awal) { return awal + "-" + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 4).toUpperCase(); }

  /* ---------- data ---------- */
  const TABEL = ["agenda", "konten", "alumni", "progres", "kelas", "dokumen", "tugas", "sewa", "dinas", "arsip"];
  const D = {};
  TABEL.forEach((t) => (D[t] = []));

  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function simpanLokal() { try { localStorage.setItem(KUNCI + (MODE_CONTOH ? ":contoh" : ":tembolok"), JSON.stringify(D)); } catch (e) {} }
  function isi(data) { TABEL.forEach((t) => (D[t] = Array.isArray(data[t]) ? data[t] : [])); normal(); }
  function normal() {
    D.tugas.forEach((t) => { t.selesai = t.selesai === true || t.selesai === "TRUE" || t.selesai === "true"; });
    D.dinas.forEach((d) => {
      ["anggaran", "kpi"].forEach((k) => { if (typeof d[k] === "string") { try { d[k] = JSON.parse(d[k] || "[]"); } catch (e) { d[k] = []; } } });
      d.total = +d.total || (d.anggaran || []).reduce((a, b) => a + (+b.jumlah || 0), 0);
    });
    D.sewa.forEach((s) => (s.biaya = +s.biaya || 0));
  }

  async function muat() {
    if (MODE_CONTOH) {
      let lokal = null;
      try { lokal = JSON.parse(localStorage.getItem(KUNCI + ":contoh") || "null"); } catch (e) {}
      isi(lokal || salin(window.DATA_CONTOH));
      return;
    }
    // Tampilkan tembolok dulu supaya cepat, lalu segarkan dari Sheet.
    try { const t = JSON.parse(localStorage.getItem(KUNCI + ":tembolok") || "null"); if (t) isi(t); } catch (e) {}
    const r = await fetch(K.SCRIPT_URL + "?aksi=semua&t=" + Date.now());
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "gagal memuat");
    isi(j.data);
    simpanLokal();
  }

  function cari(tabel, id) { return D[tabel].find((x) => x.id === id); }
  function pasang(tabel, baris) {
    const i = D[tabel].findIndex((x) => x.id === baris.id);
    if (i >= 0) D[tabel][i] = Object.assign({}, D[tabel][i], baris); else D[tabel].push(baris);
  }

  /* ---------- kode akses per peran ---------- */
  const PERAN_NAMA = { pengurus: "pengurus", pengajar: "pengajar masterclass", rumahtangga: "Rumah Tangga (BPH)", bendahara: "Bendahara", komisaris: "Komisaris" };
  function kodeTersimpan(peran) { try { return sessionStorage.getItem(KUNCI + ":kode:" + peran) || ""; } catch (e) { return ""; } }
  function simpanKode(peran, k) { try { k ? sessionStorage.setItem(KUNCI + ":kode:" + peran, k) : sessionStorage.removeItem(KUNCI + ":kode:" + peran); } catch (e) {} }

  /* Nama orang yang memakai perangkat ini; ikut tercatat di Sheet pada setiap tindakan. */
  function namaSaya() { try { return localStorage.getItem(KUNCI_UMUM + ":nama") || ""; } catch (e) { return ""; } }
  function simpanNama(n) { try { n ? localStorage.setItem(KUNCI_UMUM + ":nama", n) : localStorage.removeItem(KUNCI_UMUM + ":nama"); } catch (e) {} }

  /* Penanda perangkat: id acak yang tinggal di peramban ini, plus jenis perangkat dan peramban. */
  function perangkat() {
    let id = "";
    try { id = localStorage.getItem(KUNCI_UMUM + ":perangkat") || ""; if (!id) { id = "P-" + Math.random().toString(36).slice(2, 8).toUpperCase(); localStorage.setItem(KUNCI_UMUM + ":perangkat", id); } } catch (e) { id = "P-SESI"; }
    const ua = navigator.userAgent || "";
    const sistem = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? ((ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\sBuild|\))/) || [])[1] || "Android") : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Lainnya";
    const peramban = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Peramban lain";
    return { id_perangkat: id, perangkat: sistem.trim() + " · " + peramban + " · layar " + screen.width + "×" + screen.height };
  }

  function mintaKode(peran) {
    const ada = kodeTersimpan(peran);
    if (ada && namaSaya()) return Promise.resolve(ada);
    return new Promise((ok, batal) => {
      const dlg = dialog(`
        <h2>Kode ${esc(PERAN_NAMA[peran])}</h2>
        <p>Tindakan ini hanya untuk ${esc(PERAN_NAMA[peran])}. Tulis namamu dan masukkan kode akses yang dibagikan saat serah terima kepengurusan. Namamu dicatat di spreadsheet sebagai orang yang mengubah data.</p>
        ${MODE_CONTOH ? `<p class="catatan">Mode contoh: kode apa saja diterima, misalnya <b>uji</b>.</p>` : ""}
        <form class="f-kode" novalidate>
          <div class="f"><label class="l" for="kode-nama">Nama kamu</label><input id="kode-nama" type="text" autocomplete="name" maxlength="60" required value="${esc(namaSaya())}"><p class="err">Tulis namamu.</p></div>
          <div class="f"><label class="l" for="kode-in">Kode akses</label><input id="kode-in" type="password" autocomplete="off" required value="${esc(ada)}"><p class="err">Masukkan kode akses.</p></div>
          <div class="aksi-baris"><button class="tombol" type="submit">Lanjut</button><button class="tombol hantu" type="button" data-tutup>Batal</button></div>
        </form>`);
      let selesai = false;
      const f = $("form", dlg);
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!tandai(f, wajib(f))) return;
        const v = $("#kode-in", dlg).value.trim();
        simpanNama($("#kode-nama", dlg).value.trim());
        simpanKode(peran, v); selesai = true; dlg.close(); ok(v);
      });
      dlg.addEventListener("close", () => { if (!selesai) batal(new Error("batal")); });
      setTimeout(() => $(namaSaya() ? "#kode-in" : "#kode-nama", dlg).focus(), 30);
    });
  }

  /* ---------- kirim aksi ---------- */
  async function kirim(aksi, isiAksi, peran) {
    let kode = "";
    if (peran) kode = await mintaKode(peran);
    const nama = (isiAksi && isiAksi.nama_pengirim) || namaSaya();
    if (isiAksi && isiAksi.nama_pengirim) simpanNama(isiAksi.nama_pengirim);
    const paket = Object.assign({ aksi, kode, peran: peran || "", oleh: nama, dikirim: new Date().toISOString() }, perangkat(), isiAksi);
    let hasil;
    if (MODE_CONTOH) {
      await new Promise((r) => setTimeout(r, 350));
      hasil = AKSI_LOKAL[aksi](paket);
      simpanLokal();
    } else {
      const r = await fetch(K.SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(paket) });
      hasil = await r.json();
      if (!hasil.ok) {
        if (hasil.error === "kode" && peran) { simpanKode(peran, ""); throw new Error("Kode akses salah. Coba lagi."); }
        throw new Error(hasil.pesan || hasil.error || "Gagal menyimpan");
      }
      (hasil.baris || []).forEach((b) => pasang(b._tabel, b));
      if (hasil.hapus && D[hasil.hapus.tabel]) D[hasil.hapus.tabel] = D[hasil.hapus.tabel].filter((x) => x.id !== hasil.hapus.id);
      normal(); simpanLokal();
    }
    return hasil;
  }

  /* Tiruan aksi server untuk mode contoh. Logikanya sama dengan apps-script/Code.gs. */
  const AKSI_LOKAL = {
    simpan(p) { const b = Object.assign({}, p.baris); if (!b.id) b.id = idBaru(p.awal || "ID"); pasang(p.tabel, b); normal(); return { ok: true, id: b.id }; },
    hapus(p) { D[p.tabel] = D[p.tabel].filter((x) => x.id !== p.id); return { ok: true }; },
    unggah_dokumen(p) {
      const b = Object.assign({ id: idBaru("DK"), tanggal: isoTgl(), status: "Diterima", tautan: "" }, p.baris);
      b.folder = "Laporan Kegiatan/" + K.PERIODE.replace("/", "-") + "/" + b.kegiatan + "/" + b.jenis;
      b.nama_file = p.berkas ? p.berkas.nama : b.nama_file;
      pasang("dokumen", b); return { ok: true, id: b.id, email: 0 };
    },
    dokumen_status(p) { pasang("dokumen", { id: p.id, status: p.status, catatan: p.catatan || "" }); return { ok: true }; },
    tugas_tambah(p) { p.daftar.forEach((t) => pasang("tugas", Object.assign({ id: idBaru("TG"), selesai: false, selesai_pada: "", dibuat: isoTgl() }, t))); normal(); return { ok: true, email: 0 }; },
    tugas_cek(p) { pasang("tugas", { id: p.id, selesai: !!p.selesai, selesai_pada: p.selesai ? isoTgl() : "" }); return { ok: true }; },
    sewa_ajukan(p) { const b = Object.assign({ id: idBaru("SW"), status: "Menunggu ACC", dibuat: isoTgl(), diputuskan_oleh: "", catatan_rt: "" }, p.baris); b.bukti = p.berkas ? "(bukti: " + p.berkas.nama + ")" : ""; pasang("sewa", b); return { ok: true, id: b.id }; },
    sewa_putus(p) { pasang("sewa", { id: p.id, status: p.status, catatan_rt: p.catatan || "", diputuskan_oleh: p.oleh || K.PERAN.rumahtangga.nama }); return { ok: true }; },
    agenda_usul(p) { pasang("agenda", Object.assign({ id: idBaru("AG"), status: "usulan", gambar: "", tautan: "" }, p.baris, { diusulkan_oleh: p.oleh })); return { ok: true }; },
    dinas_ajukan(p) { const b = Object.assign({ id: idBaru("DN"), status: "Menunggu Bendahara", dibuat: isoTgl(), catatan_bendahara: "", catatan_komisaris: "", laporan: "" }, p.baris); pasang("dinas", b); normal(); return { ok: true, id: b.id }; },
    dinas_putus(p) {
      const d = cari("dinas", p.id); if (!d) return { ok: false, error: "tidak ada" };
      if (p.tahap === "bendahara") { d.catatan_bendahara = p.catatan || ""; d.status = p.setuju ? "Menunggu Komisaris" : "Ditolak"; }
      else { d.catatan_komisaris = p.catatan || ""; d.status = p.setuju ? "Disetujui" : "Ditolak"; }
      return { ok: true };
    },
    dinas_lapor(p) { const d = cari("dinas", p.id); d.kpi = p.kpi; d.laporan = p.laporan; d.status = "Selesai"; return { ok: true }; }
  };

  /* ---------- berkas ---------- */
  function bacaBerkas(file) {
    return new Promise((ok, gagal) => {
      if (file.size > K.MAKS_UNGGAH_MB * 1048576) return gagal(new Error("Berkas lebih dari " + K.MAKS_UNGGAH_MB + " MB."));
      const r = new FileReader();
      r.onload = () => ok({ nama: file.name, tipe: file.type || "application/octet-stream", isi: String(r.result).split(",")[1] });
      r.onerror = () => gagal(new Error("Berkas tidak bisa dibaca."));
      r.readAsDataURL(file);
    });
  }

  /* ---------- komponen ---------- */
  function dialog(html, kelas) {
    const d = document.createElement("dialog");
    d.className = "dlg " + (kelas || "");
    d.innerHTML = `<button class="dlg-x" type="button" data-tutup aria-label="Tutup">×</button>` + html;
    document.body.appendChild(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-tutup]")) d.close(); });
    d.addEventListener("close", () => setTimeout(() => d.remove(), 200));
    d.showModal();
    return d;
  }
  let toastT;
  function kabar(pesan, buruk) {
    const t = $("#kabar"); t.textContent = pesan; t.className = "kabar tampil" + (buruk ? " buruk" : "");
    clearTimeout(toastT); toastT = setTimeout(() => (t.className = "kabar"), 4200);
  }
  function lencana(status) {
    const s = String(status || "");
    const jenis = /setuju|selesai|tayang|diterima|berlangsung/i.test(s) ? "ok" : /tolak|revisi|lewat/i.test(s) ? "buruk" : "tunggu";
    return `<span class="lencana ${jenis}">${esc(s || "-")}</span>`;
  }
  function wajah(nama, besar) { return `<span class="wajah${besar ? " besar" : ""}" style="background:${rona(nama)}" aria-hidden="true">${esc(fmt.inisial(nama))}</span>`; }

  /* Markdown sederhana untuk materi kelas dan dokumen. Aman: semua teks di-escape dulu. */
  function md(src) {
    const baris = String(src || "").replace(/\r/g, "").split("\n");
    let out = "", daftar = null, para = [];
    const inline = (t) => esc(t)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|#[^)\s]*)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    const tutupPara = () => { if (para.length) { out += "<p>" + inline(para.join(" ")) + "</p>"; para = []; } };
    const tutupDaftar = () => { if (daftar) { out += `</${daftar}>`; daftar = null; } };
    baris.forEach((b) => {
      let m;
      if (!b.trim()) { tutupPara(); tutupDaftar(); return; }
      if ((m = b.match(/^(#{1,4})\s+(.*)/))) { tutupPara(); tutupDaftar(); const n = Math.min(Math.max(m[1].length, 2), 4); out += `<h${n}>${inline(m[2])}</h${n}>`; return; }
      if ((m = b.match(/^>\s?(.*)/))) { tutupPara(); tutupDaftar(); out += `<blockquote>${inline(m[1])}</blockquote>`; return; }
      if ((m = b.match(/^\s*[-*]\s+(.*)/)) || (m = b.match(/^\s*\d+[.)]\s+(.*)/))) {
        tutupPara(); const jenis = /^\s*\d/.test(b) ? "ol" : "ul";
        if (daftar !== jenis) { tutupDaftar(); out += `<${jenis}>`; daftar = jenis; }
        out += `<li>${inline(m[1])}</li>`; return;
      }
      tutupDaftar(); para.push(b.trim());
    });
    tutupPara(); tutupDaftar();
    return out;
  }

  function idYoutube(url) {
    const m = String(url || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : "";
  }
  /* Pemutar YouTube ringan: gambar sampul dulu, iframe baru dimuat saat ditekan. */
  function pemutar(url, judul) {
    const id = idYoutube(url);
    if (!id) return "";
    return `<button class="pemutar" type="button" data-yt="${id}" aria-label="Putar video ${esc(judul)}">
      <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy"><span class="putar" aria-hidden="true"></span></button>`;
  }
  document.addEventListener("click", (e) => {
    const p = e.target.closest(".pemutar[data-yt]"); if (!p) return;
    const f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + p.dataset.yt + "?autoplay=1&rel=0";
    f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true; f.title = p.getAttribute("aria-label");
    f.className = "pemutar-iframe"; p.replaceWith(f);
  });

  /* Tab: elemen [data-tab] mengatur panel [data-panel] dengan nilai yang sama. */
  function tab(root, awal, ubah) {
    const set = (v) => {
      $$("[data-tab]", root).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === v ? "true" : "false"));
      $$("[data-panel]", root).forEach((p) => (p.hidden = p.dataset.panel !== v));
      if (ubah) ubah(v);
    };
    $$("[data-tab]", root).forEach((b) => b.addEventListener("click", () => set(b.dataset.tab)));
    set(awal);
  }

  /* Tampilkan pesan salah di form. */
  function tandai(form, salah) {
    $$(".f.salah", form).forEach((f) => f.classList.remove("salah"));
    salah.forEach((el) => el.closest(".f") && el.closest(".f").classList.add("salah"));
    if (salah[0]) { salah[0].focus(); return false; }
    return true;
  }
  function wajib(form) {
    return $$("[required]", form).filter((el) => (el.type === "checkbox" ? !el.checked : !String(el.value).trim()));
  }

  /* ---------- router ---------- */
  const RUTE = [];
  function rute(pola, gambar, menu) { RUTE.push({ pola, gambar, menu }); }
  function buka(jalan) { location.hash = "#/" + jalan.replace(/^#?\/?/, ""); }
  function render() {
    const jalan = decodeURIComponent(location.hash.replace(/^#\/?/, "")) || "";
    const isiEl = $("#isi");
    for (const r of RUTE) {
      const m = jalan.match(r.pola);
      if (m) {
        $$(".nav a").forEach((a) => a.setAttribute("aria-current", a.dataset.menu === r.menu ? "page" : "false"));
        document.body.classList.remove("nav-buka");
        // Wadah baru setiap render, supaya pendengar klik halaman lama ikut terbuang.
        isiEl.innerHTML = "";
        const wadah = document.createElement("div");
        isiEl.appendChild(wadah);
        try { r.gambar(wadah, m.slice(1)); }
        catch (err) { console.error(err); isiEl.innerHTML = `<section class="kepala"><div class="wrap"><h1>Halaman gagal dimuat</h1><p class="lead">${esc(err.message)}</p></div></section>`; }
        munculkan(isiEl);
        if (!App._lompat) window.scrollTo(0, 0);
        App._lompat = false;
        const h1 = $("h1", isiEl);
        document.title = (r.menu === "beranda" ? "Sistem Komisariat" : h1 ? h1.textContent : "Sistem") + " · " + K.NAMA;
        return;
      }
    }
    buka("");
  }
  function munculkan(root) {
    const els = $$(".rv", root);
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    els.forEach((e) => io.observe(e));
  }
  function segarkan() { App._lompat = true; render(); }

  /* ---------- mulai ---------- */
  async function mulai() {
    $("#menu-btn").addEventListener("click", () => {
      const b = document.body.classList.toggle("nav-buka");
      $("#menu-btn").setAttribute("aria-expanded", b ? "true" : "false");
    });
    if (MODE_CONTOH) $("#pita-mode").hidden = false;
    try { await muat(); }
    catch (err) {
      console.error(err);
      if (!D.agenda.length) {
        isi(salin(window.DATA_CONTOH));
        const pita = $("#pita-mode"); pita.hidden = false;
        pita.querySelector("p, .wrap").textContent = "Belum tersambung ke Google Sheet, jadi yang tampil adalah data contoh. Pengajuan belum bisa disimpan. Coba muat ulang beberapa saat lagi.";
        kabar("Tidak bisa tersambung ke Google Sheet. Menampilkan data contoh.", true);
      }
      else kabar("Tidak bisa menyegarkan data. Menampilkan data terakhir yang tersimpan.", true);
    }
    window.addEventListener("hashchange", render);
    render();
  }

  window.App = { K, D, MODE_CONTOH, $, $$, esc, fmt, tgl, isoTgl, hariIni, rona, wajah, lencana, md, idYoutube, pemutar, dialog, kabar, tab, tandai, wajib, kirim, cari, bacaBerkas, rute, buka, segarkan, munculkan, mintaKode, namaSaya, idBaru, _lompat: false };
  document.addEventListener("DOMContentLoaded", mulai);
})();
