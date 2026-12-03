// /sitemap.xml — blog yazıları dahil, her istekte güncel site haritası
const U = require("./_lib/util");
const SITE = "https://givanibridal.com";
module.exports = async (req, res) => {
  let blog = U.DEFAULT_BLOG;
  try { blog = (await U.loadContent()).blog || blog; } catch {}
  const urls = [
    { loc: SITE + "/", freq: "weekly", pri: "1.0" },
    { loc: SITE + "/hakkimizda", freq: "monthly", pri: "0.8" },
    { loc: SITE + "/blog", freq: "weekly", pri: "0.8" },
    ...blog.filter((p) => p.visible !== false).map((p) => ({ loc: `${SITE}/blog/${p.slug}`, freq: "monthly", pri: "0.7", mod: p.date }))
  ];
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600");
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ""}<changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`).join("\n")}
</urlset>`);
};
