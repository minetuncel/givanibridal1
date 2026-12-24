// Yönetim paneli uç noktaları (oturum gerektirir)
const db = require("./_lib/redis");
const U = require("./_lib/util");
const notify = require("./_lib/notify");

const CATS = ["prenses", "balik", "akesim", "sade"];
const GOWNS = ["g-ball", "g-mermaid", "g-aline", "g-sheath", "g-sleeve", "g-off"];
const imgUrl = (v) => (typeof v === "string" && (/^\/api\/img\?id=[\w-]{6,40}$/.test(v) || /^\/assets\/[\w\/-]{1,80}\.(jpe?g|png|webp)$/.test(v)) ? v : null);
const time = (v, d) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d);

function cleanSettings(s = {}) {
  const D = U.DEFAULT_SETTINGS;
  const h = s.hours || {};
  return {
    whatsapp: U.str(s.whatsapp, 20).replace(/\D/g, "") || D.whatsapp,
    phone: U.str(s.phone, 30),
    email: U.str(s.email, 120),
    address: U.text(s.address, 300),
    instagram: U.str(s.instagram, 60).replace(/^@/, ""),
    pinterest: U.str(s.pinterest, 60).replace(/^@/, "").replace(/[^\w.-]/g, ""),
    mapsQuery: U.str(s.mapsQuery, 200) || D.mapsQuery,
    googleReviewsUrl: /^https:\/\//.test(s.googleReviewsUrl || "") ? U.str(s.googleReviewsUrl, 300) : "",
    hours: {
      weekdayOpen: time(h.weekdayOpen, D.hours.weekdayOpen),
      weekdayClose: time(h.weekdayClose, D.hours.weekdayClose),
      sundayOpen: time(h.sundayOpen, D.hours.sundayOpen),
      sundayClose: time(h.sundayClose, D.hours.sundayClose),
      sundayClosed: Boolean(h.sundayClosed),
      step: [15, 30, 45, 60, 90, 120].includes(Number(h.step)) ? Number(h.step) : 30
    }
  };
}

// Hakkımızda: dil başına başlık, giriş, bölümler ve sık sorulan sorular
function cleanAboutLang(a) {
  if (!a || typeof a !== "object") return null;
  const t = (v, n) => U.text(v, n);
  const out = {
    title: U.str(a.title, 80),
    lead: t(a.lead, 1200),
    sections: (Array.isArray(a.sections) ? a.sections : []).slice(0, 12).map((x) => ({ h: U.str(x && x.h, 120), p: t(x && x.p, 2500) })).filter((x) => x.h || x.p),
    faq: (Array.isArray(a.faq) ? a.faq : []).slice(0, 20).map((x) => ({ q: U.str(x && x.q, 200), a: t(x && x.a, 1500) })).filter((x) => x.q && x.a)
  };
  return out.title ? out : null;
}

// KVKK metni ve hizmet açıklamaları
function cleanText(kind, a) {
  if (kind === "kvkk") {
    const v = { title: U.str(a && a.title, 120), body: U.text(a && a.body, 20000) };
    return v.title && v.body ? v : null;
  }
  if (kind === "svc") {
    if (!Array.isArray(a)) return null;
    const v = a.slice(0, 12).map((x, i) => ({ key: U.str(x && x.key, 30) || "s" + i, title: U.str(x && x.title, 80), text: U.text(x && x.text, 3000) })).filter((x) => x.title);
    return v.length ? v : null;
  }
  return null;
}

// Blog yazıları
const slugify = (s) => String(s || "").toLocaleLowerCase("tr")
  .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
function cleanBlog(list) {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  return list.slice(0, 200).map((p, i) => {
    let slug = slugify(p.slug || p.title) || "yazi-" + (i + 1);
    while (seen.has(slug)) slug += "-2";
    seen.add(slug);
    return {
      id: U.str(p.id, 30) || "b" + Date.now().toString(36) + i,
      slug,
      lang: U.ABOUT_LANGS.includes(p.lang) ? p.lang : "tr",
      date: /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : new Date().toISOString().slice(0, 10),
      gown: GOWNS.includes(p.gown) ? p.gown : "g-aline",
      image: imgUrl(p.image),
      visible: p.visible !== false,
      title: U.str(p.title, 160),
      excerpt: U.text(p.excerpt, 400),
      body: U.text(p.body, 30000)
    };
  }).filter((p) => p.title);
}

// Her model için en fazla 5 fotoğraf; ilk fotoğraf kapak (image) olarak da tutulur
function prodMedia(p) {
  const imgs = [...new Set([...(Array.isArray(p.images) ? p.images : []), p.image].map(imgUrl).filter(Boolean))].slice(0, 5);
  return { images: imgs, image: imgs[0] || null };
}

function cleanProducts(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(0, 300).map((p, i) => ({
    id: U.str(p.id, 30) || "p" + Date.now().toString(36) + i,
    name: U.str(p.name, 80),
    cat: CATS.includes(p.cat) ? p.cat : "sade",
    price: p.price === "" || p.price == null || isNaN(Number(p.price)) ? null : Math.max(0, Math.round(Number(p.price))),
    gown: GOWNS.includes(p.gown) ? p.gown : "g-aline",
    ...prodMedia(p),
    desc: U.text(p.desc, 2000),
    fabric: U.str(p.fabric, 80), neckline: U.str(p.neckline, 80), sleeve: U.str(p.sleeve, 80),
    back: U.str(p.back, 80), train: U.str(p.train, 80), color: U.str(p.color, 80),
    highlights: (Array.isArray(p.highlights) ? p.highlights : []).map((h) => U.str(h, 140)).filter(Boolean).slice(0, 8),
    visible: p.visible !== false
  }));
}

function cleanShow(s = {}) {
  const y = Number(s.year);
  return {
    year: y >= 2000 && y <= 2100 ? y : new Date().getFullYear(),
    video: typeof s.video === "string" && /^\/assets\/[\w\/-]{1,80}\.(mp4|webm)$/.test(s.video) ? s.video : null,
    poster: imgUrl(s.poster),
    cover: imgUrl(s.cover) || U.DEFAULT_SHOW.cover,
    images: (Array.isArray(s.images) ? s.images : []).slice(0, 200)
      .map((im) => ({ src: imgUrl(im.src), alt: U.str(im.alt, 120) }))
      .filter((im) => im.src)
  };
}

// Givani Gelinleri: müşterilerden gelen düğün çekimleri
function cleanBrides(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(0, 300)
    .map((im) => ({ src: imgUrl(im && im.src), alt: U.str(im && im.alt, 120) }))
    .filter((im) => im.src);
}

function cleanReviews(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(0, 100).map((r, i) => ({
    id: U.str(r.id, 30) || "r" + Date.now().toString(36) + i,
    name: U.str(r.name, 80),
    rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))),
    date: U.str(r.date, 40),
    text: U.text(r.text, 1500)
  })).filter((r) => r.name && r.text);
}

const dates = (n) => {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(U.day(new Date(Date.now() - i * 86400000)));
  return out;
};

async function stats(n) {
  const ds = dates(n);
  const cmds = [];
  ds.forEach((d) => {
    cmds.push(["GET", "gv:pv:" + d], ["PFCOUNT", "gv:uv:" + d], ["HGETALL", "gv:ev:" + d], ["HGETALL", "gv:dev:" + d],
      ["HGETALL", "gv:lang:" + d], ["HGETALL", "gv:ref:" + d], ["HGETALL", "gv:pe:" + d], ["HGETALL", "gv:sq:" + d]);
  });
  const now = Date.now();
  cmds.push(["PFCOUNT", ...ds.map((d) => "gv:uv:" + d)], ["PFCOUNT", "gv:uv:all"],
    ["ZREMRANGEBYSCORE", "gv:live", 0, now - 5 * 60 * 1000], ["ZCARD", "gv:live"],
    ["HVALS", "gv:bookings"], ["HVALS", "gv:messages"], ["HVALS", "gv:jobs"]);
  const r = await db.pipe(cmds);

  const add = (acc, obj) => { for (const [k, v] of Object.entries(obj)) acc[k] = (acc[k] || 0) + Number(v); };
  const series = [], events = {}, devices = {}, langs = {}, refs = {}, prod = {}, searches = {};
  ds.forEach((d, i) => {
    const o = i * 8;
    series.push({ date: d, pv: Number(r[o]) || 0, uv: Number(r[o + 1]) || 0 });
    add(events, db.hashToObj(r[o + 2]));
    add(devices, db.hashToObj(r[o + 3]));
    add(langs, db.hashToObj(r[o + 4]));
    add(refs, db.hashToObj(r[o + 5]));
    add(prod, db.hashToObj(r[o + 6]));
    add(searches, db.hashToObj(r[o + 7]));
  });
  const base = ds.length * 8;
  const parseAll = (arr) => (arr || []).map((v) => { try { return JSON.parse(v); } catch { return null; } }).filter(Boolean);
  const bookings = parseAll(r[base + 4]);
  const messages = parseAll(r[base + 5]);

  const products = {};
  for (const [k, v] of Object.entries(prod)) {
    const [ev, id] = k.split("|");
    (products[id] = products[id] || {})[ev] = v;
  }
  const today = series[series.length - 1];
  return {
    days: n,
    series,
    totals: { pv: series.reduce((s, x) => s + x.pv, 0), uv: Number(r[base]) || 0, uvAll: Number(r[base + 1]) || 0 },
    today,
    live: Number(r[base + 3]) || 0,
    events, devices, langs, refs, products,
    searches: Object.entries(searches).sort((a, b) => b[1] - a[1]).slice(0, 15),
    newBookings: bookings.filter((b) => b.status === "new").length,
    unread: messages.filter((m) => !m.read).length,
    newJobs: parseAll(r[base + 6]).filter((j) => j.status === "new").length
  };
}

module.exports = async (req, res) => {
  const q = U.query(req);
  const a = q.a;
  try {
    if (!db.configured()) return U.send(res, 503, { ok: false, reason: "db" });
    // Basit CSRF koruması: panel her isteğe bu başlığı ekler
    if (req.headers["x-gv"] !== "1") return U.send(res, 403, { ok: false });

    // ---------- Giriş ----------
    if (a === "login" && req.method === "POST") {
      const ipKey = "gv:rl:login:" + U.ip(req);
      if (!(await U.rateLimit(ipKey, 10, 900))) return U.send(res, 429, { ok: false, reason: "rate" });
      const b = await U.body(req);
      const admin = await U.checkPassword(b.user || "", b.pw || "");
      if (!admin) return U.send(res, 401, { ok: false, reason: "invalid" });
      await U.createSession(res, admin.user);
      return U.send(res, 200, { ok: true, user: admin.user, mustChange: Boolean(admin.mustChange) });
    }

    const user = await U.requireAdmin(req);
    if (!user) return U.send(res, 401, { ok: false, reason: "auth" });

    if (a === "me") {
      const ad = await U.getAdmin();
      return U.send(res, 200, { ok: true, user: ad.user, mustChange: Boolean(ad.mustChange) });
    }
    if (a === "logout") { await U.destroySession(req, res); return U.send(res, 200, { ok: true }); }

    if (a === "password" && req.method === "POST") {
      const b = await U.body(req);
      const ad = await U.getAdmin();
      if (!(await U.checkPassword(ad.user, b.current || ""))) return U.send(res, 400, { ok: false, reason: "current" });
      const newUser = U.str(b.user || ad.user, 40);
      if (!/^[\w.@-]{3,40}$/.test(newUser)) return U.send(res, 400, { ok: false, reason: "user" });
      if (String(b.pw || "").length < 8) return U.send(res, 400, { ok: false, reason: "short" });
      await U.setPassword(newUser, b.pw);
      return U.send(res, 200, { ok: true, user: newUser });
    }

    // ---------- İstatistik ----------
    if (a === "stats") {
      const n = [1, 7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 7;
      return U.send(res, 200, { ok: true, ...(await stats(n)) });
    }

    // ---------- Randevular & mesajlar ----------
    const listHash = async (key) => {
      const vals = (await db.cmd("HVALS", key)) || [];
      return vals.map((v) => { try { return JSON.parse(v); } catch { return null; } })
        .filter(Boolean).sort((x, y) => (y.createdAt || "").localeCompare(x.createdAt || ""));
    };
    if (a === "bookings") return U.send(res, 200, { ok: true, items: await listHash("gv:bookings") });
    if (a === "messages") return U.send(res, 200, { ok: true, items: await listHash("gv:messages") });
    if (a === "jobs") return U.send(res, 200, { ok: true, items: await listHash("gv:jobs") });
    // Özgeçmiş dosyası (yalnızca giriş yapmış yönetici)
    if (a === "cv") {
      const id = U.str(q.id, 40);
      const v = await db.getJSON("gv:cv:" + id, null);
      if (!v) return U.send(res, 404, { ok: false });
      return U.send(res, 200, { ok: true, m: v.m, d: v.d });
    }
    if (a === "job" && req.method === "POST") {
      const b = await U.body(req);
      const id = U.str(b.id, 40);
      const cur = await db.cmd("HGET", "gv:jobs", id);
      if (!cur) return U.send(res, 404, { ok: false });
      if (b.delete) { await db.pipe([["HDEL", "gv:jobs", id], ["DEL", "gv:cv:" + id]]); return U.send(res, 200, { ok: true }); }
      const item = JSON.parse(cur);
      if (["new", "review", "interview", "rejected", "hired"].includes(b.status)) item.status = b.status;
      if (typeof b.note === "string") item.note = U.text(b.note, 500);
      await db.cmd("HSET", "gv:jobs", id, JSON.stringify(item));
      return U.send(res, 200, { ok: true, item });
    }

    if ((a === "booking" || a === "message") && req.method === "POST") {
      const b = await U.body(req);
      const key = a === "booking" ? "gv:bookings" : "gv:messages";
      const id = U.str(b.id, 40);
      const cur = await db.cmd("HGET", key, id);
      if (!cur) return U.send(res, 404, { ok: false });
      if (b.delete) { await db.cmd("HDEL", key, id); return U.send(res, 200, { ok: true }); }
      const item = JSON.parse(cur);
      if (a === "booking" && ["new", "confirmed", "done", "cancelled"].includes(b.status)) item.status = b.status;
      if (a === "booking" && typeof b.note === "string") item.note = U.text(b.note, 500);
      if (a === "message" && typeof b.read === "boolean") item.read = b.read;
      await db.cmd("HSET", key, id, JSON.stringify(item));
      return U.send(res, 200, { ok: true, item });
    }

    // ---------- İçerik ----------
    // ---------- WhatsApp bildirimleri ----------
    if (a === "notify" && req.method !== "POST") return U.send(res, 200, { ok: true, ...(await notify.publicView()) });
    if (a === "notify" && req.method === "POST") { await notify.save(await U.body(req)); return U.send(res, 200, { ok: true, ...(await notify.publicView()) }); }
    if (a === "notify_test" && req.method === "POST") {
      const sample = { type: "deneme", name: "Deneme Gelin", phone: "05xx xxx xx xx", date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10), time: "14:00", model: "Örnek model", lang: "tr" };
      const results = await notify.whatsapp("(Test mesajı)\n\n" + notify.bookingText(sample, "https://givanibridal.com"), { force: true });
      return U.send(res, 200, { ok: results.length > 0 && results.every((r) => r.ok), results });
    }
    if (a === "content") return U.send(res, 200, { ok: true, ...(await U.loadContent()) });

    if (a === "save" && req.method === "POST") {
      const b = await U.body(req);
      if (b.settings) await db.setJSON("gv:settings", cleanSettings(b.settings));
      if (b.products) { const p = cleanProducts(b.products); if (p) await db.setJSON("gv:products", p); }
      if (b.show) await db.setJSON("gv:show", cleanShow(b.show));
      if (b.reviews) { const r = cleanReviews(b.reviews); if (r) await db.setJSON("gv:reviews", r); }
      if (b.brides) { const br = cleanBrides(b.brides); if (br) await db.setJSON("gv:brides", br); }
      if (b.blog) { const bl = cleanBlog(b.blog); if (bl) await db.setJSON("gv:blog", bl); }
      if (b.texts && ["kvkk", "svc"].includes(b.texts.kind) && U.ABOUT_LANGS.includes(b.texts.lang)) {
        const cur = (await db.getJSON("gv:texts", {})) || {};
        const k = b.texts.kind;
        cur[k] = cur[k] || {};
        if (b.texts.reset) delete cur[k][b.texts.lang];
        else { const v = cleanText(k, b.texts.data); if (v) cur[k][b.texts.lang] = v; }
        await db.setJSON("gv:texts", cur);
      }
      if (b.about && U.ABOUT_LANGS.includes(b.about.lang)) {
        const cur = (await db.getJSON("gv:about", {})) || {};
        if (b.about.reset) delete cur[b.about.lang];
        else { const v = cleanAboutLang(b.about.data); if (v) cur[b.about.lang] = v; }
        await db.setJSON("gv:about", cur);
      }
      return U.send(res, 200, { ok: true, ...(await U.loadContent()) });
    }

    // ---------- Görseller ----------
    if (a === "upload" && req.method === "POST") {
      const b = await U.body(req);
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(b.data || "");
      if (!m) return U.send(res, 400, { ok: false, reason: "format" });
      if (m[2].length > 4.2 * 1024 * 1024) return U.send(res, 413, { ok: false, reason: "size" });
      const id = U.uid(12);
      await db.setJSON("gv:img:" + id, { m: m[1], d: m[2] });
      return U.send(res, 200, { ok: true, id, url: "/api/img?id=" + id });
    }
    if (a === "img_delete" && req.method === "POST") {
      const b = await U.body(req);
      const id = (/id=([\w-]{6,40})/.exec(b.url || "") || [])[1];
      if (id) await db.cmd("DEL", "gv:img:" + id);
      return U.send(res, 200, { ok: true });
    }

    return U.send(res, 404, { ok: false });
  } catch (e) {
    console.error(e);
    return U.send(res, 500, { ok: false, reason: "error" });
  }
};
