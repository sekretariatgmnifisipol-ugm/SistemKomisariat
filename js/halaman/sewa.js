/* SEWA SEKRETARIAT DAN PERALATAN: pilih barang, bayar lewat QRIS, unggah bukti, tunggu ACC Rumah Tangga. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;
  const INV = K.INVENTARIS;
  const AKTIF = ["Menunggu ACC", "Disetujui"];

  function urai(s) { const o = {}; String(s || "").split(",").forEach((p) => { const [k, n] = p.split(":"); if (k && +n) o[k.trim()] = +n; }); return o; }
  function rangkai(o) { return Object.keys(o).filter((k) => o[k] > 0).map((k) => k + ":" + o[k]).join(","); }
  function namaBarang(s) { const o = urai(s); return Object.keys(o).map((k) => { const i = INV.find((x) => x.id === k); return (o[k] > 1 ? o[k] + "× " : "") + (i ? i.nama : k); }).join(", "); }
  function lamaHari(a, b) { const x = App.tgl(a), y = App.tgl(b || a); if (!x || !y) return 0; return Math.max(1, Math.round((y - x) / 864e5) + 1); }
  function tumpang(a1, b1, a2, b2) { return !(String(b1 || a1) < String(a2) || String(b2 || a2) < String(a1)); }
  /* Jam pakai berlaku di setiap hari dalam rentang tanggal. Dua peminjaman bentrok bila tanggal dan jamnya bersinggungan. */
  const jm = (s) => s.jam_mulai || "00:00", js = (s) => s.jam_selesai || "23:59";
  function bentrok(a, b) { return tumpang(a.mulai, a.selesai, b.mulai, b.selesai) && jm(a) < js(b) && jm(b) < js(a); }
  function terpakai(id, w) {
    return D.sewa.filter((s) => AKTIF.includes(s.status) && bentrok(w, s)).reduce((n, s) => n + (urai(s.barang)[id] || 0), 0);
  }
  const jam = (s) => s.jam_mulai ? s.jam_mulai.replace(":", ".") + "–" + (s.jam_selesai || "").replace(":", ".") : "seharian";
  function waktuSewa(s) { return fmt.rentang(s.mulai, s.selesai) + " · " + jam(s); }
  const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  let bulanLihat = null, hariPilih = null, hanyaSekre = true;

  function gambar(el) {
    const besok = App.isoTgl(new Date(Date.now() + 864e5));
    const hariIni = App.isoTgl();
    const nanti = D.sewa.filter((s) => AKTIF.includes(s.status) && String(s.selesai || s.mulai) >= hariIni);
    const sekreKini = nanti.filter((s) => urai(s.barang).sekre && tumpang(hariIni, hariIni, s.mulai, s.selesai));
    if (!bulanLihat) { const d = new Date(); bulanLihat = new Date(d.getFullYear(), d.getMonth(), 1); }
    if (!hariPilih) hariPilih = hariIni;
    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div><h1 class="rv">Sewa sekretariat dan peralatan</h1>
  <p class="lead rv" style="--d:80ms">Pinjam ruang sekretariat, proyektor, sound, dan perlengkapan acara. Bayar lewat QRIS, unggah buktinya, lalu Rumah Tangga (BPH) memberi ACC.</p></div>
  <div class="angka rv" style="--d:140ms;--kol:3">
    <div><b>${D.sewa.filter((s) => s.status === "Menunggu ACC").length}</b><span>menunggu ACC</span></div>
    <div><b>${nanti.length}</b><span>jadwal terpakai ke depan</span></div>
    <div class="merah"><b>${sekreKini.length ? "Dipakai" : "Kosong"}</b><span>sekre hari ini${sekreKini.length ? ", " + esc(sekreKini.map(jam).join(" dan ")) : ""}</span></div>
  </div><!--/angka-->
</div></section>

<section class="lembar rapat" id="kalender">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Kalender sekretariat</h2><p>Lihat kapan sekre dan peralatan dipakai sebelum mengajukan. Pilih tanggal untuk melihat jamnya.</p></div>
      <div class="chips" role="group" aria-label="Tampilkan">
        <label class="chip"><input type="radio" name="lingkup" value="sekre"${hanyaSekre ? " checked" : ""}><span>Ruang sekretariat</span></label>
        <label class="chip"><input type="radio" name="lingkup" value="semua"${hanyaSekre ? "" : " checked"}><span>Semua barang</span></label></div></div>
    <div class="kalender-wrap rv">
      <div class="kalender" id="kal"></div>
      <aside class="kal-hari" id="kal-hari" aria-live="polite"></aside>
    </div>
  </div>
</section>

<section class="lembar rapat" id="ajukan-sewa">
  <form class="wrap dua" id="f-sewa" novalidate>
    <div class="panel rv">
      <h2 style="font-size:clamp(1.6rem,3vw,2.2rem);margin-bottom:1rem">Ajukan peminjaman</h2>
      <div class="baris2">
        <div class="f"><label class="l" for="s-nama">Nama peminjam atau organisasi <span class="req">*</span></label><input id="s-nama" type="text" required maxlength="80"><p class="err">Isi nama peminjam.</p></div>
        <div class="f"><label class="l" for="s-kontak">WhatsApp atau email <span class="req">*</span></label><input id="s-kontak" type="text" required maxlength="80"><p class="err">Isi kontak supaya bisa dikabari.</p></div>
      </div>
      <div class="f"><span class="l">Peminjam</span><div class="chips">
        <label class="chip"><input type="radio" name="jenis" value="Kader"><span>Biro atau kader GMNI (tarif kader)</span></label>
        <label class="chip"><input type="radio" name="jenis" value="Umum" checked><span>Organisasi atau pihak luar</span></label></div></div>
      <div class="baris2">
        <div class="f"><label class="l" for="s-mulai">Tanggal mulai <span class="req">*</span></label><input id="s-mulai" type="date" required min="${hariIni}" value="${besok}"><p class="err">Pilih tanggal mulai.</p></div>
        <div class="f"><label class="l" for="s-selesai">Tanggal selesai <span class="req">*</span></label><input id="s-selesai" type="date" required min="${hariIni}" value="${besok}"><p class="err">Tanggal selesai tidak boleh sebelum tanggal mulai.</p></div>
      </div>
      <div class="baris2">
        <div class="f"><label class="l" for="s-jam-mulai">Jam mulai <span class="req">*</span></label><input id="s-jam-mulai" type="time" required step="900" value="09:00"><p class="err">Pilih jam mulai.</p></div>
        <div class="f"><label class="l" for="s-jam-selesai">Jam selesai <span class="req">*</span></label><input id="s-jam-selesai" type="time" required step="900" value="17:00"><p class="err">Jam selesai harus setelah jam mulai.</p></div>
      </div>
      <p class="halus" style="margin:-.4rem 0 1.1rem;font-size:.95rem">Untuk peminjaman beberapa hari, jam ini berlaku di setiap harinya.</p>
      <div class="f"><label class="l" for="s-perlu">Keperluan <span class="req">*</span></label><input id="s-perlu" type="text" required maxlength="160" placeholder="Contoh: diskusi akhir tahun HMJ"><p class="err">Tulis keperluannya.</p></div>
      <div class="f"><span class="l">Barang yang dipinjam</span><div class="barang" id="s-barang"></div><p class="err" id="s-err-barang">Pilih minimal satu barang.</p></div>
      <div class="f" id="s-bukti-f"><label class="unggah"><input id="s-bukti" type="file" accept="image/*,.pdf"><b>Unggah bukti bayar QRIS</b><span>Tangkapan layar atau foto struk. Wajib jika ada biaya.</span><span class="nama-berkas" id="s-bukti-nama"></span></label><p class="err">Unggah bukti pembayaran dulu.</p></div>
      <div class="f"><label class="cek"><input type="checkbox" id="s-setuju" required><span>Saya sudah membaca <a href="#/arsip/baca/AR-03">tata tertib sekretariat dan peminjaman</a> dan bertanggung jawab atas barang yang dipinjam.</span></label><p class="err">Centang persetujuan ini.</p></div>
    </div>

    <aside class="lengket rv" style="--d:100ms">
      <div class="bayar">
        <h3>Biaya sewa</h3>
        <p class="total" id="s-total">Rp0</p>
        <p id="s-lama" style="margin:0"></p>
        <dl id="s-rincian"></dl>
        <div class="qris" id="s-qris"><img src="${esc(K.QRIS_GAMBAR)}" alt="QRIS ${esc(K.QRIS_NAMA)}" width="140" height="140">
          <div><b>Bayar ke QRIS ${esc(K.QRIS_NAMA)}</b><p>Pindai dengan aplikasi bank atau dompet digital, bayar sesuai total, lalu unggah tangkapan layarnya di form.</p></div></div>
        <p id="s-gratis" class="catatan" style="color:var(--ink);margin-top:1rem" hidden>Tidak ada biaya untuk peminjaman ini. Tidak perlu bukti bayar.</p>
        <button class="tombol" type="submit" style="width:100%;margin-top:1.2rem">Kirim pengajuan</button>
        <p style="font-size:.9rem;margin:.8rem 0 0">Pengajuan dikirim ke email Rumah Tangga. Uang dikembalikan penuh jika pengajuan ditolak.</p>
      </div>
    </aside>
  </form>
</section>

<section class="lembar putih">
  <div class="wrap">
    <div>
      <div class="judul-sub rv"><div><h2>Semua pengajuan</h2><p>Rumah Tangga memberi keputusan di sini.</p></div></div>
      <div class="tabel-wrap rv"><table class="tabel"><thead><tr><th>Peminjam</th><th class="angka-k">Biaya</th><th>Status</th><th></th></tr></thead><tbody>
      ${D.sewa.slice().sort((a, b) => String(b.dibuat).localeCompare(String(a.dibuat))).map((s) => `<tr>
        <td class="utama">${esc(s.peminjam)}<br><span class="halus">${esc(namaBarang(s.barang))} · ${esc(waktuSewa(s))}</span>${s.catatan_rt ? `<br><span class="halus">RT: ${esc(s.catatan_rt)}</span>` : ""}</td>
        <td class="angka-k">${s.biaya ? esc(fmt.rupiah(s.biaya)) : "Gratis"}${s.bukti ? `<br>${/^https?:/.test(s.bukti) ? `<a href="${esc(s.bukti)}" target="_blank" rel="noopener">bukti</a>` : `<span class="halus">bukti ada</span>`}` : ""}</td>
        <td>${App.lencana(s.status)}</td>
        <td>${s.status === "Menunggu ACC" || s.status === "Disetujui" ? `<button class="tautan" type="button" data-putus="${esc(s.id)}">${s.status === "Menunggu ACC" ? "Beri ACC" : "Tandai selesai"}</button>` : ""}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
  </div>
</section>`;

    gambarKalender(el);
    $$("[name=lingkup]", el).forEach((r) => r.addEventListener("change", () => { hanyaSekre = r.value === "sekre"; gambarKalender(el); }));

    const f = $("#f-sewa", el);
    const jml = {};
    const barangEl = $("#s-barang", f);
    const hitung = () => {
      const mulai = $("#s-mulai", f).value, selesai = $("#s-selesai", f).value || mulai;
      const w = { mulai, selesai, jam_mulai: $("#s-jam-mulai", f).value || "00:00", jam_selesai: $("#s-jam-selesai", f).value || "23:59" };
      const kader = ($("[name=jenis]:checked", f) || {}).value === "Kader";
      const hari = lamaHari(mulai, selesai);
      let total = 0; const rinci = [];
      barangEl.innerHTML = INV.map((i) => {
        const sisa = Math.max(0, i.stok - (mulai ? terpakai(i.id, w) : 0));
        jml[i.id] = Math.min(jml[i.id] || 0, sisa);
        const tarif = kader ? i.kader : i.tarif;
        if (jml[i.id]) { const sub = tarif * jml[i.id] * hari; total += sub; rinci.push([jml[i.id] + "× " + i.nama, sub]); }
        return `<div class="barang-item${jml[i.id] ? " dipilih" : ""}"><span><b>${esc(i.nama)}</b>
          <span class="sub">${tarif ? esc(fmt.rupiah(tarif)) + " per " + esc(i.satuan) : "Gratis"}${kader && i.tarif !== tarif ? " (tarif kader)" : ""} · ${sisa ? "tersedia " + sisa : `<span class="tidak-tersedia">sudah terpakai di jam ini</span>`}</span></span>
          <span class="stepper"><button type="button" data-kurang="${i.id}" aria-label="Kurangi ${esc(i.nama)}"${jml[i.id] ? "" : " disabled"}>−</button><output aria-live="polite">${jml[i.id] || 0}</output><button type="button" data-tambah="${i.id}" aria-label="Tambah ${esc(i.nama)}"${jml[i.id] < sisa ? "" : " disabled"}>+</button></span></div>`;
      }).join("");
      $("#s-total", f).textContent = fmt.rupiah(total);
      $("#s-lama", f).textContent = hari ? hari + " hari · " + waktuSewa(w) : "Pilih tanggal";
      $("#s-rincian", f).innerHTML = rinci.map(([n, v]) => `<dt>${esc(n)}</dt><dd>${esc(fmt.rupiah(v))}</dd>`).join("");
      $("#s-qris", f).hidden = total === 0; $("#s-gratis", f).hidden = total !== 0 || !rinci.length;
      $("#s-bukti-f", f).hidden = total === 0;
      f.dataset.total = total;
    };
    barangEl.addEventListener("click", (e) => {
      const t = e.target.closest("[data-tambah],[data-kurang]"); if (!t) return;
      const id = t.dataset.tambah || t.dataset.kurang;
      jml[id] = Math.max(0, (jml[id] || 0) + (t.dataset.tambah ? 1 : -1));
      hitung();
      const fokus = $(`[data-${t.dataset.tambah ? "tambah" : "kurang"}="${id}"]`, barangEl);
      if (fokus && !fokus.disabled) fokus.focus(); else { const lain = $(`[data-tambah="${id}"],[data-kurang="${id}"]:not([disabled])`, barangEl); if (lain) lain.focus(); }
    });
    ["#s-mulai", "#s-selesai"].forEach((s) => $(s, f).addEventListener("change", () => { if ($("#s-selesai", f).value < $("#s-mulai", f).value) $("#s-selesai", f).value = $("#s-mulai", f).value; hitung(); }));
    $$("[name=jenis]", f).forEach((r) => r.addEventListener("change", hitung));
    ["#s-jam-mulai", "#s-jam-selesai"].forEach((s) => $(s, f).addEventListener("change", hitung));
    $("#s-bukti", f).addEventListener("change", (e) => ($("#s-bukti-nama", f).textContent = e.target.files[0] ? e.target.files[0].name : ""));
    hitung();

    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const salah = App.wajib(f);
      const total = +f.dataset.total;
      const bukti = $("#s-bukti", f);
      const ada = Object.values(jml).some((n) => n > 0);
      $("#s-err-barang", f).parentElement.classList.toggle("salah", !ada);
      if (total > 0 && !bukti.files[0]) salah.push(bukti);
      const jMulai = $("#s-jam-mulai", f), jSelesai = $("#s-jam-selesai", f);
      if (jMulai.value && jSelesai.value && jSelesai.value <= jMulai.value) salah.push(jSelesai);
      if (!ada && !salah.length) { $("#s-barang", f).scrollIntoView({ block: "center" }); return; }
      if (!App.tandai(f, salah)) return;
      const btn = $("[type=submit]", f); btn.disabled = true; btn.textContent = "Mengirim...";
      try {
        const berkas = total > 0 ? await App.bacaBerkas(bukti.files[0]) : null;
        const baris = { peminjam: $("#s-nama", f).value.trim(), kontak: $("#s-kontak", f).value.trim(), status_peminjam: $("[name=jenis]:checked", f).value,
          mulai: $("#s-mulai", f).value, selesai: $("#s-selesai", f).value, jam_mulai: jMulai.value, jam_selesai: jSelesai.value, keperluan: $("#s-perlu", f).value.trim(), barang: rangkai(jml), biaya: total };
        await App.kirim("sewa_ajukan", { baris, berkas, oleh: baris.peminjam });
        App.kabar("Pengajuan terkirim. Rumah Tangga akan memberi kabar lewat kontakmu."); App.segarkan();
      } catch (err) { App.kabar(err.message, true); }
      finally { btn.disabled = false; btn.textContent = "Kirim pengajuan"; }
    });

    el.addEventListener("click", (e) => { const b = e.target.closest("[data-putus]"); if (b) putuskan(App.cari("sewa", b.dataset.putus)); });
  }

  /* Kalender bulanan: tiap tanggal menampilkan jam pakai; tanggal yang dipilih dirinci di samping. */
  function dipakaiPada(iso) {
    return D.sewa.filter((s) => AKTIF.includes(s.status) && tumpang(iso, iso, s.mulai, s.selesai) && (!hanyaSekre || urai(s.barang).sekre))
      .sort((a, b) => jm(a).localeCompare(jm(b)));
  }
  function gambarKalender(el) {
    const kal = $("#kal", el), rinci = $("#kal-hari", el);
    const th = bulanLihat.getFullYear(), bl = bulanLihat.getMonth();
    const awal = (new Date(th, bl, 1).getDay() + 6) % 7, jumlah = new Date(th, bl + 1, 0).getDate();
    const hariIni = App.isoTgl();
    let sel = "";
    for (let i = 0; i < awal; i++) sel += `<span class="kal-sel kosong" aria-hidden="true"></span>`;
    for (let d = 1; d <= jumlah; d++) {
      const iso = App.isoTgl(new Date(th, bl, d));
      const isi = dipakaiPada(iso);
      const lewat = iso < hariIni;
      sel += `<button type="button" class="kal-sel${lewat ? " lewat" : ""}${iso === hariIni ? " kini" : ""}${iso === hariPilih ? " pilih" : ""}${isi.length ? " ada" : ""}" data-hari="${iso}"
        aria-pressed="${iso === hariPilih}" aria-label="${d} ${BULAN[bl]}${isi.length ? ", " + isi.length + " peminjaman" : ", kosong"}">
        <b>${d}</b>${isi.slice(0, 2).map((s) => `<span class="kal-isi ${s.status === "Disetujui" ? "ok" : "tunggu"}">${esc(jam(s))}</span>`).join("")}${isi.length > 2 ? `<span class="kal-lagi">+${isi.length - 2}</span>` : ""}
        ${isi.length ? `<i class="kal-titik" aria-hidden="true">${isi.length}</i>` : ""}</button>`;
    }
    kal.innerHTML = `<div class="kal-kepala"><button type="button" class="tombol hantu kecil" data-geser="-1" aria-label="Bulan sebelumnya">‹</button>
      <h3>${BULAN[bl]} ${th}</h3><button type="button" class="tombol hantu kecil" data-geser="1" aria-label="Bulan berikutnya">›</button></div>
      <div class="kal-grid">${HARI.map((h) => `<span class="kal-hr">${h}</span>`).join("")}${sel}</div>
      <p class="kal-ket"><span class="kal-isi ok">Disetujui</span> <span class="kal-isi tunggu">Menunggu ACC</span></p>`;
    const isi = dipakaiPada(hariPilih);
    rinci.innerHTML = `<h3>${esc(fmt.tanggal(hariPilih))}</h3>
      ${isi.length ? `<ul class="kal-daftar">${isi.map((s) => `<li><b>${esc(jam(s))}</b><span>${esc(s.peminjam)}<span class="sub">${esc(s.keperluan)} · ${esc(namaBarang(s.barang))}</span></span>${App.lencana(s.status)}</li>`).join("")}</ul>`
        : `<p>${hanyaSekre ? "Sekre belum dipakai" : "Belum ada peminjaman"} di tanggal ini.</p>`}
      ${hariPilih >= hariIni ? `<button type="button" class="tombol kecil" data-pinjam="${hariPilih}">Pinjam di tanggal ini</button>` : ""}`;
    kal.onclick = (e) => {
      const g = e.target.closest("[data-geser]");
      if (g) { bulanLihat = new Date(th, bl + +g.dataset.geser, 1); gambarKalender(el); $("[data-geser='" + g.dataset.geser + "']", kal).focus(); return; }
      const h = e.target.closest("[data-hari]");
      if (h) { hariPilih = h.dataset.hari; gambarKalender(el); const b = $(`[data-hari="${hariPilih}"]`, kal); if (b) b.focus(); }
    };
    rinci.onclick = (e) => {
      const p = e.target.closest("[data-pinjam]"); if (!p) return;
      const f = $("#f-sewa", el);
      $("#s-mulai", f).value = $("#s-selesai", f).value = p.dataset.pinjam;
      $("#s-mulai", f).dispatchEvent(new Event("change"));
      if (hanyaSekre) { const plus = $('[data-tambah="sekre"]', f); if (plus && !plus.disabled && plus.closest(".barang-item") && !plus.closest(".barang-item").classList.contains("dipilih")) plus.click(); }
      $("#ajukan-sewa", el).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      setTimeout(() => $("#s-nama", f).focus({ preventScroll: true }), 400);
    };
  }

  function putuskan(s) {
    const menunggu = s.status === "Menunggu ACC";
    const dlg = App.dialog(`<h2>${menunggu ? "ACC peminjaman" : "Tutup peminjaman"}</h2>
      <p><b>${esc(s.peminjam)}</b>: ${esc(namaBarang(s.barang))}<br>${esc(waktuSewa(s))} · ${esc(s.keperluan)}<br>Biaya ${s.biaya ? esc(fmt.rupiah(s.biaya)) : "gratis"}${s.bukti ? ", bukti bayar terlampir" : ""}</p>
      ${menunggu && s.biaya && !s.bukti ? `<p class="catatan">Belum ada bukti bayar. Periksa mutasi QRIS sebelum memberi ACC.</p>` : ""}
      <form novalidate>
        <div class="f"><label class="l" for="rt-cat">Catatan untuk peminjam</label><textarea id="rt-cat" maxlength="400" placeholder="${menunggu ? "Contoh: kunci diambil di sekre jam 08.00" : "Contoh: barang kembali lengkap"}"></textarea></div>
        <div class="aksi-baris">${menunggu ? `<button class="tombol hijau" type="submit" value="Disetujui">Setujui</button><button class="tombol" type="submit" value="Ditolak">Tolak</button>`
          : `<button class="tombol ungu" type="submit" value="Selesai">Barang sudah kembali</button>`}</div>
      </form>`);
    $("form", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = e.submitter.value;
      try { await App.kirim("sewa_putus", { id: s.id, status, catatan: $("#rt-cat", dlg).value.trim() }, "rumahtangga"); dlg.close(); App.kabar("Peminjaman " + status.toLowerCase() + "."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  App.rute(/^sewa$/, gambar, "sewa");
  App.waktuSewa = waktuSewa;
})();
