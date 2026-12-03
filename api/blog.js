// /blog ve /blog/<yazı> — arama motorlarının okuyabildiği, sunucuda hazırlanan blog sayfaları.
const U = require("./_lib/util");

const SITE = "https://givanibridal.com";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rich = (s) => String(s || "").split(/\n{2,}/).map((blk) => {
  const lines = blk.split("\n");
  let out = "";
  if (/^##\s+/.test(lines[0])) out += `<h2>${esc(lines.shift().replace(/^##\s+/, ""))}</h2>`;
  if (lines.length) out += `<p>${lines.map(esc).join("<br>")}</p>`;
  return out;
}).join("\n");
const fmtDate = (d) => { try { return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T12:00:00")); } catch { return d; } };
const cover = (p, cls) => p.image
  ? `<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">`
  : `<div class="${cls} bl-ph" aria-hidden="true"><img src="/assets/brand/givani-white.png" alt=""></div>`;

const page = ({ title, desc, url, body, ld, img }) => `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${img && /^\//.test(img) ? SITE + img : SITE + "/assets/defile/01.jpg"}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600&family=Questrial&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/about.css">
  <link rel="stylesheet" href="/css/blog.css">
  ${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body class="about-page">
  <header class="ap-head">
    <a class="ap-back" href="/#blog" data-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4.5M10.5 5.5L4 12l6.5 6.5"/></svg><span>Geri dön</span></a>
    <a href="/" class="ap-logo" aria-label="Givani Bridal"><img src="/assets/brand/givani-black.png" alt="Givani" width="499" height="221"></a>
    <nav class="ap-nav"><a href="/blog">Blog</a><a href="/hakkimizda">Hakkımızda</a><a href="/#randevu">Randevu Al</a></nav>
  </header>
  ${body}
  <script>
// Siteden gelindiyse tarayıcının geri adımıyla dönülür; sayfa kaldığınız yerden açılır
document.addEventListener("click", function (e) {
  var a = e.target.closest("[data-back]"); if (!a) return;
  try { if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); } } catch (err) {}
});
</script>
</body>
</html>`;

module.exports = async (req, res) => {
  const q = U.query(req);
  let c;
  try { c = await U.loadContent(); } catch { c = { blog: U.DEFAULT_BLOG }; }
  const posts = (c.blog || []).filter((p) => p.visible !== false).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  // Vercel yönlendirmesinde slug sorgu parametresinden ya da orijinal adresten okunur
  const fromPath = (/\/blog\/([a-z0-9-]+)/.exec(String(req.url || "")) || [])[1];
  const slug = String((req.query && req.query.slug) || q.slug || fromPath || "").replace(/[^a-z0-9-]/g, "");
  let html, status = 200;

  if (slug) {
    const p = posts.find((x) => x.slug === slug);
    if (!p) {
      status = 404;
      html = page({ title: "Yazı bulunamadı — Givani Bridal", desc: "", url: SITE + "/blog", body: `<main class="bl"><div class="bl__wrap"><h1 class="bl__h1">Yazı bulunamadı</h1><p><a href="/blog">Tüm yazılar</a></p></div></main>` });
    } else {
      const url = `${SITE}/blog/${p.slug}`;
      const others = posts.filter((x) => x.slug !== p.slug).slice(0, 3);
      html = page({
        title: `${p.title} — Givani Bridal Blog`, desc: p.excerpt || p.title, url, img: p.image,
        ld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.excerpt, datePublished: p.date, inLanguage: p.lang, mainEntityOfPage: url, author: { "@type": "Organization", name: "Givani Bridal" }, publisher: { "@type": "Organization", name: "Givani Bridal", logo: { "@type": "ImageObject", url: SITE + "/assets/brand/givani-black.png" } }, image: p.image ? SITE + p.image : undefined },
        body: `<main class="bl">
    <article class="bl__wrap bl-post">
      <time class="bl__date" datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time>
      <h1 class="bl__h1">${esc(p.title)}</h1>
      ${p.excerpt ? `<p class="bl__lead">${esc(p.excerpt)}</p>` : ""}
      ${p.image ? cover(p, "bl-post__cover") : ""}
      <div class="bl-post__body">${rich(p.body)}</div>
      <div class="bl-post__cta"><a class="btn" href="/#randevu">Randevu Al</a><a class="btn btn--outline" href="/#koleksiyon">Koleksiyonu Gör</a></div>
    </article>
    ${others.length ? `<section class="bl__wrap bl-more"><h2>Diğer yazılar</h2><div class="bl-grid">${others.map((x) => `<a class="bl-card" href="/blog/${esc(x.slug)}">${cover(x, "bl-card__img")}<time>${esc(fmtDate(x.date))}</time><h3>${esc(x.title)}</h3></a>`).join("")}</div></section>` : ""}
  </main>`
      });
    }
  } else {
    html = page({
      title: "Blog — Gelinlik modelleri, moda ve gelin rehberi | Givani Bridal",
      desc: "Gelinlik modelleri, vücut tipine göre gelinlik seçimi, gelinlik modası ve gelin hazırlıkları üzerine Givani Bridal yazıları.",
      url: SITE + "/blog",
      ld: { "@context": "https://schema.org", "@type": "Blog", name: "Givani Bridal Blog", url: SITE + "/blog", blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}/blog/${p.slug}`, datePublished: p.date })) },
      body: `<main class="bl"><div class="bl__wrap">
    <h1 class="bl__h1">Blog</h1>
    <p class="bl__lead">Gelinlik modelleri, moda ve hayalinizdeki gelinliğe giden yol üzerine yazılar.</p>
    <div class="bl-grid">${posts.map((p) => `<a class="bl-card" href="/blog/${esc(p.slug)}">${cover(p, "bl-card__img")}<time>${esc(fmtDate(p.date))}</time><h2>${esc(p.title)}</h2><p>${esc(p.excerpt)}</p><span class="bl-card__more">Devamını oku →</span></a>`).join("")}</div>
  </div></main>`
    });
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
  res.end(html);
};
