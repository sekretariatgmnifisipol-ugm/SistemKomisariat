/* PELAPORAN: proposal, LPJ, dan evaluasi ke folder Drive; tugas persiapan acara dengan email dan ceklis. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;
  const KET = { Proposal: "Sebelum acara. Rencana, anggaran, kepanitiaan.", LPJ: "Setelah acara. Laporan pertanggungjawaban dan keuangan.", Evaluasi: "Setelah acara. Apa yang berhasil dan yang perlu diperbaiki." };

  function daftarKegiatan() {
    return [...new Set(D.agenda.map((a) => a.judul).concat(D.dokumen.map((d) => d.kegiatan), D.tugas.map((t) => t.kegiatan)).filter(Boolean))].sort();
  }
  function tabAtas(aktif) {
    return `<div class="tabs rv" role="tablist" style="margin:1.6rem 0 0">
      <a class="tombol ${aktif === "dok" ? "ungu" : "hantu"} kecil" href="#/pelaporan">Dokumen kegiatan</a>
      <a class="tombol ${aktif === "tugas" ? "ungu" : "hantu"} kecil" href="#/pelaporan/tugas">Tugas persiapan</a></div>`;
  }

  /* ---------- dokumen ---------- */
  function dokumen(el) {
    const keg = daftarKegiatan();
    const lengkap = keg.filter((k) => D.dokumen.some((d) => d.kegiatan === k)).map((k) => ({ k, ada: K.JENIS_DOKUMEN.map((j) => D.dokumen.find((d) => d.kegiatan === k && d.jenis === j)) }));
    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div><h1 class="rv">Pelaporan kegiatan</h1>
  <p class="lead rv" style="--d:80ms">Unggah proposal, LPJ, dan evaluasi di sini. Berkas otomatis masuk ke folder Drive GMNI yang rapi per periode, kegiatan, dan jenis dokumen.</p>
  ${tabAtas("dok")}</div>
  <div class="angka rv" style="--d:140ms;--kol:3">${K.JENIS_DOKUMEN.map((j, i) => `<div class="${i === 2 ? "merah" : ""}"><b>${D.dokumen.filter((d) => d.jenis === j).length}</b><span>${esc(j)} masuk</span></div>`).join("")}</div><!--/angka-->
</div></section>

<section class="lembar rapat">
  <div class="wrap dua">
    <form id="f-dok" class="panel rv" novalidate>
      <h2 style="font-size:clamp(1.6rem,3vw,2.2rem);margin-bottom:1rem">Unggah dokumen</h2>
      <div class="f"><span class="l">Jenis dokumen</span>
        <div class="jenis-pilih" role="radiogroup">${K.JENIS_DOKUMEN.map((j, i) => `<label><input type="radio" name="jenis" value="${esc(j)}"${i === 0 ? " checked" : ""}><span><b>${esc(j)}</b><small>${esc(KET[j] || "")}</small></span></label>`).join("")}</div></div>
      <div class="f"><label class="l" for="d-keg">Nama kegiatan <span class="req">*</span></label><input id="d-keg" type="text" list="d-keg-list" required maxlength="100" placeholder="Pilih atau ketik nama kegiatan"><datalist id="d-keg-list">${keg.map((k) => `<option value="${esc(k)}">`).join("")}</datalist><p class="err">Isi nama kegiatan. Pakai nama yang sama untuk proposal, LPJ, dan evaluasi supaya masuk satu folder.</p></div>
      <div class="baris2">
        <div class="f"><label class="l" for="d-biro">Biro</label><select id="d-biro">${K.BIRO.map((b) => `<option>${esc(b)}</option>`).join("")}</select></div>
        <div class="f"><label class="l" for="d-pengaju">Nama pengunggah <span class="req">*</span></label><input id="d-pengaju" type="text" required maxlength="60"><p class="err">Isi namamu.</p></div>
      </div>
      <div class="f"><label class="l" for="d-email">Email pengunggah <small>(untuk kabar jika perlu revisi)</small></label><input id="d-email" type="email" maxlength="80"></div>
      <div class="f"><label class="unggah" id="d-zona"><input id="d-berkas" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" required>
        <b>Pilih atau seret berkas ke sini</b><span>PDF, Word, Excel, atau PowerPoint. Maksimal ${K.MAKS_UNGGAH_MB} MB.</span><span class="nama-berkas" id="d-nama"></span></label><p class="err">Pilih berkas yang akan diunggah.</p></div>
      <div class="f"><label class="l" for="d-cat">Catatan untuk sekretaris</label><textarea id="d-cat" maxlength="500" style="min-height:80px"></textarea></div>
      <p class="jalan-map" id="d-jalan"></p>
      <div class="aksi-baris"><button class="tombol" type="submit">Unggah ke Drive</button></div>
    </form>

    <aside class="lengket">
      <div class="panel rv">
        <h3>Kelengkapan per kegiatan</h3>
        <p class="halus">Setiap kegiatan butuh tiga dokumen. Kosong berarti belum diunggah.</p>
        <div class="tabel-wrap"><table class="tabel lengkap"><thead><tr><th>Kegiatan</th>${K.JENIS_DOKUMEN.map((j) => `<th>${esc(j)}</th>`).join("")}</tr></thead><tbody>
        ${lengkap.map((r) => `<tr><td class="utama">${esc(r.k)}</td>${r.ada.map((d) => `<td>${d ? App.lencana(d.status) : `<span class="halus">-</span>`}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="4">Belum ada dokumen.</td></tr>`}
        </tbody></table></div>
      </div>
    </aside>
  </div>
</section>

<section class="lembar putih">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Dokumen masuk</h2><p>Semua dokumen yang diunggah, terbaru di atas. Sekretaris mengubah status setelah memeriksa.</p></div>
      <div class="f" style="margin:0;min-width:260px"><label class="l" for="d-cari">Cari dokumen</label><input id="d-cari" type="search" placeholder="Kegiatan, biro, nama"></div></div>
    <div class="tabel-wrap rv"><table class="tabel"><thead><tr><th>Dokumen</th><th>Jenis</th><th>Kegiatan</th><th>Biro dan pengunggah</th><th>Tanggal</th><th>Status</th><th></th></tr></thead><tbody id="d-baris"></tbody></table></div>
  </div>
</section>`;

    const f = $("#f-dok", el), berkas = $("#d-berkas", f), zona = $("#d-zona", f);
    const jalan = () => {
      const j = ($("[name=jenis]:checked", f) || {}).value || "Proposal";
      const k = $("#d-keg", f).value.trim() || "Nama kegiatan";
      $("#d-jalan", f).innerHTML = `Masuk ke Drive: Laporan Kegiatan / ${esc(K.PERIODE.replace("/", "-"))} / <span>${esc(k)}</span> / <span>${esc(j)}</span>`;
    };
    f.addEventListener("input", jalan); f.addEventListener("change", jalan); jalan();
    berkas.addEventListener("change", () => ($("#d-nama", f).textContent = berkas.files[0] ? berkas.files[0].name + " · " + (berkas.files[0].size / 1048576).toFixed(1) + " MB" : ""));
    ["dragover", "dragenter"].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add("seret"); }));
    ["dragleave", "drop"].forEach((ev) => zona.addEventListener(ev, () => zona.classList.remove("seret")));
    zona.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) { berkas.files = e.dataTransfer.files; berkas.dispatchEvent(new Event("change")); } });

    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!App.tandai(f, App.wajib(f))) return;
      const btn = $("[type=submit]", f); btn.disabled = true; btn.textContent = "Mengunggah...";
      try {
        const b = await App.bacaBerkas(berkas.files[0]);
        const baris = { jenis: $("[name=jenis]:checked", f).value, kegiatan: $("#d-keg", f).value.trim(), biro: $("#d-biro", f).value, pengaju: $("#d-pengaju", f).value.trim(), email: $("#d-email", f).value.trim(), catatan: $("#d-cat", f).value.trim() };
        await App.kirim("unggah_dokumen", { baris, berkas: b, nama_pengirim: baris.pengaju });
        App.kabar(baris.jenis + " masuk ke folder " + baris.kegiatan + ".");
        App.segarkan();
      } catch (err) { App.kabar(err.message, true); }
      finally { btn.disabled = false; btn.textContent = "Unggah ke Drive"; }
    });

    const isiTabel = () => {
      const q = $("#d-cari", el).value.trim().toLowerCase();
      const r = D.dokumen.filter((d) => !q || [d.kegiatan, d.biro, d.pengaju, d.jenis, d.nama_file].join(" ").toLowerCase().includes(q))
        .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
      $("#d-baris", el).innerHTML = r.map((d) => `<tr>
        <td class="utama">${d.tautan ? `<a href="${esc(d.tautan)}" target="_blank" rel="noopener">${esc(d.nama_file)}</a>` : esc(d.nama_file)}${d.catatan ? `<br><span class="halus">${esc(d.catatan)}</span>` : ""}</td>
        <td>${esc(d.jenis)}</td><td>${esc(d.kegiatan)}</td><td>${esc(d.biro)}<br><span class="halus">${esc(d.pengaju)}</span></td>
        <td style="white-space:nowrap">${esc(fmt.tanggal(d.tanggal, true))}</td><td>${App.lencana(d.status)}</td>
        <td><button class="tautan" type="button" data-status="${esc(d.id)}">Periksa</button></td></tr>`).join("") || `<tr><td colspan="7">Tidak ada dokumen yang cocok.</td></tr>`;
    };
    $("#d-cari", el).addEventListener("input", isiTabel); isiTabel();
    $("#d-baris", el).addEventListener("click", (e) => { const b = e.target.closest("[data-status]"); if (b) periksa(App.cari("dokumen", b.dataset.status)); });
  }

  function periksa(d) {
    const dlg = App.dialog(`<h2>Periksa dokumen</h2><p><b>${esc(d.jenis)}: ${esc(d.kegiatan)}</b><br>${esc(d.nama_file)} · diunggah ${esc(d.pengaju)}</p>
      <form novalidate>
        <div class="f"><span class="l">Status</span><div class="chips">${["Diterima", "Perlu revisi", "Disetujui"].map((s) => `<label class="chip"><input type="radio" name="st" value="${s}"${d.status === s ? " checked" : ""}><span>${s}</span></label>`).join("")}</div></div>
        <div class="f"><label class="l" for="ps-cat">Catatan untuk pengunggah</label><textarea id="ps-cat" maxlength="500">${esc(d.catatan)}</textarea></div>
        <p class="halus">Jika status Perlu revisi dan pengunggah menulis email, catatan ini dikirim ke emailnya.</p>
        <div class="aksi-baris"><button class="tombol" type="submit">Simpan status</button></div>
      </form>`);
    $("form", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      try { await App.kirim("dokumen_status", { id: d.id, status: $("[name=st]:checked", dlg).value, catatan: $("#ps-cat", dlg).value.trim() }, "pengurus"); dlg.close(); App.kabar("Status dokumen diperbarui."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  /* ---------- tugas persiapan ---------- */
  function kelasTenggat(t) {
    if (t.selesai) return "";
    const s = fmt.sisaHari(t.tenggat);
    return s < 0 ? "lewat" : s <= 3 ? "dekat" : "";
  }
  function blokKegiatan(nama, satu) {
    const t = D.tugas.filter((x) => x.kegiatan === nama).sort((a, b) => (a.selesai - b.selesai) || String(a.tenggat).localeCompare(String(b.tenggat)));
    const beres = t.filter((x) => x.selesai).length, p = t.length ? Math.round((beres / t.length) * 100) : 0;
    const lewat = t.filter((x) => kelasTenggat(x) === "lewat").length;
    const ag = D.agenda.find((a) => a.judul === nama);
    return `<section class="keg rv">
      <div class="keg-atas"><div><h3>${satu ? esc(nama) : `<a href="#/pelaporan/tugas/${encodeURIComponent(nama)}" style="text-decoration:none">${esc(nama)}</a>`}</h3>
        <p class="koor">Koordinator: ${esc((t[0] || {}).koordinator || "-")}${ag ? " · acara " + esc(fmt.rentang(ag.mulai, ag.selesai)) : ""}${lewat ? ` · <span style="color:var(--merah)">${lewat} tugas lewat tenggat</span>` : ""}</p></div>
        <p class="persen">${p}%<small>${beres} dari ${t.length} tugas</small></p></div>
      <div class="bilah" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Kemajuan persiapan ${esc(nama)}"><i style="width:${p}%"></i></div>
      <ul class="ceklis">${t.map((x) => `<li class="${x.selesai ? "beres" : ""}">
        <button class="centang" type="button" role="checkbox" aria-checked="${x.selesai}" aria-label="Tandai ${esc(x.judul)}" data-cek="${esc(x.id)}"></button>
        <span class="t"><b>${esc(x.judul)}</b><span>${esc(x.pelaksana)}${x.selesai && x.selesai_pada ? " · beres " + esc(fmt.tanggal(x.selesai_pada, true)) : ""}</span></span>
        <span class="tenggat ${kelasTenggat(x)}">${x.selesai ? "Selesai" : esc(fmt.tanggal(x.tenggat, true)) + "<br>" + esc(fmt.jarak(x.tenggat))}</span></li>`).join("")}</ul>
      <div class="aksi-baris"><button class="tombol hantu kecil" type="button" data-tambah="${esc(nama)}">Tambah tugas</button></div>
    </section>`;
  }

  function tugas(el, [satu]) {
    const keg = [...new Set(D.tugas.map((t) => t.kegiatan))];
    const urutan = keg.sort((a, b) => {
      const ta = (D.agenda.find((x) => x.judul === a) || {}).mulai || "9", tb = (D.agenda.find((x) => x.judul === b) || {}).mulai || "9";
      return ta.localeCompare(tb);
    });
    const tampil = satu ? [satu] : urutan;
    const belum = D.tugas.filter((t) => !t.selesai);
    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div>${satu ? `<p class="jejak rv"><a href="#/pelaporan/tugas">Tugas persiapan</a> / Kegiatan</p>` : ""}
  <h1 class="rv">${satu ? esc(satu) : "Tugas persiapan acara"}</h1>
  <p class="lead rv" style="--d:80ms">Koordinator membagi tugas, pelaksana mendapat email berisi tugas dan tenggatnya, lalu koordinator mencentang yang sudah beres. Semua anggota bisa melihat kemajuannya.</p>
  ${tabAtas("tugas")}</div>
  <div class="angka rv" style="--d:140ms;--kol:3">
    <div><b>${belum.length}</b><span>tugas belum beres</span></div>
    <div class="merah"><b>${belum.filter((t) => fmt.sisaHari(t.tenggat) < 0).length}</b><span>lewat tenggat</span></div>
    <div><b>${keg.length}</b><span>kegiatan dipantau</span></div>
  </div><!--/angka-->
</div></section>
<section class="lembar rapat"><div class="wrap">
  <div class="judul-sub"><p class="halus" style="margin:0">Hanya koordinator (kode pengurus) yang bisa mencentang dan menambah tugas.</p>
    <button class="tombol" type="button" id="buat-daftar">Buat daftar tugas baru</button></div>
  ${tampil.filter((k) => D.tugas.some((t) => t.kegiatan === k)).map((k) => blokKegiatan(k, !!satu)).join("") || `<p class="kosong">Belum ada tugas untuk kegiatan ini. Buat daftar tugas dengan tombol di atas.</p>`}
</div></section>`;

    $("#buat-daftar", el).addEventListener("click", () => formTugas(satu || ""));
    el.addEventListener("click", async (e) => {
      const t = e.target.closest("[data-tambah]"); if (t) { formTugas(t.dataset.tambah); return; }
      const c = e.target.closest("[data-cek]"); if (!c) return;
      const x = App.cari("tugas", c.dataset.cek);
      try { await App.kirim("tugas_cek", { id: x.id, selesai: !x.selesai }, "pengurus"); App.kabar(x.selesai ? "Tugas dibuka lagi." : "Tugas ditandai selesai."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  function formTugas(kegiatan) {
    const keg = daftarKegiatan();
    const baris = () => `<div class="ulang-baris tugas-baris">
      <input type="text" aria-label="Tugas" placeholder="Tugas" maxlength="120" data-k="judul">
      <input type="text" aria-label="Pelaksana" placeholder="Pelaksana" maxlength="60" data-k="pelaksana">
      <input type="email" aria-label="Email pelaksana" placeholder="Email pelaksana" maxlength="80" data-k="pelaksana_email">
      <input type="date" aria-label="Tenggat" data-k="tenggat">
      <button class="hapus" type="button" aria-label="Hapus baris">×</button></div>`;
    const dlg = App.dialog(`<h2>Daftar tugas persiapan</h2>
      <p>Setiap pelaksana yang emailnya diisi akan menerima email berisi tugas dan tenggatnya, lalu pengingat dua hari sebelum tenggat.</p>
      <form novalidate>
        <div class="baris2">
          <div class="f"><label class="l" for="t-keg">Kegiatan <span class="req">*</span></label><input id="t-keg" type="text" list="t-keg-list" required maxlength="100" value="${esc(kegiatan)}"><datalist id="t-keg-list">${keg.map((k) => `<option value="${esc(k)}">`).join("")}</datalist><p class="err">Isi nama kegiatan.</p></div>
          <div class="f"><label class="l" for="t-koor">Koordinator <span class="req">*</span></label><input id="t-koor" type="text" required maxlength="60"><p class="err">Isi nama koordinator.</p></div>
        </div>
        <span class="l">Tugas</span>
        <div class="ulang" id="t-baris">${baris()}${baris()}${baris()}</div>
        <button class="tautan" type="button" id="t-tambah">Tambah baris</button>
        <p class="err" id="t-err" style="display:none;color:var(--merah);font-weight:700">Isi minimal satu tugas lengkap dengan pelaksana dan tenggat.</p>
        <div class="aksi-baris"><button class="tombol" type="submit">Simpan dan kirim email</button></div>
      </form>`, "lebar");
    const wadah = $("#t-baris", dlg);
    $("#t-tambah", dlg).addEventListener("click", () => wadah.insertAdjacentHTML("beforeend", baris()));
    wadah.addEventListener("click", (e) => { const h = e.target.closest(".hapus"); if (h && wadah.children.length > 1) h.parentElement.remove(); });
    $("form", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!App.tandai(f, App.wajib(f))) return;
      const daftar = $$(".ulang-baris", wadah).map((r) => { const o = {}; $$("[data-k]", r).forEach((i) => (o[i.dataset.k] = i.value.trim())); return o; })
        .filter((o) => o.judul && o.pelaksana && o.tenggat)
        .map((o) => Object.assign(o, { kegiatan: $("#t-keg", f).value.trim(), koordinator: $("#t-koor", f).value.trim() }));
      $("#t-err", dlg).style.display = daftar.length ? "none" : "block";
      if (!daftar.length) return;
      try {
        const r = await App.kirim("tugas_tambah", { daftar }, "pengurus");
        dlg.close(); App.kabar(daftar.length + " tugas tersimpan" + (r.email ? ", " + r.email + " email terkirim." : ".")); App.buka("pelaporan/tugas/" + daftar[0].kegiatan); App.segarkan();
      } catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  App.rute(/^pelaporan$/, dokumen, "pelaporan");
  App.rute(/^pelaporan\/tugas$/, (el) => tugas(el, []), "pelaporan");
  App.rute(/^pelaporan\/tugas\/(.+)$/, tugas, "pelaporan");
})();
