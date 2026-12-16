/* ARSIP: AD/ART, peraturan organisasi, SK, arsip kegiatan, keuangan. Dokumen teks dibaca langsung di situs. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;

  function rak(el, [kat]) {
    kat = kat || K.ARSIP[0];
    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div><h1 class="rv">Arsip dan aturan</h1>
  <p class="lead rv" style="--d:80ms">AD/ART, peraturan organisasi, surat keputusan, dan arsip kegiatan dari periode ke periode. Baca langsung di sini, atau buka berkas aslinya di Drive.</p>
  <div class="kepala-aksi rv" style="--d:140ms"><button class="tombol" type="button" id="tambah">Tambah arsip</button></div></div>
  <div class="f rv" style="--d:160ms;margin:0"><label class="l" for="ar-cari">Cari di semua arsip</label><input id="ar-cari" type="search" placeholder="Contoh: kongres, SK, kas"></div>
</div></section>
<section class="lembar rapat"><div class="wrap rak">
  <nav aria-label="Kategori arsip" role="tablist">${K.ARSIP.map((k) => `<button type="button" role="tab" data-kat="${esc(k)}" aria-selected="${k === kat}">${esc(k)}<span>${D.arsip.filter((a) => a.kategori === k).length}</span></button>`).join("")}</nav>
  <div id="ar-isi"></div>
</div></section>`;
    const isi = $("#ar-isi", el), cari = $("#ar-cari", el);
    const tampil = () => {
      const q = cari.value.trim().toLowerCase();
      const r = (q ? D.arsip.filter((a) => [a.judul, a.ringkas, a.nomor, a.kategori, a.tahun].join(" ").toLowerCase().includes(q)) : D.arsip.filter((a) => a.kategori === kat))
        .sort((a, b) => String(b.tahun).localeCompare(String(a.tahun)) || a.judul.localeCompare(b.judul));
      $$("[data-kat]", el).forEach((b) => b.setAttribute("aria-selected", !q && b.dataset.kat === kat ? "true" : "false"));
      isi.innerHTML = `<h2 style="font-size:clamp(1.6rem,3vw,2.2rem);margin-bottom:1rem">${q ? "Hasil pencarian" : esc(kat)}</h2>` + (r.map((a) => {
        const href = a.berkas ? "#/arsip/baca/" + a.id : a.tautan || "";
        const ext = a.berkas ? "TEKS" : /docs\.google|drive\.google/.test(a.tautan) ? "DRIVE" : a.tautan ? "PDF" : "-";
        const tag = href ? "a" : "div";
        return `<${tag} class="berkas"${href ? ` href="${esc(href)}"${a.berkas ? "" : ' target="_blank" rel="noopener"'}` : ""}><span class="ikon-k" aria-hidden="true">${ext}</span>
          <span><b>${esc(a.judul)}</b><span class="sub">${[a.nomor, a.tahun, q ? a.kategori : ""].filter(Boolean).map(esc).join(" · ")}${a.ringkas ? "<br>" + esc(a.ringkas) : ""}</span></span>
          <span class="ke">${a.berkas ? "Baca" : a.tautan ? "Buka berkas" : "Belum diunggah"}</span></${tag}>`;
      }).join("") || `<p class="kosong">${q ? "Tidak ada arsip yang cocok." : "Belum ada arsip di kategori ini."}</p>`);
    };
    $$("[data-kat]", el).forEach((b) => b.addEventListener("click", () => { kat = b.dataset.kat; cari.value = ""; tampil(); }));
    cari.addEventListener("input", tampil);
    $("#tambah", el).addEventListener("click", () => formArsip(kat));
    tampil();
  }

  async function baca(el, [id]) {
    const a = App.cari("arsip", id);
    if (!a) { App.buka("arsip"); return; }
    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak"><a href="#/arsip">Arsip</a> / ${esc(a.kategori)}</p>
  <h1 style="max-width:20ch">${esc(a.judul)}</h1>
  <p class="lead">${esc(a.ringkas)}${a.tautan ? ` <a href="${esc(a.tautan)}" target="_blank" rel="noopener">Buka berkas asli</a>.` : ""}</p>
</div></section>
<section class="lembar rapat"><div class="wrap baca"><nav class="daftar-isi" aria-label="Daftar isi" id="ar-toc"></nav><article class="prosa panel" id="ar-teks"><p>Memuat dokumen...</p></article></div></section>`;
    try {
      const r = await fetch(a.berkas, { cache: "no-cache" });
      if (!r.ok) throw new Error();
      const teks = $("#ar-teks", el);
      teks.innerHTML = App.md(await r.text());
      const hs = $$("h2,h3", teks);
      hs.forEach((h, i) => (h.id = "bag-" + i));
      $("#ar-toc", el).innerHTML = hs.length ? `<b>Daftar isi</b>` + hs.map((h) => `<a href="#" data-ke="${h.id}" style="${h.tagName === "H3" ? "padding-left:1rem;font-weight:500" : ""}">${esc(h.textContent)}</a>`).join("") : "";
      $("#ar-toc", el).addEventListener("click", (e) => { const t = e.target.closest("[data-ke]"); if (t) { e.preventDefault(); document.getElementById(t.dataset.ke).scrollIntoView({ behavior: "smooth", block: "start" }); } });
    } catch (e) {
      $("#ar-teks", el).innerHTML = `<p>Dokumen <code>${esc(a.berkas)}</code> belum bisa dibuka. Jika situs dibuka langsung dari file di komputer, jalankan lewat server lokal atau GitHub Pages.</p>`;
    }
  }

  function formArsip(kat) {
    const dlg = App.dialog(`<h2>Tambah arsip</h2>
      <p>Unggah berkas aslinya ke folder Arsip di Drive sekretariat, lalu tempel tautannya di sini.</p>
      <form novalidate>
        <div class="f"><label class="l" for="ar-judul">Judul <span class="req">*</span></label><input id="ar-judul" type="text" required maxlength="140"><p class="err">Isi judul.</p></div>
        <div class="baris3">
          <div class="f"><label class="l" for="ar-kat">Kategori</label><select id="ar-kat">${K.ARSIP.map((k) => `<option${k === kat ? " selected" : ""}>${esc(k)}</option>`).join("")}</select></div>
          <div class="f"><label class="l" for="ar-tahun">Tahun</label><input id="ar-tahun" type="text" inputmode="numeric" maxlength="4" value="${new Date().getFullYear()}"></div>
          <div class="f"><label class="l" for="ar-nomor">Nomor surat</label><input id="ar-nomor" type="text" maxlength="60"></div>
        </div>
        <div class="f"><label class="l" for="ar-ringkas">Ringkasan</label><textarea id="ar-ringkas" maxlength="300" style="min-height:80px"></textarea></div>
        <div class="f"><label class="l" for="ar-tautan">Tautan Drive atau PDF <span class="req">*</span></label><input id="ar-tautan" type="url" required placeholder="https://drive.google.com/..."><p class="err">Tempel tautan berkas.</p></div>
        <div class="aksi-baris"><button class="tombol" type="submit">Simpan arsip</button></div>
      </form>`);
    $("form", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!App.tandai(f, App.wajib(f))) return;
      const v = (x) => $("#ar-" + x, f).value.trim();
      const baris = { judul: v("judul"), kategori: v("kat"), tahun: v("tahun"), nomor: v("nomor"), ringkas: v("ringkas"), tautan: v("tautan"), berkas: "" };
      try { await App.kirim("simpan", { tabel: "arsip", awal: "AR", baris }, "pengurus"); dlg.close(); App.kabar("Arsip tersimpan."); App.buka("arsip/kategori/" + baris.kategori); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  App.rute(/^arsip$/, (el) => rak(el, []), "arsip");
  App.rute(/^arsip\/kategori\/(.+)$/, rak, "arsip");
  App.rute(/^arsip\/baca\/([\w-]+)$/, baca, "arsip");
})();
