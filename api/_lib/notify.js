// WhatsApp bildirimleri (CallMeBot üzerinden, yönetim panelinden ayarlanır)
// Ayarlar yalnızca sunucuda tutulur: gv:notify — sitenin herkese açık içeriğine asla gönderilmez.
const db = require("./redis");

const KEY = "gv:notify";
const MAX_TO = 3;
const DEFAULT = { on: false, to: [] }; // to: [{ phone: "905...", key: "123456", name: "Nimet" }]

const digits = (v) => String(v ?? "").replace(/\D/g, "").slice(0, 15);

async function load() {
  const n = await db.getJSON(KEY, null);
  const c = { ...DEFAULT, ...(n || {}) };
  c.to = Array.isArray(c.to) ? c.to.filter((r) => r && r.phone && r.key).slice(0, MAX_TO) : [];
  return c;
}

// Yönetim paneline gösterilecek hali: anahtarlar maskeli
async function publicView() {
  const c = await load();
  return { on: !!c.on, to: c.to.map((r) => ({ phone: r.phone, name: r.name || "", keySet: true, keyTail: String(r.key).slice(-2) })) };
}

// Panelden gelen kaydı temizler; anahtar boş bırakılırsa aynı numaranın eski anahtarı korunur
async function save(input) {
  const old = await load();
  const to = [];
  for (const r of (Array.isArray(input?.to) ? input.to : []).slice(0, MAX_TO)) {
    const phone = digits(r?.phone);
    if (phone.length < 10) continue;
    let key = String(r?.key ?? "").replace(/[^\w-]/g, "").slice(0, 40);
    if (!key) key = old.to.find((o) => o.phone === phone)?.key || "";
    if (!key) continue;
    to.push({ phone, key, name: String(r?.name ?? "").trim().slice(0, 40) });
  }
  const c = { on: !!input?.on && to.length > 0, to };
  await db.setJSON(KEY, c);
  return c;
}

async function sendOne(r, text) {
  const url = "https://api.callmebot.com/whatsapp.php?phone=" + encodeURIComponent("+" + r.phone) +
    "&text=" + encodeURIComponent(text) + "&apikey=" + encodeURIComponent(r.key) + "&source=givani";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    const body = (await res.text()).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
    const ok = res.ok && !/error|invalid|not\s+(found|valid|activated)|wrong|paused|blocked/i.test(body);
    return { phone: r.phone, ok, info: body };
  } catch (e) {
    return { phone: r.phone, ok: false, info: e.name === "AbortError" ? "zaman aşımı" : String(e.message || e).slice(0, 120) };
  } finally { clearTimeout(timer); }
}

// Tüm alıcılara gönderir; hiçbir hata randevu kaydını bozmaz
async function whatsapp(text, { force = false } = {}) {
  try {
    const c = await load();
    if ((!c.on && !force) || !c.to.length) return [];
    return await Promise.all(c.to.map((r) => sendOne(r, text)));
  } catch { return []; }
}

const TYPES = { deneme: "Gelinlik Deneme", prova: "Özel Dikim Prova" };
const LANGS = { tr: "Türkçe", en: "İngilizce", ar: "Arapça", fr: "Fransızca", de: "Almanca", ru: "Rusça" };

function bookingText(b, site) {
  let dateStr = b.date;
  try {
    dateStr = new Date(b.date + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" });
  } catch {}
  // Türkiye numaralarını uluslararası biçime çevir (0532… → 90532…, 532… → 90532…)
  let tel = digits(b.phone);
  if (/^0\d{10}$/.test(tel)) tel = "9" + tel;
  else if (/^5\d{9}$/.test(tel)) tel = "90" + tel;
  const lines = [
    "*Yeni randevu — Givani Bridal*",
    "",
    "Tür: " + (TYPES[b.type] || b.type),
    "Tarih: " + dateStr,
    "Saat: " + b.time,
    "Ad Soyad: " + b.name,
    "Telefon: " + b.phone
  ];
  if (b.model) lines.push("Model: " + b.model);
  if (b.lang && b.lang !== "tr") lines.push("Site dili: " + (LANGS[b.lang] || b.lang));
  if (tel.length >= 10) lines.push("", "Gelinle WhatsApp'tan yazışmak için: https://wa.me/" + tel);
  if (site) lines.push("Yönetim paneli: " + site + "/admin#bookings");
  return lines.join("\n");
}

module.exports = { load, publicView, save, whatsapp, bookingText, MAX_TO };
