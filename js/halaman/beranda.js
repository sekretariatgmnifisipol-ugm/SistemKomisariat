/* BERANDA: agenda yang sedang dan akan berjalan, karya terbaru, dan ringkasan kerja. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;

  function acara(a) {
    const sisa = fmt.sisaHari(a.mulai);
    const waktu = a.status === "digarap" ? (a.mulai ? "Target " + fmt.tanggal(a.mulai) : "Tanggal menyusul")
      : fmt.rentang(a.mulai, a.selesai) + (sisa > 0 && a.status === "segera" ? ", " + fmt.jarak(a.mulai) : "");
    return `<article class="acara"><b>${esc(a.judul)}</b><span class="waktu">${esc(waktu)}</span>
      <p>${esc(a.ringkas)}${a.tempat ? " <strong>" + esc(a.tempat) + ".</strong>" : ""}</p></article>`;
  }

  function gambar(el) {
    const urut = (a, b) => String(a.mulai || "9").localeCompare(String(b.mulai || "9"));
    const jalan = D.agenda.filter((a) => a.status === "berlangsung").sort(urut);
    const segera = D.agenda.filter((a) => a.status === "segera").sort(urut);
    const garap = D.agenda.filter((a) => a.status === "digarap").sort(urut);
    const sorot = jalan[0] || segera[0] || garap[0];

    const yt = D.konten.filter((k) => k.jenis === "youtube").sort((a, b) => String(a.tayang).localeCompare(String(b.tayang)));
    const pod = D.konten.filter((k) => k.jenis === "podcast").sort((a, b) => String(a.tayang).localeCompare(String(b.tayang)));
    const vUtama = yt[0];

    const tugasBeres = D.tugas.filter((t) => t.selesai).length;
    const tunggu = {
      dok: D.dokumen.filter((d) => d.status !== "Disetujui").length,
      sewa: D.sewa.filter((s) => s.status === "Menunggu ACC").length,
      dinas: D.dinas.filter((d) => /Menunggu/.test(d.status)).length
    };
    const relasiBulan = D.progres.filter((p) => fmt.sisaHari(p.tanggal) > -45).length;
    const kini = App.isoTgl();
    const sekreHariIni = D.sewa.filter((x) => (x.status === "Disetujui" || x.status === "Menunggu ACC") && /(^|,)sekre:/.test(x.barang) && x.jam_mulai
      && String(x.mulai) <= kini && String(x.selesai || x.mulai) >= kini).sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));
    const usulan = D.agenda.filter((a) => a.status === "usulan").length;

    const gelombang = () => `<span class="gelombang" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="height:${6 + Math.round(Math.abs(Math.sin(i * 1.7) * 16))}px"></i>`).join("")}</span>`;

    el.innerHTML = `
<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <h1 class="rv"><span>Dashboard</span> <span>GMNI Fisipol UGM</span></h1>
      <p class="lead rv" style="--d:90ms">Pusat kerja Komisariat ${esc(K.PERIODE)}: agenda, sewa sekre, laporan kegiatan, relasi alumni, dan arsip. Setiap pengajuan tercatat di spreadsheet komisariat lengkap dengan nama pengajunya.</p>
      <div class="kepala-aksi rv" style="--d:160ms">
        <button class="tombol" type="button" data-gulir="agenda">Lihat agenda</button>
        <a class="tombol hantu" href="#/sewa">Cek jadwal sekre</a>
      </div>
    </div>
    ${sorot ? `<a class="sorot rv" style="--d:220ms" href="#/pelaporan/tugas/${encodeURIComponent(sorot.judul)}">
      <div class="sorot-foto">${sorot.gambar ? `<img src="${esc(sorot.gambar)}" alt="${esc(sorot.judul)}">` : `<img src="assets/kader-bersama.jpg" alt="Kader GMNI Fisipol UGM berfoto bersama dengan bendera GMNI">`}</div>
      <div class="sorot-isi"><p class="waktu">${sorot.status === "berlangsung" ? "Sedang berlangsung" : "Berikutnya"} · ${esc(fmt.rentang(sorot.mulai, sorot.selesai))}</p>
      <h2>${esc(sorot.judul)}</h2><p>${esc(sorot.ringkas)}</p></div></a>` : ""}
  </div>
</section>

<section class="lembar" id="agenda">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Agenda komisariat</h2><p>Apa yang sedang berjalan, yang akan datang, dan yang masih digarap pengurus.</p></div>
      <div class="aksi-baris" style="margin:0"><span class="halus">${D.agenda.filter((a) => a.status === "selesai").length} kegiatan selesai periode ini</span>
      <button class="tombol ungu kecil" type="button" id="tambah-agenda">Kelola agenda${usulan ? ` <small>${usulan} usulan</small>` : ""}</button></div></div>
    <div class="agenda-kol">
      <section class="rv"><h3>Berlangsung <small>${jalan.length}</small></h3>${jalan.map(acara).join("") || `<p>Belum ada kegiatan yang berjalan.</p>`}</section>
      <section class="rv" style="--d:70ms"><h3>Akan datang <small>${segera.length}</small></h3>${segera.map(acara).join("") || `<p class="kosong">Belum ada jadwal.</p>`}</section>
      <section class="rv" style="--d:140ms"><h3>Sedang digarap <small>${garap.length}</small></h3>${garap.map(acara).join("") || `<p class="kosong">Belum ada.</p>`}</section>
    </div>
  </div>
</section>

<section class="lembar ajukan" id="ajukan">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Ajukan</h2><p>Mulai dari dua hal yang paling sering: meminjam sekre dan mengusulkan agenda. Nama dan perangkat pengaju ikut tercatat di spreadsheet.</p></div></div>
    <div class="ajukan-grid">
      <a class="ajukan-kartu rv" href="#/sewa">
        <img src="assets/ruang.jpg" alt="" loading="lazy">
        <div><h3>Sewa sekre dan peralatan</h3>
        <p>${sekreHariIni.length ? `Sekre hari ini dipakai ${esc(sekreHariIni.map((x) => x.jam_mulai.replace(":", ".") + "–" + String(x.jam_selesai).replace(":", ".")).join(" dan "))}.` : "Sekre kosong hari ini."} Pilih tanggal dan jam di kalender, bayar lewat QRIS, tunggu ACC Rumah Tangga.</p>
        <span class="tombol kecil">Ajukan sewa</span></div>
      </a>
      <div class="ajukan-kartu rv" style="--d:80ms">
        <img src="assets/ngobrol.jpg" alt="" loading="lazy">
        <div><h3>Usulkan agenda</h3>
        <p>Punya rencana kegiatan? Kirim usulannya. Pengurus meninjau, lalu agenda tampil di beranda untuk semua anggota.</p>
        <button class="tombol kecil" type="button" id="usul-agenda">Usulkan agenda</button></div>
      </div>
    </div>
    <p class="ajukan-lain rv">Proposal, LPJ, dan evaluasi lewat <a href="#/pelaporan">Pelaporan</a>. Perjalanan dinas lewat <a href="#/dinas">Dinas</a>.</p>
  </div>
</section>

<section class="lembar putih">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Karya terbaru kami</h2><p>Video YouTube dan podcast Ngopi Marhaen. Sedang diproduksi, tayang mulai awal tahun.</p></div>
      <div class="aksi-baris" style="margin:0"><a class="tombol ungu kecil" href="${esc(K.YOUTUBE)}" target="_blank" rel="noopener">Kanal YouTube</a>
      <button class="tombol hantu kecil" type="button" id="tambah-karya">Tambah karya</button></div></div>
    <div class="karya">
      ${vUtama ? `<article class="karya-utama rv">
        ${App.idYoutube(vUtama.tautan) ? App.pemutar(vUtama.tautan, vUtama.judul)
          : `<div class="layar"><img src="assets/materi.jpg" alt=""><span class="segera">${vUtama.status === "tayang" ? "Tayang" : "Segera tayang " + esc(fmt.tanggal(vUtama.tayang))}</span><span class="putar" aria-hidden="true"></span></div>`}
        <div class="isi"><h3>${esc(vUtama.judul)}</h3><p class="seri" style="margin:.4rem 0 0">${esc(vUtama.seri)} · ${esc(vUtama.durasi)}</p><p>${esc(vUtama.ringkas)}</p></div>
      </article>` : ""}
      <div class="siniar">
        ${pod.concat(yt.slice(1)).map((k, i) => `<article class="episode rv" style="--d:${i * 70}ms">
          <span class="sampul" aria-hidden="true">${k.jenis === "podcast" ? "#" + (i + 1) : "YT"}</span>
          <div><b>${esc(k.judul)}</b><p class="meta">${esc(k.seri)} · ${esc(k.durasi)} · ${k.status === "tayang" ? "tayang" : "tayang " + esc(fmt.tanggal(k.tayang, true))}</p>${gelombang()}</div>
        </article>`).join("")}
      </div>
    </div>
  </div>
</section>

<section class="lembar ungu">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Yang sedang menunggu</h2><p>Semua anggota bisa melihat pengajuan yang belum diputuskan dan tugas yang belum dicentang.</p></div></div>
    <div class="angka rv" style="--kol:5">
      <div><b>${tugasBeres}/${D.tugas.length}</b><span>tugas persiapan sudah dicentang</span></div>
      <div><b>${tunggu.dok}</b><span>dokumen menunggu diperiksa</span></div>
      <div><b>${tunggu.sewa}</b><span>sewa menunggu ACC Rumah Tangga</span></div>
      <div><b>${tunggu.dinas}</b><span>perjalanan dinas menunggu persetujuan</span></div>
      <div><b>${relasiBulan}</b><span>kabar relasi alumni 45 hari terakhir</span></div>
    </div><!--/angka-->
  </div>
</section>

<section class="lembar">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Semua ruang kerja</h2><p>Satu tempat untuk setiap urusan komisariat.</p></div></div>
    <ul class="modul">
      <li class="rv"><a href="#/relasi"><b>Relasi Alumni</b><p>${D.alumni.length} alumni di empat folder: pemerintah, swasta, LSM, dan mantan anggota. Lengkap dengan pohon progres kerja sama.</p><span class="status-modul">Buka folder</span></a></li>
      <li class="rv" style="--d:60ms"><a href="#/masterclass"><b>Masterclass</b><p>${D.kelas.length} kelas dari kader sebelumnya untuk jalur project, riset dan jurnal, serta lomba.</p><span class="status-modul">Mulai belajar</span></a></li>
      <li class="rv"><a href="#/pelaporan"><b>Pelaporan</b><p>Proposal, LPJ, dan evaluasi langsung masuk folder Drive. Koordinator membagi tugas lewat email.</p><span class="status-modul">${D.dokumen.length} dokumen masuk</span></a></li>
      <li class="rv" style="--d:60ms"><a href="#/sewa"><b>Sewa</b><p>Pinjam sekretariat dan peralatan, bayar lewat QRIS, tunggu ACC Rumah Tangga.</p><span class="status-modul">${tunggu.sewa} menunggu ACC</span></a></li>
      <li class="rv" style="--d:120ms"><a href="#/dinas"><b>Perjalanan Dinas</b><p>Ajukan rencana, anggaran, dan KPI. Bendahara memeriksa, Komisaris menyetujui.</p><span class="status-modul">${tunggu.dinas} menunggu</span></a></li>
      <li class="rv" style="--d:180ms"><a href="#/arsip"><b>Arsip dan AD/ART</b><p>Anggaran Dasar, Anggaran Rumah Tangga, peraturan organisasi, SK, dan arsip kegiatan.</p><span class="status-modul">${D.arsip.length} dokumen</span></a></li>
    </ul>
  </div>
</section>`;

    $$("[data-gulir]", el).forEach((b) => b.addEventListener("click", () => {
      const t = document.getElementById(b.dataset.gulir);
      if (t) t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }));
    $("#tambah-agenda", el).addEventListener("click", kelolaAgenda);
    $("#tambah-karya", el).addEventListener("click", () => formKarya());
    $("#usul-agenda", el).addEventListener("click", formUsul);
  }

  /* Pengurus mengubah status agenda atau menambah agenda baru. */
  function kelolaAgenda() {
    const urut = D.agenda.slice().sort((a, b) => (a.status === "usulan") !== (b.status === "usulan") ? (a.status === "usulan" ? -1 : 1) : String(b.mulai).localeCompare(String(a.mulai)));
    const dlg = App.dialog(`<h2>Kelola agenda</h2>
      <p>Pilih agenda untuk diubah, atau tambah yang baru. Perubahan langsung tampil di beranda.</p>
      <div class="aksi-baris" style="margin:0 0 1rem"><button class="tombol kecil" type="button" data-baru>Tambah agenda baru</button></div>
      <div class="tabel-wrap"><table class="tabel"><thead><tr><th>Agenda</th><th>Status</th><th></th></tr></thead><tbody>
      ${urut.map((a) => `<tr><td class="utama">${esc(a.judul)}<br><span class="halus">${esc(fmt.rentang(a.mulai, a.selesai))}${a.status === "usulan" && a.diusulkan_oleh ? " · diusulkan " + esc(a.diusulkan_oleh) : ""}</span></td><td>${App.lencana(LABEL[a.status])}</td><td><button class="tautan" type="button" data-ubah="${esc(a.id)}">Ubah</button></td></tr>`).join("")}
      </tbody></table></div>`, "lebar");
    $("[data-baru]", dlg).addEventListener("click", () => { dlg.close(); formAgenda(); });
    $$("[data-ubah]", dlg).forEach((b) => b.addEventListener("click", () => { dlg.close(); formAgenda(App.cari("agenda", b.dataset.ubah)); }));
  }
  const LABEL = { usulan: "Usulan", berlangsung: "Berlangsung", segera: "Akan datang", digarap: "Sedang digarap", selesai: "Selesai" };

  function formAgenda(a) {
    a = a || {};
    const dlg = App.dialog(`<h2>${a.id ? "Ubah agenda" : "Agenda baru"}</h2>
      <form novalidate>
        <div class="f"><label class="l" for="ag-judul">Nama kegiatan <span class="req">*</span></label><input id="ag-judul" type="text" required maxlength="100" value="${esc(a.judul)}"><p class="err">Isi nama kegiatan.</p></div>
        <div class="baris2">
          <div class="f"><label class="l" for="ag-status">Status</label><select id="ag-status">${Object.keys(LABEL).map((k) => `<option value="${k}"${a.status === k ? " selected" : ""}>${LABEL[k]}</option>`).join("")}</select></div>
          <div class="f"><label class="l" for="ag-biro">Biro penanggung jawab</label><select id="ag-biro">${K.BIRO.map((b) => `<option${a.biro === b ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></div>
        </div>
        <div class="baris2">
          <div class="f"><label class="l" for="ag-mulai">Mulai</label><input id="ag-mulai" type="date" value="${esc(a.mulai)}"></div>
          <div class="f"><label class="l" for="ag-selesai">Selesai</label><input id="ag-selesai" type="date" value="${esc(a.selesai)}"></div>
        </div>
        <div class="f"><label class="l" for="ag-tempat">Tempat</label><input id="ag-tempat" type="text" maxlength="80" value="${esc(a.tempat)}"></div>
        <div class="f"><label class="l" for="ag-ringkas">Ringkasan satu atau dua kalimat</label><textarea id="ag-ringkas" maxlength="300">${esc(a.ringkas)}</textarea></div>
        <div class="f"><label class="l" for="ag-gambar">Alamat gambar <small>(boleh kosong, misal assets/ktd-sawah.jpg)</small></label><input id="ag-gambar" type="text" value="${esc(a.gambar)}"></div>
        <div class="aksi-baris"><button class="tombol" type="submit">Simpan agenda</button>${a.id ? `<button class="tautan" type="button" data-hapus>Hapus agenda</button>` : ""}</div>
      </form>`);
    const f = $("form", dlg);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!App.tandai(f, App.wajib(f))) return;
      const baris = { id: a.id || "", judul: $("#ag-judul", f).value.trim(), status: $("#ag-status", f).value, biro: $("#ag-biro", f).value,
        mulai: $("#ag-mulai", f).value, selesai: $("#ag-selesai", f).value, tempat: $("#ag-tempat", f).value.trim(),
        ringkas: $("#ag-ringkas", f).value.trim(), gambar: $("#ag-gambar", f).value.trim(), tautan: a.tautan || "" };
      try { await App.kirim("simpan", { tabel: "agenda", awal: "AG", baris }, "pengurus"); dlg.close(); App.kabar("Agenda tersimpan."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
    const h = $("[data-hapus]", dlg);
    if (h) h.addEventListener("click", async () => {
      if (!confirm("Hapus agenda " + a.judul + "?")) return;
      try { await App.kirim("hapus", { tabel: "agenda", id: a.id }, "pengurus"); dlg.close(); App.kabar("Agenda dihapus."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  /* Siapa pun boleh mengusulkan agenda. Usulan masuk Sheet dengan status "usulan" dan baru tampil setelah pengurus mengubah statusnya. */
  function formUsul() {
    const dlg = App.dialog(`<h2>Usulkan agenda</h2>
      <p>Usulan masuk ke spreadsheet komisariat bersama nama dan perangkatmu. Pengurus akan meninjau sebelum agenda tampil di beranda.</p>
      <form novalidate>
        <div class="f"><label class="l" for="us-nama">Nama pengusul <span class="req">*</span></label><input id="us-nama" type="text" required maxlength="60" autocomplete="name" value="${esc(App.namaSaya())}"><p class="err">Tulis namamu.</p></div>
        <div class="f"><label class="l" for="us-judul">Nama kegiatan <span class="req">*</span></label><input id="us-judul" type="text" required maxlength="100"><p class="err">Isi nama kegiatan.</p></div>
        <div class="baris2">
          <div class="f"><label class="l" for="us-biro">Biro</label><select id="us-biro">${K.BIRO.map((b) => `<option>${esc(b)}</option>`).join("")}</select></div>
          <div class="f"><label class="l" for="us-tempat">Tempat</label><input id="us-tempat" type="text" maxlength="80" placeholder="Contoh: sekretariat"></div>
        </div>
        <div class="baris2">
          <div class="f"><label class="l" for="us-mulai">Tanggal mulai <span class="req">*</span></label><input id="us-mulai" type="date" required min="${App.isoTgl()}"><p class="err">Pilih tanggal.</p></div>
          <div class="f"><label class="l" for="us-selesai">Tanggal selesai</label><input id="us-selesai" type="date" min="${App.isoTgl()}"></div>
        </div>
        <div class="f"><label class="l" for="us-ringkas">Apa kegiatannya? <span class="req">*</span></label><textarea id="us-ringkas" required maxlength="300" placeholder="Satu atau dua kalimat: tujuan dan siapa pesertanya."></textarea><p class="err">Ceritakan singkat kegiatannya.</p></div>
        <div class="aksi-baris"><button class="tombol" type="submit">Kirim usulan</button><button class="tombol hantu" type="button" data-tutup>Batal</button></div>
      </form>`);
    const f = $("form", dlg);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!App.tandai(f, App.wajib(f))) return;
      const btn = $("[type=submit]", f); btn.disabled = true; btn.textContent = "Mengirim...";
      const baris = { judul: $("#us-judul", f).value.trim(), biro: $("#us-biro", f).value, tempat: $("#us-tempat", f).value.trim(),
        mulai: $("#us-mulai", f).value, selesai: $("#us-selesai", f).value || $("#us-mulai", f).value, ringkas: $("#us-ringkas", f).value.trim() };
      try { await App.kirim("agenda_usul", { baris, nama_pengirim: $("#us-nama", f).value.trim() }); dlg.close(); App.kabar("Usulan terkirim. Pengurus akan meninjaunya."); App.segarkan(); }
      catch (err) { App.kabar(err.message, true); btn.disabled = false; btn.textContent = "Kirim usulan"; }
    });
  }

  function formKarya() {
    const dlg = App.dialog(`<h2>Tambah karya</h2>
      <p>Video YouTube atau episode podcast. Kalau belum tayang, kosongkan tautan: kartu akan tampil sebagai "segera tayang".</p>
      <form novalidate>
        <div class="baris2">
          <div class="f"><label class="l" for="kr-jenis">Jenis</label><select id="kr-jenis"><option value="youtube">Video YouTube</option><option value="podcast">Podcast</option></select></div>
          <div class="f"><label class="l" for="kr-status">Status</label><select id="kr-status"><option value="produksi">Sedang diproduksi</option><option value="tayang">Sudah tayang</option></select></div>
        </div>
        <div class="f"><label class="l" for="kr-judul">Judul <span class="req">*</span></label><input id="kr-judul" type="text" required maxlength="120"><p class="err">Isi judul.</p></div>
        <div class="baris3">
          <div class="f"><label class="l" for="kr-seri">Seri</label><input id="kr-seri" type="text" maxlength="60" placeholder="Ngopi Marhaen #3"></div>
          <div class="f"><label class="l" for="kr-durasi">Durasi</label><input id="kr-durasi" type="text" maxlength="20" placeholder="45 menit"></div>
          <div class="f"><label class="l" for="kr-tayang">Tanggal tayang</label><input id="kr-tayang" type="date"></div>
        </div>
        <div class="f"><label class="l" for="kr-tautan">Tautan YouTube atau Spotify</label><input id="kr-tautan" type="url" placeholder="https://"></div>
        <div class="f"><label class="l" for="kr-ringkas">Ringkasan</label><textarea id="kr-ringkas" maxlength="300"></textarea></div>
        <div class="aksi-baris"><button class="tombol" type="submit">Simpan karya</button></div>
      </form>`);
    const f = $("form", dlg);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!App.tandai(f, App.wajib(f))) return;
      const v = (id) => $("#kr-" + id, f).value.trim();
      const baris = { jenis: v("jenis"), status: v("status"), judul: v("judul"), seri: v("seri"), durasi: v("durasi"), tayang: v("tayang"), tautan: v("tautan"), ringkas: v("ringkas") };
      try { await App.kirim("simpan", { tabel: "konten", awal: "KN", baris }, "pengurus"); dlg.close(); App.kabar("Karya tersimpan."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  App.rute(/^$/, gambar, "beranda");
})();
