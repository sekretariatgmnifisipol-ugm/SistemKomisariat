/* MASTERCLASS: kelas video dan teks dari kader sebelumnya, tiga jalur, bisa disunting langsung. */
(function () {
  const { D, K, esc, fmt, $, $$ } = App;
  const jalur = (id) => K.JALUR.find((j) => j.id === id) || { id, nama: id };
  const urutBaru = (a, b) => String(b.diperbarui).localeCompare(String(a.diperbarui));

  function itemKelas(k) {
    return `<a class="kelas-item" href="#/masterclass/kelas/${esc(k.id)}"><b>${esc(k.judul)}</b>
      <span class="meta">${App.idYoutube(k.youtube) ? `<span class="vid">Video</span> · ` : ""}${esc(k.tingkat || "")} · ${esc(k.durasi || "")}</span>
      <span class="oleh">${App.wajah(k.pembuat)}${esc(k.pembuat)}, angkatan ${esc(k.angkatan_pembuat)}</span></a>`;
  }

  function beranda(el, [oleh]) {
    const saring = oleh ? D.kelas.filter((k) => k.pembuat === oleh) : D.kelas;
    const pembuat = {};
    D.kelas.forEach((k) => { (pembuat[k.pembuat] = pembuat[k.pembuat] || { nama: k.pembuat, angkatan: k.angkatan_pembuat, biro: k.biro, n: 0 }).n++; });
    const daftarPembuat = Object.values(pembuat).sort((a, b) => b.n - a.n || a.nama.localeCompare(b.nama));

    el.innerHTML = `
<section class="kepala"><div class="wrap kepala-grid">
  <div><h1 class="rv">Masterclass</h1>
  <p class="lead rv" style="--d:80ms">Kelas yang ditulis dan direkam kader sebelumnya, supaya ilmu satu periode tidak hilang di periode berikutnya. Tonton videonya, baca materinya, lalu tambahkan pengalamanmu sendiri.</p>
  <div class="kepala-aksi rv" style="--d:140ms"><a class="tombol" href="#/masterclass/baru">Buat kelas baru</a></div></div>
  <div class="angka rv" style="--d:160ms;--kol:3">
    <div><b>${D.kelas.length}</b><span>kelas</span></div>
    <div><b>${daftarPembuat.length}</b><span>pengajar</span></div>
    <div class="merah"><b>${D.kelas.filter((k) => App.idYoutube(k.youtube)).length}</b><span>dengan video</span></div>
  </div><!--/angka-->
</div></section>

<section class="lembar">
  <div class="wrap">
    ${oleh ? `<div class="catatan rv" style="margin-bottom:1.5rem">Menampilkan kelas oleh <b>${esc(oleh)}</b>. <a href="#/masterclass">Tampilkan semua kelas</a></div>` : ""}
    <div class="jalur-kol">
      ${K.JALUR.map((j, i) => {
        const isi = saring.filter((k) => k.jalur === j.id).sort(urutBaru);
        return `<section class="jalur-blok ${j.id} rv" style="--d:${i * 80}ms"><h2>${esc(j.nama)}</h2><p>${esc(j.ket)}</p>
          <div class="kelas-daftar">${isi.map(itemKelas).join("") || `<p class="kosong">Belum ada kelas di jalur ini.</p>`}</div></section>`;
      }).join("")}
    </div>
  </div>
</section>

<section class="lembar putih">
  <div class="wrap">
    <div class="judul-sub rv"><div><h2>Pengajar dari kader sebelumnya</h2><p>Pilih nama untuk melihat semua kelas yang ia buat.</p></div></div>
    <div class="pembuat-daftar">${daftarPembuat.map((p) => `<a class="pembuat rv" href="#/masterclass/oleh/${encodeURIComponent(p.nama)}" style="text-decoration:none">${App.wajah(p.nama)}<span><b>${esc(p.nama)}</b><span class="sub">Angkatan ${esc(p.angkatan)} · ${p.n} kelas<br>${esc(p.biro)}</span></span></a>`).join("")}</div>
  </div>
</section>`;
  }

  function kelas(el, [id]) {
    const k = App.cari("kelas", id);
    if (!k) { el.innerHTML = `<section class="kepala"><div class="wrap"><h1>Kelas tidak ditemukan</h1><p class="lead"><a href="#/masterclass">Kembali ke masterclass</a></p></div></section>`; return; }
    const j = jalur(k.jalur);
    const lain = D.kelas.filter((x) => x.jalur === k.jalur && x.id !== k.id).sort(urutBaru).slice(0, 4);
    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak rv"><a href="#/masterclass">Masterclass</a> / ${esc(j.nama)}</p>
  <div class="kepala-grid">
    <div><h1 class="rv" style="max-width:18ch;font-size:clamp(2.2rem,5vw,4.2rem)">${esc(k.judul)}</h1><p class="lead rv" style="--d:80ms">${esc(k.ringkas)}</p></div>
    <div class="kepala-aksi rv" style="--d:120ms;margin:0"><a class="tombol ungu" href="#/masterclass/sunting/${esc(k.id)}">Sunting kelas ini</a></div>
  </div>
</div></section>
<section class="lembar rapat">
  <div class="wrap dua">
    <article>
      <div class="rv" style="margin-bottom:2rem">${App.pemutar(k.youtube, k.judul) || `<div class="tanpa-video"><b>Kelas teks</b><span>Belum ada video. Pengajar bisa menambahkan tautan YouTube lewat tombol Sunting.</span></div>`}</div>
      <div class="prosa rv">${App.md(k.materi)}</div>
    </article>
    <aside class="lengket">
      <div class="panel kartu-info rv">
        <div class="profil" style="margin-bottom:1.2rem">${App.wajah(k.pembuat, true)}<div><b style="font-size:1.2rem">${esc(k.pembuat)}</b><br><span class="halus">Angkatan ${esc(k.angkatan_pembuat)} · ${esc(k.biro)}</span></div></div>
        <dl>
          <div><dt>Jalur</dt><dd>${esc(j.nama)}</dd></div>
          <div><dt>Tingkat dan durasi</dt><dd>${esc(k.tingkat || "-")} · ${esc(k.durasi || "-")}</dd></div>
          <div><dt>Terakhir disunting</dt><dd>${esc(fmt.tanggal(k.diperbarui))}${k.penyunting && k.penyunting !== k.pembuat ? " oleh " + esc(k.penyunting) : ""}</dd></div>
        </dl>
      </div>
      ${lain.length ? `<div class="rv" style="margin-top:1.25rem"><h3 style="font-size:1.25rem;margin-bottom:.7rem">Kelas ${esc(j.nama)} lainnya</h3><div class="kelas-daftar">${lain.map(itemKelas).join("")}</div></div>` : ""}
    </aside>
  </div>
</section>`;
  }

  function sunting(el, [id]) {
    const baru = !id;
    const k = baru ? { jalur: "project", tingkat: "Dasar", materi: "## Untuk siapa kelas ini\n\n\n## Materi\n\n1. \n\n## Latihan\n\n- " } : App.cari("kelas", id);
    if (!k) { App.buka("masterclass"); return; }
    el.innerHTML = `
<section class="kepala"><div class="wrap">
  <p class="jejak"><a href="#/masterclass">Masterclass</a>${baru ? "" : ` / <a href="#/masterclass/kelas/${esc(k.id)}">${esc(k.judul)}</a>`}</p>
  <h1>${baru ? "Buat kelas baru" : "Sunting kelas"}</h1>
  <p class="lead">Tulis materi dengan format sederhana: <code>## Judul bagian</code>, <code>- poin</code>, <code>1. langkah</code>, <code>**tebal**</code>, <code>&gt; kutipan</code>. Pratinjau di kanan.</p>
</div></section>
<section class="lembar rapat"><div class="wrap">
  <form id="f-kelas" class="panel" novalidate>
    <div class="f"><label class="l" for="k-judul">Judul kelas <span class="req">*</span></label><input id="k-judul" type="text" required maxlength="120" value="${esc(k.judul)}"><p class="err">Isi judul kelas.</p></div>
    <div class="f"><label class="l" for="k-ringkas">Ringkasan satu kalimat <span class="req">*</span></label><input id="k-ringkas" type="text" required maxlength="200" value="${esc(k.ringkas)}"><p class="err">Isi ringkasan.</p></div>
    <div class="baris3">
      <div class="f"><label class="l" for="k-jalur">Jalur</label><select id="k-jalur">${K.JALUR.map((j) => `<option value="${j.id}"${k.jalur === j.id ? " selected" : ""}>${esc(j.nama)}</option>`).join("")}</select></div>
      <div class="f"><label class="l" for="k-tingkat">Tingkat</label><select id="k-tingkat">${["Dasar", "Menengah", "Lanjut"].map((t) => `<option${k.tingkat === t ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="f"><label class="l" for="k-durasi">Durasi</label><input id="k-durasi" type="text" maxlength="20" placeholder="45 menit" value="${esc(k.durasi)}"></div>
    </div>
    <div class="baris3">
      <div class="f"><label class="l" for="k-pembuat">Pembuat kelas <span class="req">*</span></label><input id="k-pembuat" type="text" required maxlength="60" value="${esc(k.pembuat)}"><p class="err">Isi nama pembuat.</p></div>
      <div class="f"><label class="l" for="k-angkatan">Angkatan pembuat <span class="req">*</span></label><input id="k-angkatan" type="text" inputmode="numeric" required maxlength="4" value="${esc(k.angkatan_pembuat)}"><p class="err">Isi angkatan.</p></div>
      <div class="f"><label class="l" for="k-biro">Biro asal</label><select id="k-biro">${K.BIRO.map((b) => `<option${k.biro === b ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></div>
    </div>
    <div class="baris2">
      <div class="f"><label class="l" for="k-yt">Tautan video YouTube <small>(boleh kosong)</small></label><input id="k-yt" type="url" placeholder="https://www.youtube.com/watch?v=..." value="${esc(k.youtube)}"><p class="err">Tautan YouTube tidak dikenali.</p></div>
      <div class="f"><label class="l" for="k-penyunting">Nama penyunting <span class="req">*</span></label><input id="k-penyunting" type="text" required maxlength="60" value=""><p class="err">Isi namamu supaya tercatat siapa yang menyunting.</p></div>
    </div>
    <div class="penyunting">
      <div class="f" style="margin:0"><label class="l" for="k-materi">Materi</label><textarea id="k-materi">${esc(k.materi)}</textarea></div>
      <div><span class="l">Pratinjau</span><div class="pratinjau prosa" id="k-pratinjau"></div></div>
    </div>
    <div class="aksi-baris"><button class="tombol" type="submit">${baru ? "Terbitkan kelas" : "Simpan perubahan"}</button><a class="tombol hantu" href="#/masterclass${baru ? "" : "/kelas/" + esc(k.id)}">Batal</a>
      ${baru ? "" : `<button class="tautan" type="button" id="hapus-kelas">Hapus kelas</button>`}</div>
  </form>
</div></section>`;
    const f = $("#f-kelas", el), ta = $("#k-materi", f), pv = $("#k-pratinjau", f);
    const pratinjau = () => (pv.innerHTML = App.md(ta.value));
    ta.addEventListener("input", pratinjau); pratinjau();
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const salah = App.wajib(f);
      const yt = $("#k-yt", f);
      if (yt.value.trim() && !App.idYoutube(yt.value)) salah.push(yt);
      if (!App.tandai(f, salah)) return;
      const v = (x) => $("#k-" + x, f).value.trim();
      const baris = { id: k.id || "", judul: v("judul"), ringkas: v("ringkas"), jalur: v("jalur"), tingkat: v("tingkat"), durasi: v("durasi"),
        pembuat: v("pembuat"), angkatan_pembuat: v("angkatan"), biro: v("biro"), youtube: v("yt"), materi: ta.value, penyunting: v("penyunting"), diperbarui: App.isoTgl() };
      const btn = $("[type=submit]", f); btn.disabled = true;
      try { const r = await App.kirim("simpan", { tabel: "kelas", awal: "KL", baris }, "pengajar"); App.kabar("Kelas tersimpan."); App.buka("masterclass/kelas/" + (k.id || r.id)); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
      finally { btn.disabled = false; }
    });
    const h = $("#hapus-kelas", f);
    if (h) h.addEventListener("click", async () => {
      if (!confirm("Hapus kelas \"" + k.judul + "\"? Tindakan ini tidak bisa dibatalkan dari situs.")) return;
      try { await App.kirim("hapus", { tabel: "kelas", id: k.id }, "pengajar"); App.kabar("Kelas dihapus."); App.buka("masterclass"); }
      catch (err) { if (err.message !== "batal") App.kabar(err.message, true); }
    });
  }

  App.rute(/^masterclass$/, (el) => beranda(el, []), "masterclass");
  App.rute(/^masterclass\/oleh\/(.+)$/, beranda, "masterclass");
  App.rute(/^masterclass\/kelas\/([\w-]+)$/, kelas, "masterclass");
  App.rute(/^masterclass\/baru$/, (el) => sunting(el, []), "masterclass");
  App.rute(/^masterclass\/sunting\/([\w-]+)$/, sunting, "masterclass");
})();
