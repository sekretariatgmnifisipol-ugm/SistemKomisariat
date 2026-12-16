/* PERJALANAN DINAS: rencana + anggaran + KPI → Bendahara → Komisaris → berangkat → laporan capaian KPI. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;

  const TAHAP = [
    { id: "ajukan", nama: "Diajukan" },
    { id: "bendahara", nama: "Bendahara" },
    { id: "komisaris", nama: "Komisaris" },
    { id: "jalan", nama: "Berangkat" },
    { id: "lapor", nama: "Laporan KPI" }
  ];
  function posisi(d) {
    return { "Menunggu Bendahara": 1, "Menunggu Komisaris": 2, "Disetujui": 3, "Selesai": 5 }[d.status] ?? (d.status === "Ditolak" ? (d.catatan_komisaris ? 2 : 1) : 1);
  }
  function tahapan(d) {
    const p = posisi(d), tolak = d.status === "Ditolak";
    return `<ol class="tahapan" style="--n:${TAHAP.length}">${TAHAP.map((t, i) => {
      let c = i < p ? "lewat" : i === p ? "kini" : "";
      if (tolak && i === p) c = "tolak";
      const ket = i === 1 && d.catatan_bendahara ? "diperiksa" : i === 2 && d.catatan_komisaris ? "diputuskan" : i === p && !tolak && p < 5 ? "sekarang" : tolak && i === p ? "ditolak" : "";
      return `<li class="${c}">${esc(t.nama)}${ket ? `<small>${ket}</small>` : ""}</li>`;
    }).join("")}</ol>`;
  }

  function daftar(el) {
    const urut = D.dinas.slice().sort((a, b) => String(b.dibuat).localeCompare(String(a.dibuat)));
    const tahunIni = D.dinas.filter((d) => ["Disetujui", "Selesai"].includes(d.status)).reduce((n, d) => n + (+d.total || 0), 0);
    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div><h1 class="rv">Perjalanan dinas</h1>
  <p class="lead rv" style="--d:80ms">Ajukan rencana perjalanan dengan anggaran dan target KPI yang terukur. Pengajuan masuk ke email Bendahara untuk diperiksa, lalu Komisaris memberi persetujuan akhir.</p>
  <div class="kepala-aksi rv" style="--d:140ms"><a class="tombol" href="#/dinas/baru">Ajukan perjalanan dinas</a></div></div>
  <div class="angka rv" style="--d:160ms;--kol:2">
    <div><b>${D.dinas.filter((d) => /Menunggu/.test(d.status)).length}</b><span>menunggu persetujuan</span></div>
    <div class="merah"><b style="font-size:clamp(1.6rem,3vw,2.4rem)">${esc(fmt.rupiah(tahunIni))}</b><span>anggaran disetujui periode ini</span></div>
  </div><!--/angka-->
</div></section>
<section class="lembar rapat"><div class="wrap">
  <div class="judul-sub rv"><div><h2>Semua pengajuan</h2><p>Siapa pergi ke mana, berapa biayanya, dan sampai di tahap mana.</p></div></div>
  <div class="pengajuan">${urut.map((d, i) => `<a class="pengajuan-item rv" style="--d:${i * 60}ms" href="#/dinas/${esc(d.id)}">
    <span class="atas"><span><b>${esc(d.tujuan)}: ${esc(d.instansi)}</b><span class="sub">${esc(d.pengaju)} · ${esc(d.biro)} · ${esc(fmt.rentang(d.berangkat, d.pulang))}</span></span>
    <span class="uang">${esc(fmt.rupiah(d.total))}<br>${App.lencana(d.status)}</span></span>${tahapan(d)}</a>`).join("") || `<p class="kosong">Belum ada pengajuan.</p>`}</div>
</div></section>`;
  }

  function detail(el, [id]) {
    const d = App.cari("dinas", id);
    if (!d) { el.innerHTML = `<section class="kepala"><div class="wrap"><h1>Pengajuan tidak ditemukan</h1><p class="lead"><a href="#/dinas">Kembali</a></p></div></section>`; return; }
    const lama = d.berangkat ? Math.round((App.tgl(d.pulang || d.berangkat) - App.tgl(d.berangkat)) / 864e5) + 1 : 0;
    const aksi = { "Menunggu Bendahara": ["Periksa sebagai Bendahara", "bendahara"], "Menunggu Komisaris": ["Keputusan Komisaris", "komisaris"], "Disetujui": ["Laporkan capaian KPI", "lapor"] }[d.status];
    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak rv"><a href="#/dinas">Perjalanan dinas</a> / ${esc(d.id)}</p>
  <div class="kepala-grid">
    <div><h1 class="rv">${esc(d.tujuan)}</h1><p class="lead rv" style="--d:80ms">${esc(d.instansi)}. Diajukan ${esc(d.pengaju)} dari ${esc(d.biro)}, ${esc(fmt.rentang(d.berangkat, d.pulang))} (${lama} hari).</p></div>
    <div class="rv" style="--d:120ms">${tahapan(d)}${aksi ? `<div class="aksi-baris"><button class="tombol" type="button" id="aksi">${aksi[0]}</button></div>` : ""}</div>
  </div>
</div></section>
<section class="lembar rapat"><div class="wrap dua">
  <div>
    <div class="panel rv" style="margin-bottom:1.25rem"><h3>Target yang ingin dicapai</h3><p style="margin:0">${esc(d.target)}</p></div>
    <div class="panel rv" style="margin-bottom:1.25rem"><h3>KPI</h3>
      <div class="tabel-wrap"><table class="tabel"><thead><tr><th>Indikator</th><th class="angka-k">Target</th><th class="angka-k">Realisasi</th></tr></thead><tbody>
      ${(d.kpi || []).map((k) => { const r = k.realisasi === "" || k.realisasi == null ? null : +k.realisasi; return `<tr><td class="utama">${esc(k.indikator)}</td><td class="angka-k">${esc(k.target)} ${esc(k.satuan)}</td>
        <td class="angka-k">${r == null ? `<span class="halus">belum dilaporkan</span>` : `<span class="capaian ${r >= +k.target ? "ok" : "kurang"}">${esc(k.realisasi)} ${esc(k.satuan)}</span>`}</td></tr>`; }).join("")}
      </tbody></table></div>
      ${d.laporan ? `<h3 style="margin-top:1.4rem">Laporan setelah perjalanan</h3><p style="margin:0">${esc(d.laporan)}</p>` : ""}
    </div>
  </div>
  <aside class="lengket">
    <div class="bayar rv"><h3>Anggaran</h3><p class="total">${esc(fmt.rupiah(d.total))}</p>
      <dl>${(d.anggaran || []).map((a) => `<dt>${esc(a.item)}</dt><dd>${esc(fmt.rupiah(a.jumlah))}</dd>`).join("")}</dl></div>
    <div class="panel rv" style="margin-top:1.25rem">
      <h3>Catatan persetujuan</h3>
      <p><b>Bendahara (${esc(K.PERAN.bendahara.nama)})</b><br>${esc(d.catatan_bendahara || "Belum diperiksa.")}</p>
      <p style="margin:0"><b>Komisaris (${esc(K.PERAN.komisaris.nama)})</b><br>${esc(d.catatan_komisaris || "Belum diputuskan.")}</p>
    </div>
  </aside>
</div></section>`;
    const b = $("#aksi", el);
    if (b) b.addEventListener("click", () => (aksi[1] === "lapor" ? lapor(d) : putus(d, aksi[1])));
  }

  function putus(d, tahap) {
    const bend = tahap === "bendahara";
    const dlg = App.dialog(`<h2>${bend ? "Pemeriksaan Bendahara" : "Keputusan Komisaris"}</h2>
      <p>${esc(d.pengaju)} ke ${esc(d.tujuan)}, ${esc(fmt.rentang(d.berangkat, d.pulang))}. Total ${esc(fmt.rupiah(d.total))}.</p>
      <p class="halus">${bend ? "Jika disetujui, pengajuan diteruskan ke email Komisaris." : "Keputusan ini dikirim ke email pengaju dan Bendahara."}</p>
      <form novalidate><div class="f"><label class="l" for="pt-cat">Catatan</label><textarea id="pt-cat" maxlength="500" placeholder="${bend ? "Contoh: anggaran sesuai pos biro" : "Contoh: jalan, laporkan KPI paling lambat seminggu setelah pulang"}"></textarea></div>
      <div class="aksi-baris"><button class="tombol hijau" type="submit" value="1">${bend ? "Setujui dan teruskan" : "Setujui perjalanan"}</button><button class="tombol" type="submit" value="0">Tolak</button></div></form>`);
    $("form", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const setuju = e.submitter.value === "1";
      const catatan = $("#pt-cat", dlg).value.trim();
      if (!setuju && !catatan) { App.kabar("Tulis alasan penolakan di catatan.", true); $("#pt-cat", dlg).focus(); return; }
      try { await App.kirim("dinas_putus", { id: d.id, tahap, setuju, catatan }, tahap); dlg.close(); App.kabar(setuju ? "Disetujui." : "Ditolak."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  function lapor(d) {
    const dlg = App.dialog(`<h2>Laporan capaian KPI</h2><p>Isi angka realisasi untuk setiap indikator, lalu ceritakan hasil perjalanan.</p>
      <form novalidate><div class="tabel-wrap"><table class="tabel kpi-tabel"><thead><tr><th>Indikator</th><th class="angka-k">Target</th><th>Realisasi</th></tr></thead><tbody>
      ${(d.kpi || []).map((k, i) => `<tr><td>${esc(k.indikator)}</td><td class="angka-k">${esc(k.target)} ${esc(k.satuan)}</td><td><input type="number" min="0" step="any" data-i="${i}" aria-label="Realisasi ${esc(k.indikator)}" value="${esc(k.realisasi)}" required></td></tr>`).join("")}
      </tbody></table></div>
      <div class="f" style="margin-top:1rem"><label class="l" for="lp-cat">Laporan singkat <span class="req">*</span></label><textarea id="lp-cat" required maxlength="1500" placeholder="Siapa yang ditemui, apa yang disepakati, tindak lanjutnya"></textarea><p class="err">Tulis laporan singkat.</p></div>
      <p class="halus">Jika bertemu alumni, catat juga di menu Relasi supaya pohon progresnya bertambah.</p>
      <div class="aksi-baris"><button class="tombol" type="submit">Kirim laporan</button></div></form>`, "lebar");
    $("form", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!App.tandai(f, App.wajib(f))) return;
      const kpi = (d.kpi || []).map((k, i) => Object.assign({}, k, { realisasi: $(`[data-i="${i}"]`, f).value }));
      try { await App.kirim("dinas_lapor", { id: d.id, kpi, laporan: $("#lp-cat", f).value.trim() }, "pengurus"); dlg.close(); App.kabar("Laporan KPI tersimpan."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  function baru(el) {
    const bA = () => `<div class="ulang-baris anggaran-baris"><input type="text" data-k="item" maxlength="100" placeholder="Contoh: kereta pulang pergi 2 orang" aria-label="Pos anggaran"><input type="number" data-k="jumlah" min="0" step="1000" placeholder="Rupiah" aria-label="Jumlah rupiah"><button class="hapus" type="button" aria-label="Hapus baris">×</button></div>`;
    const bK = () => `<div class="ulang-baris kpi-baris"><input type="text" data-k="indikator" maxlength="120" placeholder="Contoh: audiensi instansi" aria-label="Indikator KPI"><input type="number" data-k="target" min="0" step="any" placeholder="Target" aria-label="Target angka"><input type="text" data-k="satuan" maxlength="20" placeholder="Satuan" aria-label="Satuan"><button class="hapus" type="button" aria-label="Hapus baris">×</button></div>`;
    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak"><a href="#/dinas">Perjalanan dinas</a> / Pengajuan baru</p>
  <h1>Ajukan perjalanan dinas</h1>
  <p class="lead">Setiap rupiah perlu target yang jelas. Tulis KPI yang bisa dihitung, supaya setelah pulang kamu tinggal melaporkan angkanya.</p>
</div></section>
<section class="lembar rapat"><form class="wrap dua" id="f-dinas" novalidate>
  <div class="panel">
    <h2 style="font-size:1.6rem;margin-bottom:1rem">Rencana perjalanan</h2>
    <div class="baris2">
      <div class="f"><label class="l" for="dn-nama">Nama pengaju <span class="req">*</span></label><input id="dn-nama" type="text" required maxlength="60"><p class="err">Isi namamu.</p></div>
      <div class="f"><label class="l" for="dn-biro">Biro</label><select id="dn-biro">${K.BIRO.map((b) => `<option>${esc(b)}</option>`).join("")}</select></div>
    </div>
    <div class="f"><label class="l" for="dn-email">Email pengaju <span class="req">*</span></label><input id="dn-email" type="email" required maxlength="80"><p class="err">Isi email untuk menerima keputusan.</p></div>
    <div class="baris2">
      <div class="f"><label class="l" for="dn-tujuan">Kota tujuan <span class="req">*</span></label><input id="dn-tujuan" type="text" required maxlength="60"><p class="err">Isi kota tujuan.</p></div>
      <div class="f"><label class="l" for="dn-inst">Instansi atau pihak yang ditemui <span class="req">*</span></label><input id="dn-inst" type="text" required maxlength="160"><p class="err">Isi siapa yang akan ditemui.</p></div>
    </div>
    <div class="baris2">
      <div class="f"><label class="l" for="dn-pergi">Berangkat <span class="req">*</span></label><input id="dn-pergi" type="date" required><p class="err">Pilih tanggal.</p></div>
      <div class="f"><label class="l" for="dn-pulang">Pulang <span class="req">*</span></label><input id="dn-pulang" type="date" required><p class="err">Pilih tanggal pulang.</p></div>
    </div>
    <div class="f"><label class="l" for="dn-target">Target yang ingin dicapai <span class="req">*</span></label><textarea id="dn-target" required maxlength="800" placeholder="Apa hasil yang dibawa pulang untuk komisariat?"></textarea><p class="err">Tulis target perjalanan.</p></div>
    <div class="f"><span class="l">KPI: indikator, target angka, satuan</span><div class="ulang" id="dn-kpi">${bK()}${bK()}</div><button class="tautan" type="button" data-tambah="kpi">Tambah KPI</button><p class="err" id="dn-kpi-err">Isi minimal satu KPI dengan target angka.</p></div>
  </div>
  <aside class="lengket">
    <div class="panel">
      <h3>Rincian anggaran</h3>
      <div class="ulang" id="dn-ang">${bA()}${bA()}</div><button class="tautan" type="button" data-tambah="ang">Tambah pos</button>
      <div class="bayar" style="margin-top:1rem"><h3>Total diajukan</h3><p class="total" id="dn-total">Rp0</p>
        <p style="margin:0;font-size:.92rem">Dikirim ke Bendahara (${esc(K.PERAN.bendahara.nama)}), lalu Komisaris (${esc(K.PERAN.komisaris.nama)}).</p>
        <button class="tombol" type="submit" style="width:100%;margin-top:1.1rem">Kirim pengajuan</button></div>
    </div>
  </aside>
</form></section>`;
    const f = $("#f-dinas", el);
    const total = () => $$("#dn-ang [data-k=jumlah]", f).reduce((n, i) => n + (+i.value || 0), 0);
    f.addEventListener("input", () => ($("#dn-total", f).textContent = fmt.rupiah(total())));
    f.addEventListener("click", (e) => {
      const t = e.target.closest("[data-tambah]");
      if (t) { $(t.dataset.tambah === "kpi" ? "#dn-kpi" : "#dn-ang", f).insertAdjacentHTML("beforeend", t.dataset.tambah === "kpi" ? bK() : bA()); return; }
      const h = e.target.closest(".hapus");
      if (h && h.parentElement.parentElement.children.length > 1) { h.parentElement.remove(); $("#dn-total", f).textContent = fmt.rupiah(total()); }
    });
    const baris = (sel) => $$(sel + " .ulang-baris", f).map((r) => { const o = {}; $$("[data-k]", r).forEach((i) => (o[i.dataset.k] = i.value.trim())); return o; });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const salah = App.wajib(f);
      const pulang = $("#dn-pulang", f);
      if (pulang.value && pulang.value < $("#dn-pergi", f).value) salah.push(pulang);
      const kpi = baris("#dn-kpi").filter((k) => k.indikator && k.target !== "").map((k) => Object.assign(k, { target: +k.target, realisasi: "" }));
      $("#dn-kpi-err", f).parentElement.classList.toggle("salah", !kpi.length);
      if (!App.tandai(f, salah) || !kpi.length) return;
      const anggaran = baris("#dn-ang").filter((a) => a.item && +a.jumlah > 0).map((a) => ({ item: a.item, jumlah: +a.jumlah }));
      const v = (x) => $("#dn-" + x, f).value.trim();
      const isi = { pengaju: v("nama"), biro: v("biro"), email: v("email"), tujuan: v("tujuan"), instansi: v("inst"), berangkat: v("pergi"), pulang: v("pulang"),
        target: v("target"), kpi, anggaran, total: anggaran.reduce((n, a) => n + a.jumlah, 0) };
      const btn = $("[type=submit]", f); btn.disabled = true;
      try { const r = await App.kirim("dinas_ajukan", { baris: isi, nama_pengirim: isi.pengaju }); App.kabar("Pengajuan terkirim ke Bendahara."); App.buka("dinas/" + r.id); }
      catch (err) { App.kabar(err.message, true); }
      finally { btn.disabled = false; }
    });
  }

  App.rute(/^dinas$/, daftar, "dinas");
  App.rute(/^dinas\/baru$/, baru, "dinas");
  App.rute(/^dinas\/([\w-]+)$/, detail, "dinas");
})();
