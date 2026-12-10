const C = window.CONFIG || {};
const sb = (C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase) ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
const IG_URL = "https://www.instagram.com/fortunekost/";
const ST = { tersedia: ["Tersedia", ""], terisi: ["Terisi", "🔒"], menunggu: ["Menunggu", "⏱"] };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rp = (n) => (n ? "Rp " + Number(n).toLocaleString("id-ID") + " / bulan" : "harga belum diisi");
const waLink = (t) => `https://wa.me/${C.WA_NUMBER || "6281227736477"}?text=${encodeURIComponent(t)}`;
const fmtDT = (t, o) => new Date(t).toLocaleString("id-ID", o || { dateStyle: "medium", timeStyle: "short" });

// Data kos (dipakai selama Supabase belum diisi di config.js)
function demoData() {
  const now = new Date().toISOString();
  const maps = (q) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q + " Surabaya");
  const fas = ["Kamar mandi dalam", "Full AC", "Dapur", "Air panas"];
  // kosong = indeks kamar yang tersedia
  const kos = [
    { id: "k1", name: "Fortune Kost 1", gender: "putra", address: "Jl Siwalankerto Permai IV, H-17", n: 15, kosong: [3, 10] },
    { id: "k3", name: "Fortune Kost 3", gender: "putra", address: "Jl Siwalankerto Permai IV, J-13", n: 14, kosong: [6] },
    { id: "k5", name: "Fortune Kost 5", gender: "putra", address: "Jl Siwalankerto Permai IV, D-15", n: 14, kosong: [] },
    { id: "k6", name: "Fortune Kost 6", gender: "putri", address: "Jl Siwalankerto Selatan 1 No 42V", n: 15, kosong: [1, 7, 12] }
  ];
  return kos.map((k) => ({
    id: k.id, name: k.name, gender: k.gender, address: k.address, maps_url: maps(k.address), facilities: fas,
    rooms: Array.from({ length: k.n }, (_, i) => ({
      id: `${k.id}-${i}`, room_number: String((Math.floor(i / 8) + 1) * 100 + (i % 8) + 1), floor: Math.floor(i / 8) + 1,
      monthly_price: null, room_size: null, facilities: ["Kamar mandi dalam", "AC", "Air panas"], updated_at: now,
      status: k.kosong.includes(i) ? "tersedia" : "terisi"
    }))
  }));
}
async function loadProps(withAll) {
  if (!sb) return demoData();
  const { data } = await sb.from("properties").select("*, rooms(" + (withAll ? "*" : "id,status") + ")").order("name");
  return data || [];
}
function demoBanner() { return ""; }

const NAV = [["index.html", "Beranda"], ["index.html#tentang", "Tentang Kami"], ["index.html#lokasi", "Lokasi Kos"], ["kamar.html", "Ketersediaan Kamar"], ["kamar.html#daftar", "Daftar Kos"], ["index.html#kontak", "Hubungi Kami"]];
function chrome() {
  const links = NAV.map(([h, n]) => `<a href="${h}">${n}</a>`).join("");
  $("hdr").innerHTML = `<header><div class="wrap hd"><a class="logo" href="index.html">Fortune Kost</a>
    <nav class="dn">${links}</nav><details class="mn"><summary>☰ Menu</summary><nav>${links}</nav></details>
    <a class="btn sm hc" href="kamar.html">Lihat Kamar</a></div></header>`;
  $("ftr").innerHTML = `<footer><div class="wrap g2"><div><b>Fortune Kost</b><p>Kos putra &amp; putri di Siwalankerto, dekat Universitas Petra. 4 lokasi, 58 kamar.</p></div>
    <div><nav class="fn">${links}</nav><p><a href="${waLink("Halo, saya ingin bertanya tentang kamar kos.")}" target="_blank" rel="noopener">WhatsApp 0817-9559-655</a> · <a href="${IG_URL}" target="_blank" rel="noopener">Instagram @fortunekost</a> · Google Maps tersedia di tiap lokasi</p><span>© 2026 Fortune Kost</span></div></div></footer>`;
}
chrome();