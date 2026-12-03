// /hakkimizda — arama motorlarının okuyabildiği, sunucuda hazırlanan "Hakkımızda" sayfası.
// İçerik, yönetim panelindeki "Hakkımızda" sayfasından gelir (yoksa js/about.js varsayılanları).
const U = require("./_lib/util");

const SITE = "https://givanibridal.com";
const UI = {
  tr: { home: "Ana Sayfa", book: "Randevu Al", faq: "Sık Sorulan Sorular", contact: "İletişim", hours: "Çalışma saatleri", weekdays: "Pazartesi – Cumartesi", sunday: "Pazar", closed: "Kapalı", wa: "WhatsApp ile yazın", desc: "Givani Bridal — İstanbul Fatih'te tasarım gelinlik ve özel dikim gelinlik atölyesi." },
  en: { home: "Home", book: "Book a Fitting", faq: "Frequently Asked Questions", contact: "Contact", hours: "Opening hours", weekdays: "Monday – Saturday", sunday: "Sunday", closed: "Closed", wa: "Message us on WhatsApp", desc: "Givani Bridal — designer and made-to-measure wedding dress atelier in Fatih, Istanbul." },
  ar: { home: "الرئيسية", book: "احجزي موعدًا", faq: "الأسئلة الشائعة", contact: "التواصل", hours: "ساعات العمل", weekdays: "الاثنين – السبت", sunday: "الأحد", closed: "مغلق", wa: "راسلينا على واتساب", desc: "جيفاني برايدال — مشغل فساتين زفاف وتفصيل حسب الطلب في الفاتح، إسطنبول." },
  fr: { home: "Accueil", book: "Prendre rendez-vous", faq: "Questions fréquentes", contact: "Contact", hours: "Horaires", weekdays: "Lundi – Samedi", sunday: "Dimanche", closed: "Fermé", wa: "Écrivez-nous sur WhatsApp", desc: "Givani Bridal — atelier de robes de mariée de créatrice et sur mesure à Fatih, Istanbul." },
  de: { home: "Startseite", book: "Termin buchen", faq: "Häufige Fragen", contact: "Kontakt", hours: "Öffnungszeiten", weekdays: "Montag – Samstag", sunday: "Sonntag", closed: "Geschlossen", wa: "Schreiben Sie uns auf WhatsApp", desc: "Givani Bridal — Atelier für Designer-Brautkleider und Maßanfertigung in Fatih, Istanbul." },
  ru: { home: "Главная", book: "Записаться", faq: "Частые вопросы", contact: "Контакты", hours: "Часы работы", weekdays: "Понедельник – Суббота", sunday: "Воскресенье", closed: "Выходной", wa: "Напишите нам в WhatsApp", desc: "Givani Bridal — ателье дизайнерских свадебных платьев и индивидуального пошива в Фатихе, Стамбул." }
};

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const para = (s) => String(s || "").split(/\n{2,}/).map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("");
const jsonLd = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

module.exports = async (req, res) => {
  const q = U.query(req);
  const ql = (req.query && req.query.lang) || q.lang;
  const lang = U.ABOUT_LANGS.includes(ql) ? ql : "tr";
  let c;
  try { c = await U.loadContent(); } catch { c = { settings: U.DEFAULT_SETTINGS, about: U.DEFAULT_ABOUT }; }
  const S = c.settings, A = (c.about && c.about[lang]) || U.DEFAULT_ABOUT[lang], L = UI[lang];
  const H = S.hours || {};
  const url = SITE + "/hakkimizda" + (lang === "tr" ? "" : "?lang=" + lang);
  const addr = String(S.address || "");
  const wa = "https://wa.me/" + String(S.whatsapp || "").replace(/\D/g, "");
  const desc = (A.lead || L.desc).slice(0, 160);

  const ld = [
    {
      "@context": "https://schema.org", "@type": "BridalShop", name: "Givani Bridal", url: SITE,
      image: SITE + "/assets/defile/01.jpg", telephone: S.phone, email: S.email,
      founder: { "@type": "Person", name: "Nimet Öztürk" },
      address: { "@type": "PostalAddress", streetAddress: addr.split("\n").slice(0, 2).join(", "), addressLocality: "Fatih", addressRegion: "İstanbul", postalCode: (addr.match(/\b\d{5}\b/) || [""])[0], addressCountry: "TR" },
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: H.weekdayOpen, closes: H.weekdayClose },
        ...(H.sundayClosed ? [] : [{ "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: H.sundayOpen, closes: H.sundayClose }])
      ],
      sameAs: [S.instagram && "https://www.instagram.com/" + S.instagram, S.pinterest && "https://www.pinterest.com/" + S.pinterest].filter(Boolean)
    }
  ];
  if ((A.faq || []).length) ld.push({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: A.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }))
  });

  const alt = U.ABOUT_LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}/hakkimizda${l === "tr" ? "" : "?lang=" + l}">`).join("\n  ");
  const html = `<!DOCTYPE html>
<html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(A.title)} — Givani Bridal | ${esc(L.desc.split("—")[1] ? L.desc.split("—")[1].trim().replace(/\.$/, "") : "")}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  ${alt}
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(A.title)} — Givani Bridal">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/defile/01.jpg">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600&family=Questrial&family=Noto+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/about.css">
  <script type="application/ld+json">${jsonLd(ld)}</script>
</head>
<body class="about-page">
  <header class="ap-head">
    <a class="ap-back" href="/" data-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4.5M10.5 5.5L4 12l6.5 6.5"/></svg><span>Geri dön</span></a>
    <a href="/" class="ap-logo" aria-label="Givani Bridal"><img src="/assets/brand/givani-black.png" alt="Givani" width="499" height="221"></a>
  </header>
  <main class="about">
    <article class="about__article">
      <h1 class="about__title">${esc(A.title)}</h1>
      <div class="about__lead">${para(A.lead)}</div>
      ${(A.sections || []).map((s) => `<section class="about__sec">${s.h ? `<h2>${esc(s.h)}</h2>` : ""}${para(s.p)}</section>`).join("\n      ")}
      ${(A.faq || []).length ? `<section class="about__faq"><h2>${esc(L.faq)}</h2>${A.faq.map((f) => `<details><summary>${esc(f.q)}</summary>${para(f.a)}</details>`).join("")}</section>` : ""}
      <section class="about__contact">
        <h2>${esc(L.contact)}</h2>
        <div class="about__cgrid">
          <address>${addr.split("\n").map(esc).join("<br>")}</address>
          <div><a href="tel:${esc(String(S.phone || "").replace(/\s/g, ""))}">${esc(S.phone)}</a><br><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></div>
          <div><strong>${esc(L.hours)}</strong><br>${esc(L.weekdays)}: ${esc(H.weekdayOpen)}–${esc(H.weekdayClose)}<br>${esc(L.sunday)}: ${H.sundayClosed ? esc(L.closed) : esc(H.sundayOpen) + "–" + esc(H.sundayClose)}</div>
        </div>
        <div class="about__cta"><a class="btn" href="/#randevu">${esc(L.book)}</a><a class="btn btn--outline" href="${esc(wa)}" target="_blank" rel="noopener">${esc(L.wa)}</a></div>
      </section>
    </article>
  </main>
  <script>
// Siteden gelindiyse tarayıcının geri adımıyla dönülür; sayfa kaldığınız yerden açılır
document.addEventListener("click", function (e) {
  var a = e.target.closest("[data-back]"); if (!a) return;
  try { if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); } } catch (err) {}
});
</script>
</body>
</html>`;
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
  res.end(html);
};
