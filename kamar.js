let props = [], pid = "", sel = null, fl = "all", showForm = false, msg = "", busy = false;
const app = $("app");
const today = () => new Date().toISOString().slice(0, 10);
const cur = () => props.find((x) => x.id === pid) || props[0];

async function load() {
  props = await loadProps(true);
  if (!pid) pid = new URLSearchParams(location.search).get("lokasi") || props[0]?.id || "";
  const r = cur()?.rooms.find((x) => x.id === sel);
  if (showForm && (!r || r.status !== "tersedia")) showForm = false;
  if (!showForm || !$("formBox")) renderAll(); else renderMain();
}
function renderAll() {
  const p = cur();
  if (!p) { app.innerHTML = `<h1>Ketersediaan Kamar</h1><div class="demo">Belum ada data lokasi. Jalankan schema.sql atau tambahkan lewat halaman admin.</div>`; return; }
  const floors = [...new Set(p.rooms.map((x) => x.floor))].sort((a, b) => a - b);
  app.innerHTML = `<h1>Ketersediaan Kamar</h1>${demoBanner()}<p class="m">Pilih lokasi dan nomor kamar untuk melihat informasi serta ketersediaannya.</p>
  <div class="g2"><div><label for="sp">Lokasi Kos</label><select id="sp">${props.map((x) => `<option value="${esc(x.id)}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}${x.gender ? " (" + (x.gender === "putra" ? "Putra" : "Putri") + ")" : ""}</option>`).join("")}</select></div>
  <div><label for="sf">Lantai</label><select id="sf"><option value="all">Semua lantai</option>${floors.map((f) => `<option value="${f}" ${String(f) === String(fl) ? "selected" : ""}>Lantai ${f}</option>`).join("")}</select></div></div>
  <div id="main"></div><div id="formBox"></div><p class="m" id="upd" style="margin-top:20px;font-size:13px"></p>`;
  $("sp").onchange = (e) => { pid = e.target.value; sel = null; fl = "all"; showForm = false; msg = ""; renderAll(); };
  $("sf").onchange = (e) => { fl = e.target.value; renderMain(); };
  renderMain(); renderForm();
}
function renderMain() {
  const p = cur(); if (!p || !$("main")) return;
  const n = (s) => p.rooms.filter((r) => r.status === s).length, r = p.rooms.find((x) => x.id === sel);
  const last = Math.max(0, ...props.flatMap((x) => x.rooms.map((y) => +new Date(y.updated_at))));
  $("main").innerHTML = `<div class="m" style="margin:14px 0">Total ${p.rooms.length} · Tersedia ${n("tersedia")} · Terisi ${n("terisi")} · Menunggu ${n("menunggu")}</div>${legend()}
  ${n("tersedia") + n("menunggu") === 0 && p.rooms.length ? `<div class="card"><p>Maaf, saat ini seluruh kamar di lokasi ini sedang terisi.</p><a class="btn" href="index.html#lokasi">Lihat Lokasi Lain</a></div>` : ""}
  <div class="kv"><div>${roomGrid(p.rooms.filter((x) => fl === "all" || x.floor === +fl), sel)}</div>
  <div class="card panel">${!r ? `<b>Pilih nomor kamar</b><p class="m">Klik salah satu kamar untuk melihat informasinya.</p>` : `
    <div class="ph">Foto kamar</div><h3 style="margin-top:12px">${esc(p.name)} · Kamar ${esc(r.room_number)}</h3>
    <p class="m">Lantai ${r.floor} · ${esc(r.room_size || "ukuran belum diisi")} · ${rp(r.monthly_price)}</p>
    <p>${(r.facilities || []).map((f) => `<span class="tag">${esc(f)}</span>`).join("")}</p>
    <p>Status: <b>${r.status === "menunggu" ? "Sedang Menunggu Konfirmasi" : ST[r.status][0]}</b></p>
    ${r.status === "tersedia" ? `<button class="btn" id="openForm">Daftar Kamar Ini</button>` : `<button class="btn" disabled>Tidak dapat didaftar</button>`}`}</div></div>`;
  $("upd").textContent = `Terakhir diperbarui: ${last ? fmtDT(last, { dateStyle: "long", timeStyle: "short" }) : "—"}. Ketersediaan dapat berubah dan tunduk pada konfirmasi akhir pengelola.`;
  $("main").querySelectorAll("[data-room]").forEach((b) => b.onclick = () => { sel = b.dataset.room; showForm = false; msg = ""; renderMain(); renderForm(); });
  const of = $("openForm"); if (of) of.onclick = () => { showForm = true; renderForm(); $("formBox").scrollIntoView({ behavior: "smooth" }); };
}
function renderForm() {
  const box = $("formBox"), p = cur(), r = p?.rooms.find((x) => x.id === sel);
  if (!box) return;
  if (!(showForm && r && r.status === "tersedia")) { box.innerHTML = ""; return; }
  box.innerHTML = `<form id="daftar" class="card" style="max-width:640px;margin-top:24px" novalidate>
  <h2>Daftar Kamar ${esc(r.room_number)} · ${esc(p.name)}</h2>
  <p class="m">Mengirim formulir bukan berarti kamar sudah dipesan; pengelola akan meninjau dan menghubungi Anda.</p>
  <label for="fn">Nama Lengkap *</label><input id="fn" name="name" autocomplete="name">
  <label for="fw">Nomor WhatsApp *</label><input id="fw" name="wa" inputmode="tel" placeholder="08xxxxxxxxxx" autocomplete="tel">
  <label for="fd">Rencana Tanggal Masuk *</label><input id="fd" name="date" type="date" min="${today()}">
  <label for="fo">Pekerjaan / Status</label><select id="fo" name="occ"><option value="">Pilih (opsional)</option><option>Mahasiswa</option><option>Karyawan</option><option>Lainnya</option></select>
  <label for="fu">Rencana Durasi Sewa</label><input id="fu" name="dur" placeholder="Contoh: 6 bulan">
  <label for="fc">Catatan Tambahan</label><textarea id="fc" name="notes" rows="3"></textarea>
  <label class="ck"><input type="checkbox" name="ok"> Saya setuju data saya digunakan pengelola hanya untuk keperluan konfirmasi kamar. Data tidak ditampilkan di halaman publik.</label>
  <p class="err" role="alert" id="err">${esc(msg)}</p><button class="btn" id="sendBtn">Kirim Pendaftaran</button></form>`;
  $("daftar").onsubmit = submit;
}
async function submit(e) {
  e.preventDefault();
  const p = cur(), r = p.rooms.find((x) => x.id === sel), d = Object.fromEntries(new FormData(e.target)), w = (d.wa || "").replace(/[\s-]/g, "");
  const bad = d.name.trim().length < 3 ? "Nama lengkap minimal 3 huruf." : !/^(\+62|62|0)8\d{7,12}$/.test(w) ? "Nomor WhatsApp tidak valid. Contoh: 08123456789." : !d.date || d.date < today() ? "Pilih tanggal masuk mulai hari ini." : !d.ok ? "Centang persetujuan data untuk melanjutkan." : "";
  if (bad) { $("err").textContent = bad; return; }
  $("sendBtn").disabled = true; $("sendBtn").textContent = "Mengirim…"; $("err").textContent = "";
  let ref;
  if (!sb) ref = "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  else {
    const { data, error } = await sb.rpc("submit_registration", { p_room: r.id, p_name: d.name, p_wa: w, p_date: d.date, p_occ: d.occ, p_dur: d.dur, p_notes: d.notes });
    if (error) {
      msg = /tidak tersedia/.test(error.message) ? "Maaf, kamar ini baru saja tidak tersedia. Silakan pilih kamar lain." : "Pendaftaran gagal dikirim. Coba lagi atau hubungi pengelola via WhatsApp.";
      showForm = false; await load(); app.insertAdjacentHTML("afterbegin", `<div class="demo" role="alert">${esc(msg)}</div>`); return;
    }
    ref = data;
  }
  app.innerHTML = `<div class="card" style="max-width:560px;margin:auto"><h2>Permintaan Pendaftaran Berhasil Dikirim!</h2>
  <p>Terima kasih telah mendaftar. Pengelola akan menghubungi Anda melalui WhatsApp untuk proses konfirmasi selanjutnya.</p>
  <p>Nomor registrasi: <b>${esc(ref)}</b></p><p class="m">Pendaftaran ini bukan reservasi final; pengelola akan meninjau terlebih dahulu.</p>
  <a class="btn" target="_blank" rel="noopener" href="${waLink(`Halo, saya ${d.name}. Nomor registrasi ${ref} untuk ${p.name}, kamar ${r.room_number}.`)}">Hubungi Pengelola via WhatsApp</a></div>`;
}
if (location.hash === "#daftar") showForm = true;
load();
window.addEventListener("focus", () => { if (!showForm) load(); });
