/* RELASI ALUMNI: empat folder instansi → daftar alumni yang bisa disortir → pohon progres per orang. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;

  const kat = (id) => K.INSTANSI.find((x) => x.id === id) || { id, nama: id };
  const tags = (a) => String(a.karakter || "").split(",").map((s) => s.trim()).filter(Boolean);
  function progresDari(id) { return D.progres.filter((p) => p.alumni_id === id).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal))); }
  function terakhir(id) { return progresDari(id)[0]; }

  /* ---------- semua folder ---------- */
  function folder(el) {
    const kabar = D.progres.slice().sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal))).slice(0, 6);
    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div><h1 class="rv">Relasi alumni</h1>
  <p class="lead rv" style="--d:80ms">Alumni GMNI dari angkatan terakhir sampai yang paling senior, disusun per instansi. Cari keahlian yang kamu butuhkan, lalu lihat sejauh mana kerja sama kita dengan mereka.</p>
  <div class="kepala-aksi rv" style="--d:140ms"><button class="tombol" type="button" id="tambah">Tambah alumni</button></div></div>
  <div class="angka rv" style="--d:160ms;--kol:3">
    <div><b>${D.alumni.length}</b><span>alumni tercatat</span></div>
    <div><b>${D.progres.length}</b><span>catatan progres</span></div>
    <div class="merah"><b>${D.alumni.filter((a) => /magang/i.test(a.karakter)).length}</b><span>bisa menerima magang</span></div>
  </div><!--/angka-->
</div></section>

<section class="lembar">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Empat folder instansi</h2><p>Buka folder untuk menyortir alumni berdasarkan karakteristik, departemen, dan kabar terakhir.</p></div></div>
    <div class="map">
      ${K.INSTANSI.map((k, i) => {
        const isi = D.alumni.filter((a) => a.kategori === k.id);
        return `<a class="rv ${i === 0 ? "ungu" : k.id}" style="--d:${i * 70}ms" href="#/relasi/folder/${k.id}">
          <span class="jml">${isi.length}</span>
          <span><b>${esc(k.nama)}</b><p>${esc(k.ket)}</p>
          <span class="isi-folder">${isi.slice(0, 5).map((a) => App.wajah(a.nama)).join("")}</span></span></a>`;
      }).join("")}
    </div>
  </div>
</section>

<section class="lembar putih">
  <div class="wrap dua">
    <div>
      <div class="judul-sub rv"><div><h2>Kabar kerja sama terbaru</h2><p>Setiap catatan progres dari semua folder, terbaru di atas.</p></div></div>
      <div class="daftar-orang">${kabar.map((p) => { const a = App.cari("alumni", p.alumni_id) || { nama: "?" }; return `
        <a class="orang rv" href="#/relasi/orang/${esc(p.alumni_id)}">${App.wajah(a.nama)}
          <span><b>${esc(a.nama)}</b><span class="sub">${esc(a.instansi || "")}</span></span>
          <span class="tag"><span class="lencana tunggu">${esc(p.tahap)}</span> ${esc(p.judul)}</span>
          <span class="akhir"><b>${esc(fmt.tanggal(p.tanggal, true))}</b><br>${esc(p.oleh)}</span></a>`; }).join("")}</div>
    </div>
    <aside class="panel krem lengket rv">
      <h3>Cari cepat di semua folder</h3>
      <div class="f"><label class="l" for="cari-semua">Nama, instansi, atau keahlian</label><input id="cari-semua" type="search" placeholder="Contoh: magang, Bappenas, riset"></div>
      <div id="hasil-semua" class="daftar-orang"></div>
    </aside>
  </div>
</section>`;
    $("#tambah", el).addEventListener("click", () => formAlumni());
    const inp = $("#cari-semua", el), out = $("#hasil-semua", el);
    inp.addEventListener("input", () => {
      const q = inp.value.trim().toLowerCase();
      if (q.length < 2) { out.innerHTML = ""; return; }
      const h = D.alumni.filter((a) => [a.nama, a.instansi, a.departemen, a.karakter, a.keahlian, a.jabatan].join(" ").toLowerCase().includes(q)).slice(0, 8);
      out.innerHTML = h.map((a) => `<a class="orang" href="#/relasi/orang/${esc(a.id)}" style="grid-template-columns:auto minmax(0,1fr)">${App.wajah(a.nama)}<span><b>${esc(a.nama)}</b><span class="sub">${esc(kat(a.kategori).nama)} · ${esc(a.instansi)}</span></span></a>`).join("") || `<p class="kosong">Tidak ada yang cocok dengan "${esc(inp.value)}".</p>`;
    });
  }

  /* ---------- isi satu folder ---------- */
  function isiFolder(el, [id]) {
    const k = kat(id);
    const isi = D.alumni.filter((a) => a.kategori === id);
    const karakterAda = K.KARAKTER.filter((c) => isi.some((a) => tags(a).includes(c)));
    const depAda = [...new Set(isi.map((a) => a.departemen).filter(Boolean))].sort();
    const kunci = "relasi-saring-" + id;
    let st = {};
    try { st = JSON.parse(sessionStorage.getItem(kunci) || "{}"); } catch (e) {}

    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak rv"><a href="#/relasi">Relasi alumni</a> / Folder</p>
  <div class="kepala-grid">
    <div><h1 class="rv">${esc(k.nama)}</h1><p class="lead rv" style="--d:80ms">${esc(k.ket)} Sortir berdasarkan karakteristik untuk menemukan orang yang tepat.</p></div>
    <div class="angka rv" style="--d:140ms;--kol:2"><div><b>${isi.length}</b><span>alumni di folder ini</span></div>
      <div><b>${isi.filter((a) => progresDari(a.id).some((p) => /Kerja sama|Magang|Pendanaan/.test(p.tahap))).length}</b><span>sudah ada kerja sama program</span></div></div><!--/angka-->
  </div>
</div></section>
<section class="lembar rapat">
  <div class="wrap">
    <div class="saring panel rv">
      <div class="saring-atas">
        <div class="f" style="margin:0"><label class="l" for="s-cari">Cari</label><input id="s-cari" type="search" placeholder="Nama, instansi, keahlian" value="${esc(st.q || "")}"></div>
        <div class="f" style="margin:0"><label class="l" for="s-dep">Departemen</label><select id="s-dep"><option value="">Semua departemen</option>${depAda.map((d) => `<option${st.dep === d ? " selected" : ""}>${esc(d)}</option>`).join("")}</select></div>
        <div class="f" style="margin:0"><label class="l" for="s-urut">Urutkan</label><select id="s-urut">
          <option value="kabar"${st.urut === "kabar" ? " selected" : ""}>Kabar terbaru</option>
          <option value="nama"${st.urut === "nama" ? " selected" : ""}>Nama A–Z</option>
          <option value="muda"${st.urut === "muda" ? " selected" : ""}>Angkatan termuda</option>
          <option value="tua"${st.urut === "tua" ? " selected" : ""}>Angkatan tertua</option>
          <option value="sepi"${st.urut === "sepi" ? " selected" : ""}>Lama tidak dihubungi</option></select></div>
      </div>
      <div><span class="l">Karakteristik <small>(pilih satu atau lebih, alumni harus punya semuanya)</small></span>
        <div class="chips">${karakterAda.map((c) => `<label class="chip"><input type="checkbox" value="${esc(c)}"${(st.tag || []).includes(c) ? " checked" : ""}><span>${esc(c)} <small>${isi.filter((a) => tags(a).includes(c)).length}</small></span></label>`).join("") || `<span class="halus">Belum ada karakteristik di folder ini.</span>`}</div></div>
    </div>
    <div class="judul-sub" style="margin-bottom:1rem"><p id="s-jml" class="halus" style="margin:0"></p><button class="tombol kecil" type="button" id="tambah">Tambah alumni ke folder ini</button></div>
    <div class="daftar-orang" id="s-hasil"></div>
  </div>
</section>`;

    const terapkan = () => {
      const q = $("#s-cari", el).value.trim().toLowerCase();
      const dep = $("#s-dep", el).value;
      const urut = $("#s-urut", el).value;
      const tag = $$(".chips input:checked", el).map((c) => c.value);
      try { sessionStorage.setItem(kunci, JSON.stringify({ q, dep, urut, tag })); } catch (e) {}
      let h = isi.filter((a) => (!q || [a.nama, a.instansi, a.departemen, a.keahlian, a.jabatan, a.karakter].join(" ").toLowerCase().includes(q))
        && (!dep || a.departemen === dep) && tag.every((t) => tags(a).includes(t)));
      const tAkhir = (a) => (terakhir(a.id) || {}).tanggal || "";
      const f = { kabar: (a, b) => tAkhir(b).localeCompare(tAkhir(a)), sepi: (a, b) => tAkhir(a).localeCompare(tAkhir(b)), nama: (a, b) => a.nama.localeCompare(b.nama),
        muda: (a, b) => String(b.angkatan).localeCompare(String(a.angkatan)), tua: (a, b) => String(a.angkatan).localeCompare(String(b.angkatan)) };
      h.sort(f[urut] || f.kabar);
      $("#s-jml", el).textContent = h.length + " dari " + isi.length + " alumni";
      $("#s-hasil", el).innerHTML = h.map((a) => {
        const p = terakhir(a.id);
        return `<a class="orang" href="#/relasi/orang/${esc(a.id)}">${App.wajah(a.nama)}
          <span><b>${esc(a.nama)}</b><span class="sub">Angkatan ${esc(a.angkatan)} · ${esc(a.jabatan)}</span></span>
          <span><b style="font-size:1rem">${esc(a.instansi)}</b><span class="sub">${esc(a.departemen)}</span><span class="tag">${tags(a).slice(0, 3).map(esc).join(" · ")}</span></span>
          <span class="akhir">${p ? `<span class="lencana tunggu">${esc(p.tahap)}</span><br>${esc(fmt.jarak(p.tanggal))}` : `<span class="lencana buruk">Belum dihubungi</span>`}</span></a>`;
      }).join("") || `<p class="kosong">Tidak ada alumni yang cocok. Kurangi karakteristik yang dipilih.</p>`;
    };
    el.addEventListener("input", (e) => { if (e.target.closest(".saring")) terapkan(); });
    $("#tambah", el).addEventListener("click", () => formAlumni({ kategori: id }));
    terapkan();
  }

  /* ---------- satu orang: pohon progres ---------- */
  function orang(el, [id]) {
    const a = App.cari("alumni", id);
    if (!a) { el.innerHTML = `<section class="kepala"><div class="wrap"><h1>Alumni tidak ditemukan</h1><p class="lead"><a href="#/relasi">Kembali ke relasi</a></p></div></section>`; return; }
    const k = kat(a.kategori);
    const pr = progresDari(id);
    const capai = new Set(pr.map((p) => p.tahap));
    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak rv"><a href="#/relasi">Relasi alumni</a> / <a href="#/relasi/folder/${esc(a.kategori)}">${esc(k.nama)}</a></p>
  <div class="kepala-grid">
    <div class="profil rv">${App.wajah(a.nama, true)}<div><h1>${esc(a.nama)}</h1><p class="lead" style="margin-top:.5rem">${esc(a.jabatan)}, ${esc(a.instansi)}</p></div></div>
    <div class="kepala-aksi rv" style="--d:100ms;margin:0"><button class="tombol" type="button" id="tambah-progres">Catat progres baru</button><button class="tombol hantu" type="button" id="ubah">Ubah data</button></div>
  </div>
</div></section>
<section class="lembar rapat">
  <div class="wrap dua kiri-sempit">
    <aside class="panel kartu-info lengket rv">
      <dl>
        <div><dt>Folder</dt><dd>${esc(k.nama)}</dd></div>
        <div><dt>Departemen</dt><dd>${esc(a.departemen || "-")}</dd></div>
        <div><dt>Angkatan</dt><dd>${esc(a.angkatan || "-")}</dd></div>
        <div><dt>Kota</dt><dd>${esc(a.kota || "-")}</dd></div>
        <div><dt>Keahlian</dt><dd style="font-weight:500">${esc(a.keahlian || "-")}</dd></div>
        <div><dt>Karakteristik</dt><dd><span class="chips" style="margin-top:.3rem">${tags(a).map((t) => `<span class="lencana tunggu">${esc(t)}</span>`).join("")}</span></dd></div>
        <div><dt>PIC pengurus</dt><dd>${esc(a.pic || "Belum ada")}</dd></div>
        <div><dt>Kontak</dt><dd style="font-weight:500">Kontak pribadi tidak ditampilkan di sini. Hubungi PIC atau lihat Sheet sekretariat.</dd></div>
      </dl>
    </aside>
    <div>
      <div class="judul-sub rv"><div><h2>Pohon progres</h2><p>Setiap cabang adalah satu langkah kerja sama. Cabang paling atas adalah kabar terakhir.</p></div></div>
      <ul class="tangga rv" aria-label="Tahap yang sudah dicapai">${K.TAHAP.map((t) => `<li class="${capai.has(t) ? "capai" : ""}">${esc(t)}</li>`).join("")}</ul>
      ${pr.length ? `<ol class="pohon">${pr.map((p, i) => `
        <li class="cabang rv" style="--d:${i * 60}ms"><span class="simpul" aria-hidden="true"></span>
          <div class="daun"><div class="atas"><span class="tahap">${esc(p.tahap)}</span><time datetime="${esc(p.tanggal)}">${esc(fmt.tanggal(p.tanggal))}</time></div>
          <b>${esc(p.judul)}</b>${p.catatan ? `<p>${esc(p.catatan)}</p>` : ""}<p class="oleh">Dicatat oleh ${esc(p.oleh || "-")}</p></div></li>`).join("")}
      </ol><p class="akar">Akar: tercatat di relasi sejak ${esc(fmt.tanggal(pr[pr.length - 1].tanggal))}</p>`
      : `<p class="kosong">Belum ada progres. Catat kontak pertama dengan tombol di atas.</p>`}
    </div>
  </div>
</section>`;
    $("#tambah-progres", el).addEventListener("click", () => formProgres(a));
    $("#ubah", el).addEventListener("click", () => formAlumni(a));
  }

  /* ---------- form ---------- */
  function formProgres(a) {
    const dlg = App.dialog(`<h2>Progres baru: ${esc(a.nama)}</h2>
      <form novalidate>
        <div class="baris2">
          <div class="f"><label class="l" for="p-tahap">Tahap</label><select id="p-tahap">${K.TAHAP.map((t) => `<option>${esc(t)}</option>`).join("")}</select></div>
          <div class="f"><label class="l" for="p-tgl">Tanggal</label><input id="p-tgl" type="date" value="${App.isoTgl()}" required></div>
        </div>
        <div class="f"><label class="l" for="p-judul">Apa yang terjadi <span class="req">*</span></label><input id="p-judul" type="text" required maxlength="120" placeholder="Contoh: Sepakat mengisi kelas menulis opini"><p class="err">Tulis satu kalimat.</p></div>
        <div class="f"><label class="l" for="p-cat">Catatan dan langkah berikutnya</label><textarea id="p-cat" maxlength="600"></textarea></div>
        <div class="f"><label class="l" for="p-oleh">Dicatat oleh <span class="req">*</span></label><input id="p-oleh" type="text" required maxlength="60" value="${esc(a.pic || "")}"><p class="err">Isi namamu.</p></div>
        <div class="aksi-baris"><button class="tombol" type="submit">Tambahkan cabang</button></div>
      </form>`);
    const f = $("form", dlg);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!App.tandai(f, App.wajib(f))) return;
      const baris = { alumni_id: a.id, tahap: $("#p-tahap", f).value, tanggal: $("#p-tgl", f).value, judul: $("#p-judul", f).value.trim(), catatan: $("#p-cat", f).value.trim(), oleh: $("#p-oleh", f).value.trim() };
      try { await App.kirim("simpan", { tabel: "progres", awal: "PR", baris }, "pengurus"); dlg.close(); App.kabar("Cabang baru ditambahkan ke pohon."); App.segarkan(); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  function formAlumni(a) {
    a = a || {};
    const punya = tags(a);
    const dlg = App.dialog(`<h2>${a.id ? "Ubah data alumni" : "Tambah alumni"}</h2>
      <form novalidate>
        <div class="baris2">
          <div class="f"><label class="l" for="a-nama">Nama lengkap <span class="req">*</span></label><input id="a-nama" type="text" required maxlength="80" value="${esc(a.nama)}"><p class="err">Isi nama.</p></div>
          <div class="f"><label class="l" for="a-angkatan">Angkatan masuk <span class="req">*</span></label><input id="a-angkatan" type="text" inputmode="numeric" required maxlength="4" value="${esc(a.angkatan)}"><p class="err">Isi angkatan.</p></div>
        </div>
        <div class="f"><label class="l" for="a-kat">Folder instansi</label><select id="a-kat">${K.INSTANSI.map((k) => `<option value="${k.id}"${a.kategori === k.id ? " selected" : ""}>${esc(k.nama)}</option>`).join("")}</select></div>
        <div class="baris2">
          <div class="f"><label class="l" for="a-inst">Instansi <span class="req">*</span></label><input id="a-inst" type="text" required maxlength="100" value="${esc(a.instansi)}"><p class="err">Isi instansi.</p></div>
          <div class="f"><label class="l" for="a-dep">Departemen atau bagian</label><input id="a-dep" type="text" maxlength="100" value="${esc(a.departemen)}"></div>
        </div>
        <div class="baris2">
          <div class="f"><label class="l" for="a-jab">Jabatan</label><input id="a-jab" type="text" maxlength="80" value="${esc(a.jabatan)}"></div>
          <div class="f"><label class="l" for="a-kota">Kota</label><input id="a-kota" type="text" maxlength="60" value="${esc(a.kota)}"></div>
        </div>
        <div class="f"><label class="l" for="a-keahlian">Keahlian dan apa yang bisa dibantu</label><textarea id="a-keahlian" maxlength="600">${esc(a.keahlian)}</textarea></div>
        <div class="f"><span class="l">Karakteristik</span><div class="chips">${K.KARAKTER.map((c) => `<label class="chip"><input type="checkbox" name="kar" value="${esc(c)}"${punya.includes(c) ? " checked" : ""}><span>${esc(c)}</span></label>`).join("")}</div></div>
        <div class="baris2">
          <div class="f"><label class="l" for="a-pic">PIC pengurus</label><input id="a-pic" type="text" maxlength="60" value="${esc(a.pic)}"></div>
          <div class="f"><label class="l" for="a-kontak">Kontak <small>(hanya tersimpan di Sheet)</small></label><input id="a-kontak" type="text" maxlength="100" placeholder="Email atau WhatsApp"></div>
        </div>
        <div class="aksi-baris"><button class="tombol" type="submit">Simpan</button></div>
      </form>`, "lebar");
    const f = $("form", dlg);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!App.tandai(f, App.wajib(f))) return;
      const v = (x) => $("#a-" + x, f).value.trim();
      const baris = { id: a.id || "", nama: v("nama"), angkatan: v("angkatan"), kategori: v("kat"), instansi: v("inst"), departemen: v("dep"), jabatan: v("jab"), kota: v("kota"),
        keahlian: v("keahlian"), karakter: $$("[name=kar]:checked", f).map((c) => c.value).join(", "), pic: v("pic") };
      if (v("kontak")) baris.kontak = v("kontak");
      try {
        const r = await App.kirim("simpan", { tabel: "alumni", awal: "AL", baris }, "pengurus");
        dlg.close(); App.kabar("Data alumni tersimpan."); App.buka("relasi/orang/" + (a.id || r.id)); if (a.id) App.segarkan();
      } catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  App.rute(/^relasi$/, folder, "relasi");
  App.rute(/^relasi\/folder\/([\w-]+)$/, isiFolder, "relasi");
  App.rute(/^relasi\/orang\/([\w-]+)$/, orang, "relasi");
})();
