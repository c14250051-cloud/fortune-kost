const TIP = { tersedia: "Kamar tersedia", terisi: "Kamar sudah terisi", menunggu: "Menunggu konfirmasi" };
function legend() {
  return `<div class="lg"><span><i style="background:var(--w)"></i>Tersedia</span><span><i style="background:var(--oc)"></i>🔒 Terisi</span>
  <span><i style="background:var(--am);border-color:var(--amb)"></i>⏱ Menunggu Konfirmasi</span><span><i style="background:var(--g)"></i>✓ Dipilih</span></div>`;
}
function roomGrid(rooms, selected) {
  const floors = [...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b);
  const cmp = (a, b) => a.room_number.localeCompare(b.room_number, "id", { numeric: true });
  return floors.map((f) => `<div><h4>LANTAI ${f}</h4><div class="rg">` + rooms.filter((r) => r.floor === f).sort(cmp).map((r) => {
    const s = selected === r.id;
    return `<button type="button" data-room="${esc(r.id)}" class="rm ${r.status}${s ? " sel" : ""}" title="${TIP[r.status]}" aria-label="Kamar ${esc(r.room_number)}, ${s ? "Dipilih" : ST[r.status][0]}">
    <b>${s ? "✓ " : ""}${esc(r.room_number)}</b><small>${s ? "Dipilih" : (ST[r.status][1] + " " + ST[r.status][0]).trim()}</small></button>`;
  }).join("") + `</div></div>`).join("");
}
