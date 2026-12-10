$("waBtn").href = waLink("Halo, saya ingin bertanya tentang kamar kos.");
$("steps").innerHTML = ["Pilih Lokasi Kos", "Lihat Ketersediaan Kamar", "Pilih Kamar dan Isi Formulir", "Tunggu Konfirmasi Pengelola"].map((t, i) => `<div class="card"><div class="num">${i + 1}</div><b>${t}</b></div>`).join("");

function cardKos(p) {
  const a = p.rooms.filter((r) => r.status === "tersedia").length, o = p.rooms.filter((r) => r.status === "terisi").length;
  const full = a === 0;
  return `<div class="card lc"><div class="ph">Foto lokasi</div>
  <h3>${esc(p.name)} <span class="tag gd">${p.gender === "putri" ? "Putri" : "Putra"}</span></h3><div class="m">${esc(p.address)}</div>
  <div>${p.rooms.length} kamar · <b>${a}</b> tersedia · ${o} terisi${full ? " · <b>Full</b>" : ""}</div>
  <div>${(p.facilities || []).map((f) => `<span class="tag">${esc(f)}</span>`).join("")}</div>
  <div class="row"><a class="btn sm" href="kamar.html?lokasi=${encodeURIComponent(p.id)}">Lihat Kamar</a>${p.maps_url ? `<a class="btn sm o" href="${esc(p.maps_url)}" target="_blank" rel="noopener">Google Maps</a>` : ""}</div></div>`;
}
loadProps().then((props) => {
  const all = props.flatMap((p) => p.rooms);
  $("sLok").textContent = props.length; $("sKam").textContent = all.length;
  $("sSisa").textContent = all.filter((r) => r.status === "tersedia").length;
  const grp = (g, title) => { const l = props.filter((p) => p.gender === g); return l.length ? `<h3 class="gh">${title}</h3><div class="g3">${l.map(cardKos).join("")}</div>` : ""; };
  $("listLokasi").innerHTML = (grp("putra", "Kos Putra") + grp("putri", "Kos Putri")) || `<p class="m">Belum ada data lokasi.</p>`;
});