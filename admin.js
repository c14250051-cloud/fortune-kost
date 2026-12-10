const RS = ["Baru", "Sedang Ditinjau", "Disetujui", "Ditolak", "Dibatalkan"];
let ses = null, props = [], regs = [], pid = "", sel = null, msg = "";
const app = $("app");
const fd = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
function say(t) { msg = t; render(); setTimeout(() => { msg = ""; render(); }, 3500); }

async function init() {
  if (!sb) { app.innerHTML = `<div class="demo">Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di config.js (lihat README).</div>`; return; }
  const { data } = await sb.auth.getSession(); ses = data.session;
  sb.auth.onAuthStateChange((_, s) => { ses = s; start(); });
  start();
}
async function start() {
  if (!ses) return loginView();
  app.innerHTML = `<p class="m">Memeriksa akses…</p>`;
  const { data } = await sb.from("admin_users").select("id").eq("id", ses.user.id).maybeSingle();
  if (!data) { app.innerHTML = `<div class="card"><p>Akun ini tidak memiliki akses pengelola.</p><button class="btn o" id="out">Keluar</button></div>`; $("out").onclick = () => sb.auth.signOut(); return; }
  await load(); render();
}
function loginView() {
  app.innerHTML = `<div style="max-width:420px;margin:auto"><form class="card" id="lf"><h1>Masuk Pengelola</h1>
  <label for="em">Email</label><input id="em" name="email" type="email" autocomplete="username" required>
  <label for="pw">Kata sandi</label><input id="pw" name="password" type="password" autocomplete="current-password" required>
  <p class="err" role="alert" id="lerr"></p><button class="btn">Masuk</button></form></div>`;
  $("lf").onsubmit = async (e) => { const d = fd(e); const { error } = await sb.auth.signInWithPassword({ email: d.email, password: d.password }); if (error) $("lerr").textContent = "Email atau kata sandi salah."; };
}
async function load() {
  const a = await sb.from("properties").select("*, rooms(*)").order("name");
  const b = await sb.from("registrations").select("*, rooms(id, room_number, properties(name))").order("created_at", { ascending: false });
  props = a.data || []; regs = b.data || []; if (!pid) pid = props[0]?.id || "";
}
async function run(q, okMsg) { const { error } = await q; if (error) say("Gagal: " + error.message); else { await load(); say(okMsg); } }

function render() {
  if (!ses || !props) return;
  const p = props.find((x) => x.id === pid) || props[0], all = props.flatMap((x) => x.rooms), c = (s) => all.filter((r) => r.status === s).length;
  const r = p?.rooms.find((x) => x.id === sel);
  const keepScroll = window.scrollY;
  app.innerHTML = `<div class="row" style="justify-content:space-between"><h1>Dashboard Pengelola</h1><button class="btn o sm" id="out">Keluar</button></div>
  ${msg ? `<div class="demo" role="status">${esc(msg)}</div>` : ""}
  <div class="g4">${[["Properti", props.length], ["Total Kamar", all.length], ["Tersedia", c("tersedia")], ["Terisi", c("terisi")], ["Menunggu", c("menunggu")], ["Pendaftar Baru", regs.filter((x) => x.status === "Baru").length]].map(([a, b]) => `<div class="card"><div class="num">${b}</div>${a}</div>`).join("")}</div>
  ${p ? `<h2 style="margin-top:30px">Kelola Kamar</h2><label for="sp">Lokasi</label>
  <select id="sp">${props.map((x) => `<option value="${esc(x.id)}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>${legend()}
  <div class="kv"><div>${roomGrid(p.rooms, sel)}
    <form class="card" id="addRoom" style="margin-top:14px"><b>Tambah kamar</b><div class="row"><input name="no" placeholder="Nomor, mis. 107" required style="width:150px"><input name="floor" type="number" min="1" placeholder="Lantai" style="width:100px"><button class="btn sm">Tambah</button></div></form></div>
  <div class="card panel">${!r ? `<p class="m">Klik nomor kamar untuk mengubah statusnya.</p>` : `<form id="editRoom"><b>Kamar ${esc(r.room_number)} — ${esc(p.name)}</b>
    <label for="rs">Status</label><select id="rs" name="status">${Object.keys(ST).map((k) => `<option value="${k}" ${k === r.status ? "selected" : ""}>${ST[k][0]}</option>`).join("")}</select>
    <label for="rf">Lantai</label><input id="rf" name="floor" type="number" value="${r.floor}">
    <label for="rp">Harga per bulan (Rp)</label><input id="rp" name="price" type="number" value="${r.monthly_price || ""}">
    <label for="rz">Ukuran</label><input id="rz" name="size" value="${esc(r.room_size || "")}">
    <div class="row" style="margin-top:14px"><button class="btn">Simpan</button><button type="button" class="btn o" id="delRoom">Hapus Kamar</button></div></form>`}</div></div>
  <h2 style="margin-top:30px">Kelola Properti</h2>
  <form class="card" id="editProp"><label for="pn">Nama</label><input id="pn" name="name" value="${esc(p.name)}">
  <label for="pa">Alamat</label><input id="pa" name="address" value="${esc(p.address || "")}">
  <label for="pd">Deskripsi</label><textarea id="pd" name="description" rows="3">${esc(p.description || "")}</textarea>
  <label for="pm">Tautan Google Maps</label><input id="pm" name="maps" value="${esc(p.maps_url || "")}">
  <label for="pf">Fasilitas (pisahkan dengan koma)</label><input id="pf" name="fac" value="${esc((p.facilities || []).join(", "))}">
  <p><button class="btn" style="margin-top:14px">Simpan Properti</button></p></form>` : ""}
  <h2 style="margin-top:30px">Permintaan Pendaftaran</h2><div class="card tw">${!regs.length ? `<p class="m">Belum ada permintaan pendaftaran.</p>` :
  `<table><thead><tr><th>ID</th><th>Nama</th><th>WhatsApp</th><th>Properti / Kamar</th><th>Masuk</th><th>Dikirim</th><th>Status</th><th>Kamar</th></tr></thead><tbody>
  ${regs.map((x) => `<tr><td>${esc(x.ref)}</td><td>${esc(x.full_name)}${x.notes ? `<br><span class="m">${esc(x.notes)}</span>` : ""}</td>
  <td><a href="https://wa.me/${esc(x.whatsapp_number.replace(/^\+/, "").replace(/^0/, "62"))}" target="_blank" rel="noopener">${esc(x.whatsapp_number)}</a></td>
  <td>${esc(x.rooms?.properties?.name)} / ${esc(x.rooms?.room_number)}</td><td>${esc(x.planned_move_in_date)}</td><td>${fmtDT(x.created_at)}</td>
  <td><select data-reg="${esc(x.id)}">${RS.map((s) => `<option ${s === x.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
  <td>${x.rooms ? `<button class="btn sm o" data-hold="${esc(x.rooms.id)}">Tahan</button> <button class="btn sm o" data-full="${esc(x.rooms.id)}">Tandai Terisi</button>` : ""}</td></tr>`).join("")}</tbody></table>`}</div>
    <details class="card" style="margin-top:20px"><summary><b>Panduan singkat pemilik</b></summary><p>1. Pendaftaran baru otomatis membuat kamar berstatus Menunggu (slot tersedia berkurang).<br>2. Hubungi pendaftar lewat WhatsApp, lalu ubah Status: Disetujui = kamar jadi Terisi; Ditolak/Dibatalkan = kamar kembali Tersedia.<br>3. Untuk mengubah status kamar manual, klik nomor kamar lalu Simpan.</p></details>;<summary><b>Panduan singkat pemilik</b></summary><p>1. Klik nomor kamar, ubah Status, lalu Simpan. Situs publik ikut berubah.<br>2. Pendaftaran masuk muncul di tabel. Hubungi lewat WhatsApp, ubah status, lalu klik Tahan atau Tandai Terisi sendiri setelah Anda yakin.<br>3. Mengirim formulir tidak mengubah status kamar secara otomatis.</p></details>`;
  window.scrollTo(0, keepScroll);
  const now = () => new Date().toISOString(), setRoom = (id, status) => run(sb.from("rooms").update({ status, updated_at: now() }).eq("id", id), "Status kamar diperbarui");
  $("out").onclick = () => sb.auth.signOut();
  if (!p) return;
  $("sp").onchange = (e) => { pid = e.target.value; sel = null; render(); };
  app.querySelectorAll("[data-room]").forEach((b) => b.onclick = () => { sel = b.dataset.room; render(); });
  $("addRoom").onsubmit = (e) => { const d = fd(e); run(sb.from("rooms").insert({ property_id: p.id, room_number: d.no.trim(), floor: +d.floor || 1 }), "Kamar ditambahkan"); };
  if (r) {
    $("editRoom").onsubmit = (e) => { const d = fd(e); run(sb.from("rooms").update({ status: d.status, floor: +d.floor || 1, monthly_price: +d.price || null, room_size: d.size || null, updated_at: now() }).eq("id", r.id), "Kamar disimpan"); };
    $("delRoom").onclick = () => { if (confirm("Hapus kamar ini?")) { run(sb.from("rooms").delete().eq("id", r.id), "Kamar dihapus"); sel = null; } };
  }
  $("editProp").onsubmit = (e) => { const d = fd(e); run(sb.from("properties").update({ name: d.name, address: d.address, description: d.description, maps_url: d.maps, facilities: d.fac.split(",").map((s) => s.trim()).filter(Boolean), updated_at: now() }).eq("id", p.id), "Properti disimpan"); };
  app.querySelectorAll("[data-reg]").forEach((s) => s.onchange = () => run(sb.from("registrations").update({ status: s.value }).eq("id", s.dataset.reg), "Status diperbarui"));
  app.querySelectorAll("[data-hold]").forEach((b) => b.onclick = () => setRoom(b.dataset.hold, "menunggu"));
  app.querySelectorAll("[data-full]").forEach((b) => b.onclick = () => setRoom(b.dataset.full, "terisi"));
}
init();
