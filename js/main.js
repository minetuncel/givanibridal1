// Givani Bridal — etkileşimler
{
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // Sayfa yenilenince (F5 / yenile) her zaman en baştan başlar
  const NAV_TYPE = (() => { try { return performance.getEntriesByType("navigation")[0]?.type || ""; } catch { return ""; } })();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (NAV_TYPE === "reload") {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    scrollTo({ top: 0, behavior: "instant" });
    addEventListener("load", () => scrollTo({ top: 0, behavior: "instant" }));
  }

  // İçerik: önce dosyadaki yedek veriler, sonra yönetim panelinden gelen güncel veriler
  let PRODUCTS = (window.GIVANI_PRODUCTS || []).map((p) => ({ ...p, id: String(p.id) }));
  let SHOW = window.GIVANI_SHOW || { year: new Date().getFullYear(), images: [] };
  let IMGS = (SHOW.images || []).filter((im) => im && im.src);
  let REVIEWS = [];
  let BRIDES = [];
  let ABOUT = window.GIVANI_ABOUT || {};
  let TEXTS = window.GIVANI_TEXTS || { kvkk: {}, svc: {} };
  let BLOG = window.GIVANI_BLOG || [];
  let SETTINGS = {
    whatsapp: "905309518934",
    phone: "0530 951 89 34",
    email: "info@givanibridal.com",
    address: "Atikali Mah. Fevzipaşa Cad.\nEski Altay Sk. No:3 D:A\n34087 Fatih / İstanbul",
    instagram: "givanibridal",
    pinterest: "givanibridal",
    mapsQuery: "Givani Bridal, Eski Altay Sk. No:3, Fatih, İstanbul",
    googleReviewsUrl: "https://share.google/dOHkbhQ2nWm1ZBZy6",
    hours: { weekdayOpen: "10:00", weekdayClose: "19:00", sundayOpen: "12:00", sundayClose: "17:00", sundayClosed: false, step: 30 }
  };
  const CATS = window.GIVANI_CATEGORIES || [];
  const I18N = window.GIVANI_I18N;
  const byId = (id) => PRODUCTS.find((p) => p.id === String(id));

  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  // ================= ZİYARET TAKİBİ =================
  // Kişisel veri tutulmaz: tarayıcıya rastgele, anonim bir kimlik yazılır.
  let vid = store.get("gv_vid", null);
  if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("gv_vid", vid); }
  const device = () => (/iPad|Tablet/i.test(navigator.userAgent) || (matchMedia("(pointer:coarse)").matches && innerWidth >= 768) ? "tablet" : matchMedia("(pointer:coarse)").matches ? "mobile" : "desktop");
  const track = (t, extra = {}) => {
    try {
      const data = JSON.stringify({ t, v: vid, ...extra });
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/public?a=track", data))) {
        fetch("/api/public?a=track", { method: "POST", body: data, keepalive: true }).catch(() => {});
      }
    } catch {}
  };
  const ev = (e, extra = {}) => track("ev", { e, ...extra });

  // ================= DİL =================
  const LANGS = I18N.languages;
  const langOf = (code) => LANGS.find((l) => l.code === code);
  const detect = () => {
    const saved = store.get("gv_lang", null);
    if (langOf(saved)) return saved;
    const nav = (navigator.languages || [navigator.language || ""]).map((l) => l.slice(0, 2).toLowerCase());
    return nav.find(langOf) || I18N.defaultLang;
  };
  let lang = detect();

  const t = (key, vars = {}) => {
    const str = I18N.strings[lang]?.[key] ?? I18N.strings[I18N.defaultLang][key] ?? key;
    return str.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  };
  const locale = () => langOf(lang).locale;
  const catName = (k) => t("cat." + k);
  const prodName = (p) => p.name || t("product.unnamed");

  // ---------- Yardımcılar ----------
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => (typeof n === "number" ? "₺ " + n.toLocaleString("tr-TR") : "₺ —");
  const norm = (s) =>
    String(s).toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

  let favs = store.get("gv_fav", []).map(String);
  // Satış yapılmadığı için eski sepet ve adres kayıtları tarayıcıdan temizlenir
  try { localStorage.removeItem("gv_cart"); localStorage.removeItem("gv_addr"); } catch {}
  const cleanSaved = () => { favs = favs.filter(byId); };
  cleanSaved();

  const media = (p, cls = "", inner = "") =>
    `<div class="shot ${cls}">${
      p.image
        ? `<img src="${esc(p.image)}" alt="${esc(prodName(p))}" loading="lazy">`
        : `<svg preserveAspectRatio="xMidYMax meet" class="gown"><use href="#${esc(p.gown)}"/></svg>`
    }${inner}</div>`;

  // ---------- Bildirim ----------
  const toast = $("#toast");
  let toastT;
  const say = (msg) => {
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("is-on"), 1800);
  };

  // ================= ÜRÜNLER =================
  const grid = $("#productGrid");
  let filter = "all";

  // Modelin fotoğrafları (en fazla 5; ilk fotoğraf kapak)
  const pImgs = (p) => [...new Set([...(Array.isArray(p.images) ? p.images : []), p.image].filter(Boolean))].slice(0, 5);
  // Kart görseli: birden çok fotoğraf varsa kaydırılabilir şerit (bilgisayarda fareyle üzerinde gezinince döner)
  const cardMedia = (p, inner) => {
    const imgs = pImgs(p);
    if (imgs.length < 2) return media(p, "", inner);
    return `<div class="shot pcar" data-n="${imgs.length}">
      <div class="pcar__track">${imgs.map((src, i) => `<img src="${esc(src)}" alt="${esc(prodName(p))}${i ? " — " + (i + 1) : ""}" loading="lazy" draggable="false">`).join("")}</div>
      <div class="pcar__bars" aria-hidden="true">${imgs.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>
      ${inner}</div>`;
  };
  const cardHTML = (p) => `
    <article class="card" data-id="${esc(p.id)}">
      ${cardMedia(p, `
        <button class="fav${favs.includes(p.id) ? " is-active" : ""}" data-fav="${esc(p.id)}" aria-label="${esc(t("action.addFav"))}" aria-pressed="${favs.includes(p.id)}"><svg><use href="#i-heart"/></svg></button>
        <button class="card__add" data-bookmodel="${esc(p.id)}">${esc(t("action.book"))}</button>`)}
      <div class="card__info">
        <h3>${esc(prodName(p))}</h3>
      </div>
      <span class="card__cat">${esc(catName(p.cat))}</span>
    </article>`;

  // Ana sayfada yalnızca ilk sıra(lar) görünür; "Tümünü gör" ile hepsi açılır (sayfa kısa kalır)
  let gridOpen = false;
  const gridMoreSync = () => {
    const more = $("#gridMore");
    grid.classList.toggle("is-collapsed", !gridOpen);
    const hiddenSome = $$(".card", grid).some((c) => getComputedStyle(c).display === "none");
    more.hidden = gridOpen || !hiddenSome;   // üstte yalnızca "Tümünü gör"
    $("#gridLess").hidden = !gridOpen;       // açıkken "Daha az göster" listenin altında
  };
  const renderGrid = () => {
    const list = PRODUCTS.filter((p) => filter === "all" || p.cat === filter);
    grid.innerHTML = list.map(cardHTML).join("");
    $("#gridEmpty").hidden = list.length > 0;
    $$(".tab").forEach((tb) => tb.classList.toggle("is-active", tb.dataset.filter === filter));
    gridMoreSync();
  };
  $("#gridMore").addEventListener("click", () => { gridOpen = true; gridMoreSync(); ev("grid_all"); });
  $("#gridLess").addEventListener("click", () => {
    gridOpen = false; gridMoreSync();
    $("#yeni-sezon").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  addEventListener("resize", () => { clearTimeout(gridMoreSync.t); gridMoreSync.t = setTimeout(gridMoreSync, 150); });
  $$(".tab").forEach((tb) => tb.addEventListener("click", () => { filter = tb.dataset.filter; renderGrid(); }));
  $$(".cat").forEach((c) => c.addEventListener("click", () => { filter = c.dataset.go; renderGrid(); }));
  grid.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    const card = e.target.closest(".card");
    if (!card) return;
    ev("product_click", { p: card.dataset.id });
    openPD(card.dataset.id);
  });

  // ================= FAVORİ & SEPET =================
  const toggleFav = (id) => {
    const on = !favs.includes(id);
    favs = on ? [...favs, id] : favs.filter((f) => f !== id);
    store.set("gv_fav", favs);
    say(t(on ? "toast.favAdded" : "toast.favRemoved"));
    if (on) ev("fav_add", { p: id });
    refresh();
  };
  const rowHTML = (p, extra) => `
    <li class="row">
      ${media(p, "row__img")}
      <div class="row__info">
        <strong>${esc(prodName(p))}</strong>
        <span>${esc(catName(p.cat))}</span>
        ${extra}
      </div>
    </li>`;

  const renderFav = () => {
    $("#favList").innerHTML = favs.length
      ? favs.map((id) => rowHTML(byId(id), `<div class="row__actions">
            <button class="link" data-bookmodel="${esc(id)}">${esc(t("action.book"))}</button>
            <button class="link link--muted" data-fav="${esc(id)}">${esc(t("action.remove"))}</button></div>`)).join("")
      : `<li class="empty">${esc(t("fav.empty"))}</li>`;
  };

  const refresh = () => {
    $$('[data-count="fav"]').forEach((b) => { b.textContent = favs.length; b.classList.toggle("is-visible", favs.length > 0); });
    renderGrid();
    renderFav();
    if (pdId && !$("#panel-product").hidden) { const i = pdIndex; renderPD(); requestAnimationFrame(() => { pdGo(i, false); pdSync(); }); }
    if (!$("#search").hidden) runSearch();
  };

  // ================= KART FOTOĞRAF ŞERİDİ =================
  const pcarIdx = (tr) => Math.round(Math.abs(tr.scrollLeft) / Math.max(1, tr.clientWidth));
  const pcarBars = (car) => { const i = pcarIdx($(".pcar__track", car)); $$(".pcar__bars i", car).forEach((b, k) => b.classList.toggle("on", k === i)); };
  document.addEventListener("scroll", (e) => { const tr = e.target.closest?.(".pcar__track"); if (tr) pcarBars(tr.parentElement); }, true);
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    // Bilgisayar: fare fotoğrafın üzerinde sağa sola gezdikçe diğer fotoğraflar görünür (Trendyol gibi)
    document.addEventListener("mousemove", (e) => {
      const car = e.target.closest?.(".pcar"); if (!car) return;
      const r = car.getBoundingClientRect(), n = +car.dataset.n;
      let i = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n)));
      if (document.dir === "rtl") i = n - 1 - i;
      const tr = $(".pcar__track", car);
      if (pcarIdx(tr) !== i) { tr.scrollTo({ left: (document.dir === "rtl" ? -1 : 1) * i * tr.clientWidth, behavior: "instant" }); pcarBars(car); }
    });
    document.addEventListener("mouseout", (e) => {
      const car = e.target.closest?.(".pcar"); if (!car || car.contains(e.relatedTarget)) return;
      const tr = $(".pcar__track", car); tr.scrollTo({ left: 0, behavior: "instant" }); pcarBars(car);
    });
  }

  // ================= MODEL SAYFASI =================
  let pdId = null, pdIndex = 0;
  const pdWa = (p) => waLink() + "?text=" + encodeURIComponent(t("pd.askMsg", { name: prodName(p) }));
  function renderPD() {
    const p = PRODUCTS.find((x) => String(x.id) === String(pdId)); if (!p) return;
    const imgs = pImgs(p), n = imgs.length;
    const rows = [["pd.silhouette", catName(p.cat)], ...["fabric", "neckline", "sleeve", "back", "train", "color"].map((f) => ["pd." + f, p[f]])].filter(([, v]) => v);
    const similar = [...PRODUCTS.filter((x) => x.id !== p.id && x.cat === p.cat), ...PRODUCTS.filter((x) => x.id !== p.id && x.cat !== p.cat)].slice(0, 4);
    const isFav = favs.includes(String(p.id));
    $("#pdBody").innerHTML = `
      <div class="pd__top">
        <div class="pd__gallery">
          ${n > 1 ? `<div class="pd__thumbs">${imgs.map((src, i) => `<button type="button" class="pd__thumb${i === 0 ? " on" : ""}" data-pdthumb="${i}" aria-label="${esc(t("pd.photo", { i: i + 1, n }))}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
          <div class="pd__main">
            ${n ? `<div class="pd__track" id="pdTrack">${imgs.map((src, i) => `<button type="button" class="pd__slide" data-pdview="${i}"><img src="${esc(src)}" alt="${esc(prodName(p))} — ${esc(t("pd.photo", { i: i + 1, n }))}" ${i ? 'loading="lazy"' : ""} draggable="false"></button>`).join("")}</div>`
                : `<div class="shot pd__ph"><svg preserveAspectRatio="xMidYMax meet" class="gown"><use href="#${esc(p.gown)}"/></svg></div>`}
            ${n > 1 ? `<button type="button" class="pd__nav pd__prev" data-pdstep="-1" aria-label="${esc(t("show.prev"))}"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
            <button type="button" class="pd__nav pd__next" data-pdstep="1" aria-label="${esc(t("show.next"))}"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
            <div class="pd__dots" aria-hidden="true">${imgs.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>
            <span class="pd__count" id="pdCount">1 / ${n}</span>` : ""}
          </div>
        </div>
        <div class="pd__info">
          <p class="pd__cat">${esc(catName(p.cat))}</p>
          <h1 class="pd__name" id="pdTitle">${esc(prodName(p))}</h1>
          <div class="pd__actions">
            <button class="btn pd__book" data-bookmodel="${esc(p.id)}">${esc(t("action.book"))}</button>
            <button class="pd__fav fav${isFav ? " is-active" : ""}" data-fav="${esc(p.id)}" aria-pressed="${isFav}" aria-label="${esc(t("action.addFav"))}"><svg><use href="#i-heart"/></svg></button>
          </div>
          <a class="btn btn--outline pd__wa" href="${pdWa(p)}" target="_blank" rel="noopener" data-track="whatsapp_click"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-whatsapp"/></svg>${esc(t("pd.ask"))}</a>
          ${p.desc ? `<section class="pd__sec"><h2>${esc(t("pd.about"))}</h2><p>${esc(p.desc).replace(/\n/g, "<br>")}</p></section>` : ""}
          ${(p.highlights || []).length ? `<section class="pd__sec"><h2>${esc(t("pd.highlights"))}</h2><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>` : ""}
          <section class="pd__sec"><h2>${esc(t("pd.details"))}</h2><dl class="pd__dl">${rows.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>
          <section class="pd__sec pd__note"><h2>${esc(t("pd.atelier"))}</h2><p>${esc(t("pd.atelierText"))}</p></section>
        </div>
      </div>
      ${similar.length ? `<div class="pd__similar"><h2 class="pd__simtitle">${esc(t("pd.similar"))}</h2><div class="grid pd__simgrid">${similar.map(cardHTML).join("")}</div></div>` : ""}`;
    pdIndex = 0;
  }
  const pdGo = (i, smooth = true) => {
    const tr = $("#pdTrack"); if (!tr) return;
    const n = tr.children.length; i = Math.max(0, Math.min(n - 1, i));
    tr.scrollTo({ left: (document.dir === "rtl" ? -1 : 1) * i * tr.clientWidth, behavior: smooth ? "smooth" : "instant" });
  };
  const pdSync = () => {
    const tr = $("#pdTrack"); if (!tr) return;
    pdIndex = Math.round(Math.abs(tr.scrollLeft) / Math.max(1, tr.clientWidth));
    $$(".pd__thumb").forEach((b, k) => b.classList.toggle("on", k === pdIndex));
    $$(".pd__dots i").forEach((b, k) => b.classList.toggle("on", k === pdIndex));
    const c = $("#pdCount"); if (c) c.textContent = (pdIndex + 1) + " / " + tr.children.length;
    const pr = $(".pd__prev"), nx = $(".pd__next");
    if (pr) pr.disabled = pdIndex === 0; if (nx) nx.disabled = pdIndex === tr.children.length - 1;
  };
  function openPD(id) {
    pdId = id; renderPD();
    openLayer("product");
    $("#panel-product").scrollTop = 0;
    requestAnimationFrame(pdSync);
    ev("product_view", { p: id });
  }
  $("#pdBody").addEventListener("scroll", (e) => { if (e.target.id === "pdTrack") pdSync(); }, true);
  $("#pdBody").addEventListener("click", (e) => {
    const th = e.target.closest("[data-pdthumb]"); if (th) return pdGo(+th.dataset.pdthumb);
    const st = e.target.closest("[data-pdstep]"); if (st) return pdGo(pdIndex + (+st.dataset.pdstep) * (document.dir === "rtl" ? -1 : 1));
    const vw = e.target.closest("[data-pdview]");
    if (vw) {
      const p = PRODUCTS.find((x) => String(x.id) === String(pdId));
      const list = pImgs(p).map((src) => ({ src, alt: prodName(p) }));
      return openViewer(+vw.dataset.pdview, list, () => prodName(p), "product_photo");
    }
    if (e.target.closest("button, a")) return;
    const card = e.target.closest(".card");
    if (card) { openPD(card.dataset.id); }
  });

  // ================= TIKLAMALAR =================
  document.addEventListener("click", (e) => {
    const tr = e.target.closest("[data-track]");
    if (tr) ev(tr.dataset.track);
    const el = e.target.closest("button, a");
    if (!el) return;
    const d = el.dataset;
    if (d.fav) toggleFav(d.fav);
    else if (d.bookmodel) {
      // Model için randevu: randevu bölümüne gider, seçilen model randevuya eklenir
      bookModel = d.bookmodel;
      renderBookModel();
      openBook();
      ev("book_click", { p: d.bookmodel });
    }
    else if (d.open) { if (el.tagName === "A") e.preventDefault(); openLayer(d.open); }
    else if ("close" in d) closeAll();
    else if (d.setlang) setLang(d.setlang);
    else if (d.result) {
      closeAll();
      filter = "all"; gridOpen = true;
      renderGrid();
      ev("product_click", { p: d.result });
      const card = $(`.card[data-id="${CSS.escape(d.result)}"]`);
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
      card?.classList.add("is-flash");
      setTimeout(() => card?.classList.remove("is-flash"), 1600);
    }
  });

  // ================= PANELLER & ARAMA =================
  const backdrop = $("#backdrop");
  const drawer = $("#drawer");
  let lastFocus = null;

  const setDrawer = (on) => {
    drawer.classList.toggle("is-open", on);
    drawer.setAttribute("aria-hidden", String(!on));
    document.body.style.overflow = on ? "hidden" : "";
  };

  const closeAll = () => {
    $$(".panel, .modal, .gallery").forEach((p) => {
      p.classList.remove("is-open");
      setTimeout(() => { if (!p.classList.contains("is-open")) p.hidden = true; }, 350);
    });
    $("#search").hidden = true;
    backdrop.hidden = true;
    setDrawer(false);
    closeLangMenu();
    lastFocus?.focus?.({ preventScroll: true });
  };

  // ---- Randevu sayfası: Kişiye özel dikim + form, tam sayfa olarak açılır ----
  function openBook() {
    openLayer("book");
    const pnl = document.getElementById("panel-book");
    pnl.scrollTop = 0;
    ev("book_page");
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href="#randevu"], a[href="/#randevu"], a[href="#atolye"], a[href="/#atolye"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    if (a.dataset.book) setType(a.dataset.book);
    openBook();
  }, true);

  const LAYER_EVENTS = { show: "gallery_open", size: "size_guide_open", job: "job_open", about: "about_open", post: "blog_open" };
  const openLayer = (name) => {
    const prev = document.activeElement;
    closeAll();
    lastFocus = prev;
    document.body.style.overflow = "hidden";
    if (name === "search") {
      $("#search").hidden = false;
      $("#searchInput").focus();
      runSearch();
      return;
    }
    const panel = $("#panel-" + name);
    if (!panel) return;
    if (LAYER_EVENTS[name]) ev(LAYER_EVENTS[name]);
    if (!panel.classList.contains("gallery")) backdrop.hidden = false;
    panel.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add("is-open")));
    setTimeout(() => panel.querySelector("input:not([hidden]), button:not([data-close])")?.focus(), 60);
  };

  backdrop.addEventListener("click", closeAll);
  document.addEventListener("keydown", (e) => {
    if (!$("#viewer").hidden) {
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowLeft") step(document.dir === "rtl" ? 1 : -1);
      else if (e.key === "ArrowRight") step(document.dir === "rtl" ? -1 : 1);
      return;
    }
    if (e.key === "Escape") closeAll();
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openLayer("search"); }
  });

  $("#menuOpen").addEventListener("click", () => setDrawer(true));
  $("#menuClose").addEventListener("click", () => setDrawer(false));
  $$(".drawer__nav a, .drawer__tools a").forEach((a) => a.addEventListener("click", () => setDrawer(false)));

  // ---------- Arama ----------
  const input = $("#searchInput");
  const renderQuick = () => {
    $("#searchQuick").innerHTML = CATS.map((k) => `<button class="chip" data-q="${esc(catName(k))}">${esc(catName(k))}</button>`).join("");
  };
  $("#searchQuick").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]");
    if (b) { input.value = b.dataset.q; runSearch(); input.focus(); }
  });

  // Arama tüm dillerdeki kategori adlarında yapılır (ör. "mermaid" veya "balık")
  const allCatNames = (k) => Object.values(I18N.strings).map((s) => s["cat." + k] || "").join(" ");
  let searchT, lastQ = "";
  const runSearch = () => {
    const raw = input.value.trim();
    const q = norm(raw);
    const res = q
      ? PRODUCTS.filter((p) => norm(`${prodName(p)} ${p.cat} ${allCatNames(p.cat)}`).includes(q))
      : PRODUCTS;
    $("#searchMeta").textContent = q ? (res.length ? t("search.results", { n: res.length }) : t("search.none")) : t("search.all");
    $("#searchResults").innerHTML = res.map((p) => `
      <button class="result" data-result="${esc(p.id)}">
        ${media(p)}
        <span class="result__name">${esc(prodName(p))}</span>
        <span class="result__meta">${esc(catName(p.cat))}</span>
      </button>`).join("");
    clearTimeout(searchT);
    if (raw.length >= 2) searchT = setTimeout(() => { if (raw !== lastQ) { lastQ = raw; ev("search", { q: raw }); } }, 1500);
  };
  input.addEventListener("input", runSearch);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#searchResults .result")?.click(); });


  // ================= SUNUCUYA GÖNDERME =================
  const post = async (action, data) => {
    const r = await fetch("/api/public?a=" + action, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    });
    const j = await r.json().catch(() => ({}));
    return r.ok && j.ok;
  };

  // ================= RANDEVU =================
  const dateIn = $("#bookDate"), timeIn = $("#bookTime");
  const pad = (n) => String(n).padStart(2, "0");
  const toMin = (s) => { const [h, m] = String(s).split(":").map(Number); return h * 60 + (m || 0); };
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  dateIn.min = todayISO();

  const fillTimes = () => {
    const H = SETTINGS.hours;
    const keep = timeIn.value;
    const now = new Date();
    const nowMin = dateIn.value === todayISO() ? now.getHours() * 60 + now.getMinutes() : -1;
    const [y, mo, d] = (dateIn.value || "").split("-").map(Number);
    const isSunday = Boolean(dateIn.value) && new Date(y, mo - 1, d).getDay() === 0;
    if (isSunday && H.sundayClosed) {
      timeIn.innerHTML = `<option value="" disabled selected>${esc(t("book.closedDay"))}</option>`;
      dateIn.setCustomValidity(t("book.closedDay"));
      return;
    }
    dateIn.setCustomValidity("");
    const OPEN = toMin(isSunday ? H.sundayOpen : H.weekdayOpen);
    const CLOSE = toMin(isSunday ? H.sundayClose : H.weekdayClose);
    const STEP = Number(H.step) || 30;
    let html = `<option value="" disabled>${esc(t("form.time"))}</option>`;
    for (let m = OPEN; m <= CLOSE; m += STEP) {
      const tm = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      html += `<option value="${tm}"${m <= nowMin ? " disabled" : ""}>${tm}</option>`;
    }
    timeIn.innerHTML = html;
    const ok = [...timeIn.options].some((o) => o.value === keep && !o.disabled);
    timeIn.value = ok ? keep : "";
  };
  dateIn.addEventListener("change", fillTimes);

  const setType = (v) => { const r = $(`input[name="bookType"][value="${v}"]`); if (r) r.checked = true; };
  $$("[data-book]").forEach((a) => a.addEventListener("click", () => setType(a.dataset.book)));

  const form = $("#bookingForm");
  let booked = null;
  // Koleksiyondan "Randevu Al" ile seçilen model
  var bookModel = null;
  function renderBookModel() {
    const box = $("#bookModel"), p = bookModel && byId(bookModel);
    box.hidden = !p;
    if (p) box.innerHTML = `<span>${esc(t("book.model"))}: <b>${esc(prodName(p))}</b></span><button type="button" class="link link--muted" id="bookModelClear">${esc(t("action.remove"))}</button>`;
  }
  $("#bookModel").addEventListener("click", (e) => { if (e.target.id === "bookModelClear") { bookModel = null; renderBookModel(); } });
  const renderBooked = () => {
    if (!booked) return;
    const [y, mo, d] = booked.date.split("-").map(Number);
    const date = new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" }).format(new Date(y, mo - 1, d));
    $("#bookingOk").textContent = t("book.ok", { type: t("type." + booked.type), date, time: booked.time });
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const [nameIn, phoneIn] = form.querySelectorAll("input[type=text]:not(.hp), input[type=tel]");
    const data = {
      type: $('input[name="bookType"]:checked').value,
      name: nameIn.value.trim(), phone: phoneIn.value.trim(),
      date: dateIn.value, time: timeIn.value, lang, hp: form.hp.value,
      model: bookModel && byId(bookModel) ? prodName(byId(bookModel)) : "",
      kvkk: form.kvkk.checked
    };
    if (!data.kvkk) {
      form.kvkk.closest(".kvkk-check").classList.add("is-invalid");
      const m = $("#bookingOk"); m.textContent = t("kvkk.required"); m.hidden = false;
      return;
    }
    btn.disabled = true; btn.textContent = t("form.sending");
    const ok = await post("booking", data).catch(() => false);
    btn.disabled = false; btn.textContent = t("form.send");
    const msg = $("#bookingOk");
    if (ok) {
      booked = data;
      renderBooked();
      form.hidden = true;
      $(".types").hidden = true;
    } else {
      msg.innerHTML = `${esc(t("form.error"))} <a data-wa data-track="whatsapp_click" href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>`;
    }
    msg.hidden = false;
  });

  // ================= BİZE ULAŞIN =================
  const cForm = $("#contactForm");
  cForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = cForm.elements, msg = $("#contactMsg");
    const data = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), message: f.message.value.trim(), lang, hp: f.hp.value, kvkk: f.kvkk.checked };
    if (!data.name || !data.message || (!data.phone && !data.email)) { msg.textContent = t("form.required"); msg.hidden = false; return; }
    if (!data.kvkk) { f.kvkk.closest(".kvkk-check").classList.add("is-invalid"); msg.textContent = t("kvkk.required"); msg.hidden = false; return; }
    const btn = cForm.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = t("form.sending");
    const ok = await post("contact", data).catch(() => false);
    btn.disabled = false; btn.textContent = t("form.send");
    if (ok) { cForm.reset(); msg.textContent = t("contact.ok"); }
    else msg.innerHTML = `${esc(t("form.error"))} <a data-wa data-track="whatsapp_click" href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>`;
    msg.hidden = false;
  });

  // ================= KVKK & HİZMETLER =================
  // Basit biçim: boş satır paragraf ayırır, "## " ile başlayan satır alt başlıktır
  const richText = (s) => String(s || "").split(/\n{2,}/).map((blk) => {
    const lines = blk.split("\n");
    let out = "";
    if (/^##\s+/.test(lines[0])) out += `<h4>${esc(lines.shift().replace(/^##\s+/, ""))}</h4>`;
    if (lines.length) out += `<p>${lines.map(esc).join("<br>")}</p>`;
    return out;
  }).join("");
  const fillVars = (s) => String(s || "").replace(/\{email\}/g, SETTINGS.email || "").replace(/\{address\}/g, String(SETTINGS.address || "").replace(/\n/g, ", "));
  const kvkkLayer = $("#kvkkLayer");
  let kvkkBack = null;
  const openKvkk = () => {
    const K = (TEXTS.kvkk || {})[lang] || (TEXTS.kvkk || {}).tr || {};
    $("#kvkkTitle").textContent = K.title || t("kvkk.link");
    $("#kvkkText").innerHTML = richText(fillVars(K.body));
    kvkkBack = document.activeElement;
    kvkkLayer.hidden = false;
    kvkkLayer.querySelector(".modal__body").scrollTop = 0;
    kvkkLayer.querySelector("[data-kvkk-close].icon-btn").focus({ preventScroll: true });
    ev("kvkk_open");
  };
  const closeKvkk = () => { kvkkLayer.hidden = true; kvkkBack?.focus?.({ preventScroll: true }); };
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-kvkk]")) { e.preventDefault(); e.stopPropagation(); openKvkk(); }
    else if (e.target.closest("[data-kvkk-close]")) { e.stopPropagation(); closeKvkk(); }
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !kvkkLayer.hidden) { e.stopImmediatePropagation(); closeKvkk(); } }, true);
  document.addEventListener("change", (e) => { if (e.target.name === "kvkk") { e.target.setCustomValidity(""); if (e.target.checked) e.target.closest(".kvkk-check")?.classList.remove("is-invalid"); } });
  // Tarayıcının kendi uyarısı yerine sitenin dilinde KVKK uyarısı
  $$('input[name="kvkk"]').forEach((cb) => cb.addEventListener("invalid", () => {
    cb.setCustomValidity(cb.checked ? "" : t("kvkk.required"));
    cb.closest(".kvkk-check")?.classList.add("is-invalid");
  }));
  if (location.hash === "#kvkk") setTimeout(openKvkk, 0);

  const svcList = () => (TEXTS.svc || {})[lang] || (TEXTS.svc || {}).tr || [];
  function renderServices() {
    const list = svcList();
    $$(".svc[data-svc]").forEach((b) => { const it = list.find((x) => x.key === b.dataset.svc); if (it) b.querySelector("span").textContent = it.title; });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".svc[data-svc]"); if (!b) return;
    const it = svcList().find((x) => x.key === b.dataset.svc); if (!it) return;
    $("#svcTitle").textContent = it.title;
    $("#svcText").innerHTML = richText(it.text);
    openLayer("svc");
    ev("service_open");
  });

  // ================= BLOG =================
  const blogDate = (d) => { try { return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T12:00:00")); } catch { return d; } };
  const blogPosts = () => {
    const vis = BLOG.filter((p) => p.visible !== false).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const mine = vis.filter((p) => (p.lang || "tr") === lang);
    return mine.length ? mine : vis.filter((p) => (p.lang || "tr") === "tr");
  };
  const blogCover = (p) => p.image
    ? `<img class="bl-card__img" src="${esc(p.image)}" alt="" loading="lazy">`
    : `<div class="bl-card__img bl-ph" aria-hidden="true"><img src="/assets/brand/givani-white.png" alt="" loading="lazy"></div>`;
  function renderBlog() {
    const list = blogPosts().slice(0, 12);
    $("#blog").hidden = !list.length;
    $("#blogGrid").innerHTML = list.map((p) => `
      <a class="bl-card" href="/blog/${esc(p.slug)}" data-post="${esc(p.slug)}">
        ${blogCover(p)}
        <time datetime="${esc(p.date)}">${esc(blogDate(p.date))}</time>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.excerpt)}</p>
        <span class="bl-card__more">${esc(t("blog.more"))}</span>
      </a>`).join("");
    requestAnimationFrame(() => blogArrows());
  }
  // Blog şeridi: oklarla bir kart yana kayar
  const blogStep = (d) => {
    const g = $("#blogGrid"), card = g.querySelector(".bl-card"); if (!card) return;
    const w = card.getBoundingClientRect().width + parseFloat(getComputedStyle(g).columnGap || 24);
    g.scrollBy({ left: d * w * (document.dir === "rtl" ? -1 : 1), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  $("#blogPrev").addEventListener("click", () => blogStep(-1));
  $("#blogNext").addEventListener("click", () => blogStep(1));
  const blogArrows = () => {
    const g = $("#blogGrid"), max = g.scrollWidth - g.clientWidth, x = Math.abs(g.scrollLeft);
    $("#blogPrev").disabled = x < 4; $("#blogNext").disabled = x > max - 4;
    $("#blog").classList.toggle("is-static", max < 4);
  };
  $("#blogGrid").addEventListener("scroll", () => { clearTimeout(blogArrows.t); blogArrows.t = setTimeout(blogArrows, 80); }, { passive: true });
  addEventListener("resize", blogArrows);
  if ("ResizeObserver" in window) new ResizeObserver(() => blogArrows()).observe($("#blogGrid"));
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-post]"); if (!a) return;
    const p = BLOG.find((x) => x.slug === a.dataset.post); if (!p) return;
    e.preventDefault();
    $("#postLink").href = "/blog/" + p.slug;
    $("#postBody").innerHTML = `
      <time class="bl__date" datetime="${esc(p.date)}">${esc(blogDate(p.date))}</time>
      <h2 class="bl__h1" id="postTitle">${esc(p.title)}</h2>
      ${p.excerpt ? `<p class="bl__lead">${esc(p.excerpt)}</p>` : ""}
      ${p.image ? `<img class="bl-post__cover" src="${esc(p.image)}" alt="">` : ""}
      <div class="bl-post__body">${richText(p.body).replace(/<h4>/g, "<h2>").replace(/<\/h4>/g, "</h2>")}</div>
      <div class="bl-post__cta"><a class="btn" href="#randevu" data-close>${esc(t("action.book"))}</a></div>`;
    openLayer("post");
    $("#panel-post .modal__body").scrollTop = 0;
  });

  // ================= HAKKIMIZDA =================
  const para = (s) => String(s || "").split(/\n{2,}/).map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("");
  function renderAbout() {
    const A = ABOUT[lang] || ABOUT.tr || {};
    if (!A.title) return;
    $("#aboutBody").innerHTML = `
      <article class="about__article">
        <h2 class="about__title" id="aboutTitle">${esc(A.title)}</h2>
        <div class="about__lead">${para(A.lead)}</div>
        ${(A.sections || []).map((s) => `<section class="about__sec">${s.h ? `<h3>${esc(s.h)}</h3>` : ""}${para(s.p)}</section>`).join("")}
        ${(A.faq || []).length ? `<section class="about__faq"><h3>${esc(t("about.faq"))}</h3>${A.faq.map((f) => `<details><summary>${esc(f.q)}</summary>${para(f.a)}</details>`).join("")}</section>` : ""}
        <div class="about__cta">
          <a class="btn" href="#randevu" data-close>${esc(t("action.book"))}</a>
          <a class="btn btn--outline" data-wa data-track="whatsapp_click" href="${waLink()}" target="_blank" rel="noopener">${esc(t("about.wa"))}</a>
        </div>
      </article>`;
  }
  if (location.pathname.startsWith("/hakkimizda") || location.hash === "#hakkimizda") setTimeout(() => openLayer("about"), 0);

  // ================= İŞ BAŞVURUSU =================
  const jForm = $("#jobForm");
  const JOB_TYPES = {
    "application/pdf": 1, "application/msword": 1, "image/jpeg": 1, "image/png": 1,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": 1
  };
  const JOB_MAX = 3 * 1024 * 1024;
  const jobFileType = (f) => {
    if (JOB_TYPES[f.type]) return f.type;
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    return { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" }[ext] || "";
  };
  const jFile = jForm.elements.cv, jFileName = $("#jobFileName");
  const setFileLabel = () => {
    const f = jFile.files[0];
    jFileName.classList.toggle("has-file", !!f);
    jFileName.textContent = f ? `${f.name} · ${f.size >= 1048576 ? (f.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(f.size / 1024)) + " KB"}` : t("job.cvHint");
  };
  jFile.addEventListener("change", () => {
    const f = jFile.files[0], msg = $("#jobMsg");
    msg.hidden = true;
    if (f && !jobFileType(f)) { jFile.value = ""; msg.textContent = t("job.fileType"); msg.hidden = false; }
    else if (f && f.size > JOB_MAX) { jFile.value = ""; msg.textContent = t("job.fileBig"); msg.hidden = false; }
    setFileLabel();
  });
  jForm.elements.position.addEventListener("change", (e) => { $("#jobOtherWrap").hidden = e.target.value !== "other"; });
  jForm.addEventListener("input", (e) => { e.target.classList.remove("is-invalid"); e.target.closest(".jf__consent")?.classList.remove("is-invalid"); });
  jForm.addEventListener("change", (e) => { e.target.classList.remove("is-invalid"); e.target.closest(".jf__consent")?.classList.remove("is-invalid"); });
  const readB64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  jForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = jForm.elements, msg = $("#jobMsg");
    const v = (n) => f[n].value.trim();
    const data = {
      name: v("name"), phone: v("phone"), email: v("email"), city: v("city"),
      position: f.position.value, positionOther: v("positionOther"), workType: f.workType.value,
      experience: f.experience.value, education: f.education.value, start: f.start.value, salary: v("salary"),
      lastJob: v("lastJob"), skills: v("skills"), portfolio: v("portfolio"), cover: v("cover"),
      consent: f.consent.checked, lang, hp: f.hp.value
    };
    $$(".is-invalid", jForm).forEach((el) => el.classList.remove("is-invalid"));
    const bad = ["name", "phone", "email", "position"].filter((n) => !data[n]);
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) bad.push("email");
    if (bad.length || !data.consent) {
      bad.forEach((n) => f[n].classList.add("is-invalid"));
      if (!data.consent) f.consent.closest(".jf__consent").classList.add("is-invalid");
      msg.textContent = t("job.required"); msg.hidden = false;
      (f[bad[0]] || f.consent).focus();
      return;
    }
    const btn = jForm.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = t("form.sending");
    try {
      const file = jFile.files[0];
      if (file) data.cv = { name: file.name, type: jobFileType(file), data: await readB64(file) };
      const r = await fetch("/api/public?a=job", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        jForm.reset(); setFileLabel(); $("#jobOtherWrap").hidden = true;
        msg.textContent = t("job.ok");
      } else {
        msg.innerHTML = j.reason === "size" ? esc(t("job.fileBig")) : j.reason === "file" ? esc(t("job.fileType")) : `${esc(t("form.error"))} <a data-wa data-track="whatsapp_click" href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>`;
      }
    } catch {
      msg.innerHTML = `${esc(t("form.error"))} <a data-wa data-track="whatsapp_click" href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>`;
    }
    btn.disabled = false; btn.textContent = t("job.submit");
    msg.hidden = false;
  });
  if (location.hash === "#is-basvurusu" || location.hash === "#kariyer-formu") setTimeout(() => openLayer("job"), 0);

  // ================= İLETİŞİM BİLGİLERİ / HARİTA =================
  const waLink = () => "https://wa.me/" + String(SETTINGS.whatsapp || "").replace(/\D/g, "");
  const telLink = (p) => {
    let d = String(p || "").replace(/\D/g, "");
    if (d.startsWith("0")) d = "90" + d.slice(1);
    return "tel:+" + d;
  };
  const mapsUrl = () => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(SETTINGS.mapsQuery);
  const applySettings = () => {
    const S = SETTINGS;
    $$("[data-wa]").forEach((a) => (a.href = waLink()));
    $$('[data-set="phone"]').forEach((a) => { a.href = telLink(S.phone); a.textContent = S.phone; a.hidden = !S.phone; });
    $$('[data-set="email"]').forEach((a) => { a.href = "mailto:" + S.email; a.textContent = S.email; a.hidden = !S.email; });
    $$('[data-set="address"]').forEach((a) => { a.href = mapsUrl(); a.innerHTML = "<span>" + String(S.address || "").split("\n").map(esc).join("<br>") + "</span>"; });
    const ig = "https://www.instagram.com/" + encodeURIComponent(S.instagram || "") + "/";
    $$('[data-set="instagram"]').forEach((a) => { a.href = ig; a.hidden = !S.instagram; });
    const pin = "https://www.pinterest.com/" + encodeURIComponent(S.pinterest || "") + "/";
    $$('[data-set="pinterest"]').forEach((a) => { a.href = pin; a.hidden = !S.pinterest; });
    $$('[data-set="instagramText"]').forEach((a) => { a.href = ig; a.textContent = "@" + S.instagram; a.hidden = !S.instagram; });
    const frame = $("#mapFrame");
    const src = "https://maps.google.com/maps?q=" + encodeURIComponent(S.mapsQuery) + "&z=16&output=embed";
    if (frame.getAttribute("src") !== src) frame.setAttribute("src", src);
    $("#mapDirections").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(S.mapsQuery);
    const more = $("#reviewsMore");
    more.href = S.googleReviewsUrl || mapsUrl();
  };
  const renderHours = () => {
    const H = SETTINGS.hours;
    $("#hoursView").innerHTML = `
      <span><b>${esc(t("contact.weekdays"))}</b> <span dir="ltr">${esc(H.weekdayOpen)} – ${esc(H.weekdayClose)}</span></span>
      <span><b>${esc(t("contact.sunday"))}</b> ${H.sundayClosed ? esc(t("contact.closed")) : `<span dir="ltr">${esc(H.sundayOpen)} – ${esc(H.sundayClose)}</span>`}</span>`;
  };

  // ================= YORUMLAR =================
  const starSvg = (on) => `<svg viewBox="0 0 24 24" class="${on ? "on" : ""}"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>`;
  const stars = (n) => `<span class="stars" role="img" aria-label="${n}/5">${[1, 2, 3, 4, 5].map((i) => starSvg(i <= Math.round(n))).join("")}</span>`;
  const REV_PREVIEW = 3; // ana sayfada görünen yorum sayısı; geri kalanı "Tümünü görüntüle" sayfasında
  const reviewCard = (r) => `
      <figure class="review">
        <div class="review__top">
          <span class="review__avatar" aria-hidden="true">${esc((r.name || "?").trim().charAt(0).toLocaleUpperCase("tr"))}</span>
          <figcaption><strong>${esc(r.name)}</strong>${r.date ? `<span>${esc(r.date)}</span>` : ""}</figcaption>
        </div>
        ${stars(r.rating)}
        <blockquote>${esc(r.text)}</blockquote>
      </figure>`;
  const renderReviews = () => {
    const sec = $("#yorumlar");
    sec.hidden = REVIEWS.length === 0;
    $$('a[href="#yorumlar"]').forEach((a) => (a.hidden = REVIEWS.length === 0));
    if (!REVIEWS.length) return;
    const avg = REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEWS.length;
    const score = `<strong dir="ltr">${avg.toLocaleString(locale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</strong>${stars(avg)}<span>${esc(t("reviews.count", { n: REVIEWS.length }))}</span>`;
    $("#reviewsScore").innerHTML = score;
    $("#revPageScore").innerHTML = score;
    $("#reviewsList").innerHTML = REVIEWS.slice(0, REV_PREVIEW).map(reviewCard).join("");
    $("#revPageList").innerHTML = REVIEWS.map(reviewCard).join("");
    // Butonu her zaman göster: tüm yorumlar ve Google bağlantısı o sayfada
    $("#reviewsAll").hidden = false;
    $("#reviewsAllN").textContent = REVIEWS.length > REV_PREVIEW ? `(${REVIEWS.length})` : "";
  };
  $("#reviewsAll").addEventListener("click", () => {
    openLayer("rev"); ev("reviews_all");
    $("#panel-rev").scrollTop = 0;
  });

  // ================= BEDEN REHBERİ =================
  // Kadın beden tablosu (cm). Değerleri değiştirmek için bu listeyi düzenleyin.
  const SIZES = [
    { eu: 34, intl: "XS",  uk: 6,  us: 2,  bust: 80,  waist: 62, hip: 88 },
    { eu: 36, intl: "S",   uk: 8,  us: 4,  bust: 84,  waist: 66, hip: 92 },
    { eu: 38, intl: "M",   uk: 10, us: 6,  bust: 88,  waist: 70, hip: 96 },
    { eu: 40, intl: "L",   uk: 12, us: 8,  bust: 92,  waist: 74, hip: 100 },
    { eu: 42, intl: "XL",  uk: 14, us: 10, bust: 96,  waist: 78, hip: 104 },
    { eu: 44, intl: "XXL", uk: 16, us: 12, bust: 100, waist: 82, hip: 108 },
    { eu: 46, intl: "3XL", uk: 18, us: 14, bust: 106, waist: 88, hip: 114 },
    { eu: 48, intl: "4XL", uk: 20, us: 16, bust: 112, waist: 94, hip: 120 }
  ];
  let unit = "cm";
  const measure = (cm) => unit === "cm" ? cm : (Math.round((cm / 2.54) * 2) / 2).toLocaleString(locale());
  const renderSizes = () => {
    $("#sizeRows").innerHTML = SIZES.map((r) => `<tr>
      <th scope="row">${r.eu}</th><td>${r.intl}</td><td>${r.uk}</td><td>${r.us}</td>
      <td class="num">${measure(r.bust)}</td><td class="num">${measure(r.waist)}</td><td class="num">${measure(r.hip)}</td></tr>`).join("");
    $$(".unit__btn").forEach((b) => { b.classList.toggle("is-active", b.dataset.unit === unit); b.setAttribute("aria-pressed", String(b.dataset.unit === unit)); });
  };
  $$(".unit__btn").forEach((b) => b.addEventListener("click", () => { unit = b.dataset.unit; renderSizes(); }));
  if (location.hash === "#beden-rehberi") setTimeout(() => openLayer("size"), 0);

  // ================= DEFİLE =================
  const viewer = $("#viewer"), vTrack = $("#viewerTrack"), vDots = $("#viewerDots");
  let vIndex = 0;
  // Instagram gibi: fotoğraflar parmakla/trackpad ile yana kayar, yerine oturur
  // Büyük görünüm hem defile galerisi hem Givani Gelinleri için kullanılır
  let vKey = "", vObs = null, VLIST = IMGS, vAlt = (i) => t("show.alt", { year: SHOW.year, i: i + 1 }), vOpener = null;
  const buildViewer = () => {
    const key = VLIST.map((im) => im.src).join("|");
    if (key === vKey) return;
    vKey = key;
    vTrack.innerHTML = VLIST.map((im, i) => `
      <figure class="viewer__slide" data-i="${i}"><img src="${esc(im.src)}" alt="${esc(im.alt || vAlt(i))}" loading="lazy" draggable="false"></figure>`).join("");
    vDots.innerHTML = VLIST.map(() => "<span></span>").join("");
    vObs?.disconnect();
    vObs = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { vIndex = +en.target.dataset.i; updateViewerUi(); }
    }), { root: vTrack, threshold: 0.6 });
    vTrack.querySelectorAll(".viewer__slide").forEach((s) => vObs.observe(s));
  };
  const updateViewerUi = () => {
    $("#viewerCount").textContent = `${vIndex + 1} / ${VLIST.length}`;
    vDots.querySelectorAll("span").forEach((d, i) => d.classList.toggle("on", i === vIndex));
    $("#viewerPrev").disabled = vIndex === 0;
    $("#viewerNext").disabled = vIndex === VLIST.length - 1;
  };
  const goTo = (i, smooth = true) => {
    unzoom();
    i = Math.max(0, Math.min(VLIST.length - 1, i));
    const s = vTrack.children[i];
    if (s) s.scrollIntoView({ inline: "center", block: "nearest", behavior: smooth ? "smooth" : "instant" });
  };
  function step(d) { if (VLIST.length) goTo(vIndex + d); }
  const openViewer = (i, list = IMGS, altFn = (n) => t("show.alt", { year: SHOW.year, i: n + 1 }), evName = "gallery_photo") => {
    vOpener = document.activeElement;
    VLIST = list; vAlt = altFn;
    buildViewer(); viewer.hidden = false; vIndex = i; updateViewerUi();
    requestAnimationFrame(() => goTo(i, false));
    ev(evName); $("#viewerClose").focus();
  };
  function closeViewer() {
    unzoom();
    viewer.hidden = true;
    vOpener?.focus?.({ preventScroll: true });
  }


  // ================= FOTOĞRAF ŞERİTLERİ (Givani Gelinleri, Defile) =================
  // Fotoğraflar sayfada bir şerit halinde, sırayla kendiliğinden kayar; elle de kaydırılabilir
  const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function makeRail({ rail, dots, prev, next, list, alt, gowns }) {
    let key = null, idx = 0, timer = null, paused = false, visible = false, scrollT, dotsT;
    const slides = () => [...rail.children];
    const markDot = () => [...dots.children].forEach((d, i) => d.classList.toggle("on", i === idx));
    const lastStart = () => {
      const s = slides(), max = rail.scrollWidth - rail.clientWidth;
      let k = s.length - 1;
      while (k > 0 && Math.abs(s[k].offsetLeft - s[0].offsetLeft) > max + 2) k--;
      return k;
    };
    const renderDots = () => { dots.innerHTML = Array.from({ length: lastStart() + 1 }, () => "<span></span>").join(""); markDot(); };
    const render = () => {
      const items = list();
      const k = items.map((im) => im.src).join("|") || "empty";
      if (k === key) { rail.querySelectorAll("img").forEach((im, i) => { im.alt = items[i]?.alt || alt(i); }); return; }
      key = k;
      rail.innerHTML = items.length
        ? items.map((im, i) => `<figure class="brides-slide"><img src="${esc(im.src)}" alt="${esc(im.alt || alt(i))}" loading="${i < 4 ? "eager" : "lazy"}" decoding="async" draggable="false"></figure>`).join("")
        : gowns.map((id) => `<div class="brides-slide is-placeholder"><div class="shot"><svg preserveAspectRatio="xMidYMax meet" class="gown"><use href="#${id}"/></svg></div></div>`).join("");
      idx = 0; rail.scrollLeft = 0;
      requestAnimationFrame(renderDots);
    };
    const go = (i, smooth = true) => {
      const s = slides(); if (!s.length) return;
      const last = lastStart();
      idx = i > last ? 0 : i < 0 ? last : i;
      const x = Math.abs(s[idx].offsetLeft - s[0].offsetLeft);
      rail.scrollTo({ left: document.dir === "rtl" ? -x : x, behavior: smooth && !reduceMotion() ? "smooth" : "instant" });
      markDot();
    };
    const start = () => { clearInterval(timer); if (!reduceMotion()) timer = setInterval(() => { if (!paused && visible && !document.hidden && !(matchMedia("(hover: hover)").matches && rail.matches(":hover"))) go(idx + 1); }, 3500); };
    next.addEventListener("click", () => { go(idx + 1); start(); });
    prev.addEventListener("click", () => { go(idx - 1); start(); });
    // Üzerine gelince ya da dokununca durur, bırakınca devam eder
    rail.addEventListener("touchstart", () => { paused = true; }, { passive: true });
    rail.addEventListener("touchend", () => { setTimeout(() => { paused = false; }, 2500); }, { passive: true });
    rail.addEventListener("scroll", () => {
      clearTimeout(scrollT);
      scrollT = setTimeout(() => {
        const s = slides(); if (!s.length) return;
        const x = Math.abs(rail.scrollLeft);
        let best = 0, bd = Infinity;
        s.forEach((el, i) => { const d = Math.abs(Math.abs(el.offsetLeft - s[0].offsetLeft) - x); if (d < bd) { bd = d; best = i; } });
        idx = Math.min(best, lastStart()); markDot();
      }, 120);
    }, { passive: true });
    // Fotoğrafa tıklayınca / dokununca büyük görünümde açılır (kaydırma hareketi tıklama sayılmaz)
    let downX = null;
    rail.addEventListener("pointerdown", (e) => { downX = e.clientX; });
    rail.addEventListener("click", (e) => {
      const img = e.target.closest(".brides-slide img");
      if (!img) return;
      if (downX != null && Math.abs(e.clientX - downX) > 8) return;
      const i = slides().indexOf(img.closest(".brides-slide"));
      if (i < 0) return;
      openViewer(i, list(), alt, rail.id === "showRail" ? "gallery_photo" : "brides_photo");
    });
    addEventListener("resize", () => { clearTimeout(dotsT); dotsT = setTimeout(renderDots, 200); });
    if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.25 }).observe(rail);
    else visible = true;
    start();
    return render;
  }
  const renderBrides = makeRail({
    rail: $("#bridesRail"), dots: $("#bridesDots"), prev: $("#bridesPrev"), next: $("#bridesNext"),
    list: () => BRIDES, alt: (i) => t("brides.alt", { i: i + 1 }),
    gowns: ["g-off", "g-aline", "g-sleeve", "g-ball", "g-mermaid", "g-sheath"]
  });
  const renderShowSection = makeRail({
    rail: $("#showRail"), dots: $("#showDots"), prev: $("#showPrev"), next: $("#showNext"),
    list: () => IMGS, alt: (i) => t("nav.show") + " — " + (i + 1),
    gowns: ["g-ball", "g-mermaid", "g-aline", "g-sheath", "g-off", "g-sleeve"]
  });
  // ---- Tümünü gör: seçilen bölümün bütün fotoğrafları tek sayfada, aşağı doğru ----
  const GALS = {
    brides: { title: () => t("brides.title"), list: () => BRIDES, alt: (i) => t("brides.alt", { i: i + 1 }), gowns: ["g-off", "g-aline", "g-sleeve", "g-ball", "g-mermaid", "g-sheath"] },
    show: { title: () => t("nav.show"), list: () => IMGS, alt: (i) => t("nav.show") + " — " + (i + 1), gowns: ["g-ball", "g-mermaid", "g-aline", "g-sheath", "g-off", "g-sleeve"] }
  };
  let galKind = "brides";
  const renderGal = () => {
    const G = GALS[galKind], items = G.list();
    $("#galTitle").textContent = G.title();
    $("#galGrid").innerHTML = items.length
      ? items.map((im, i) => `<button class="brides-slide gal-item" type="button" data-view="${i}"><img src="${esc(im.src)}" alt="${esc(im.alt || G.alt(i))}" loading="${i < 6 ? "eager" : "lazy"}" decoding="async"></button>`).join("")
      : G.gowns.map((id) => `<div class="brides-slide gal-item is-placeholder"><div class="shot"><svg preserveAspectRatio="xMidYMax meet" class="gown"><use href="#${id}"/></svg></div></div>`).join("");
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-gal]");
    if (!b) return;
    galKind = b.dataset.gal; renderGal();
    openLayer("gal"); ev(galKind === "show" ? "gallery_open" : "brides_open");
    $("#panel-gal").scrollTop = 0;
  });
  $("#galGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    const G = GALS[galKind];
    openViewer(+b.dataset.view, G.list(), G.alt, "gallery_photo");
  });
  $("#viewerPrev").addEventListener("click", () => step(document.dir === "rtl" ? 1 : -1));
  $("#viewerNext").addEventListener("click", () => step(document.dir === "rtl" ? -1 : 1));
  $("#viewerClose").addEventListener("click", closeViewer);
  let dragged = false;
  viewer.addEventListener("click", (e) => { if (!dragged && (e.target === viewer || e.target.classList.contains("viewer__slide"))) closeViewer(); });

  // ---- Yakınlaştırma (Zara / Massimo Dutti gibi): fotoğrafa tıklayınca ekranı dolduracak kadar büyür,
  //      fare (ya da parmak) nereye giderse fotoğrafın o kısmı yumuşakça gösterilir; tekerlekle yakınlık ayarlanır.
  //      Yakınlaştırma kendiliğinden kapanmaz; tekrar tıklayınca / dokununca kapanır.
  let zoomImg = null, zS = 2.5, zCur = { x: 50, y: 50 }, zTgt = { x: 50, y: 50 }, zRaf = 0;
  const zApply = () => {
    if (!zoomImg) { zRaf = 0; return; }
    zCur.x += (zTgt.x - zCur.x) * 0.16; zCur.y += (zTgt.y - zCur.y) * 0.16;
    zoomImg.style.transformOrigin = zCur.x.toFixed(2) + "% " + zCur.y.toFixed(2) + "%";
    zRaf = requestAnimationFrame(zApply);
  };
  const zAim = (x, y) => {
    if (!zoomImg) return;
    const r = zoomImg.getBoundingClientRect();
    // Ekran (dönüşümsüz kutu) üzerindeki konum yüzdeye çevrilir: kenarlara yaklaşınca fotoğrafın kenarı görünür
    const base = zoomImg.parentElement.getBoundingClientRect();
    const w = zoomImg.offsetWidth, h = zoomImg.offsetHeight;
    const left = base.left + (base.width - w) / 2, top = base.top + (base.height - h) / 2;
    zTgt.x = Math.min(100, Math.max(0, ((x - left) / w) * 100));
    zTgt.y = Math.min(100, Math.max(0, ((y - top) / h) * 100));
    void r;
  };
  function unzoom() {
    if (!zoomImg) return;
    zoomImg.style.transform = ""; zoomImg.style.transformOrigin = "";
    zoomImg = null; viewer.classList.remove("is-zoomed");
    cancelAnimationFrame(zRaf); zRaf = 0;
  }
  function zoomAt(im, x, y) {
    zoomImg = im; viewer.classList.add("is-zoomed");
    // Fotoğraf en az ekran genişliğini dolduracak kadar büyür (en az 2,2 kat)
    zS = Math.max(2.2, Math.min(4, (innerWidth / im.offsetWidth) * 1.15));
    zAim(x, y); zCur = { ...zTgt };
    im.style.transformOrigin = zCur.x + "% " + zCur.y + "%";
    im.style.transform = "scale(" + zS.toFixed(2) + ")";
    if (!zRaf) zRaf = requestAnimationFrame(zApply);
    ev("photo_zoom");
  }
  vTrack.addEventListener("click", (e) => {
    const im = e.target.closest(".viewer__slide img");
    if (!im || dragged) return;
    e.stopPropagation();
    if (zoomImg) unzoom(); else zoomAt(im, e.clientX, e.clientY);
  });
  vTrack.addEventListener("mousemove", (e) => zAim(e.clientX, e.clientY));
  vTrack.addEventListener("wheel", (e) => {
    if (!zoomImg) return;
    e.preventDefault();
    zS = Math.min(5, Math.max(1.4, zS * (e.deltaY < 0 ? 1.12 : 0.89)));
    zoomImg.style.transform = "scale(" + zS.toFixed(2) + ")";
    zAim(e.clientX, e.clientY);
  }, { passive: false });
  let zTouch = null;
  vTrack.addEventListener("touchstart", (e) => { if (zoomImg && e.touches.length === 1) zTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY, ox: zTgt.x, oy: zTgt.y }; }, { passive: true });
  vTrack.addEventListener("touchmove", (e) => {
    if (!zoomImg || e.touches.length !== 1 || !zTouch) return;
    e.preventDefault();
    // Telefonda parmak fotoğrafı sürükler gibi gezdirir
    const t0 = e.touches[0], w = zoomImg.offsetWidth * zS, h = zoomImg.offsetHeight * zS;
    zTgt.x = Math.min(100, Math.max(0, zTouch.ox - ((t0.clientX - zTouch.x) / w) * 100 * 1.6));
    zTgt.y = Math.min(100, Math.max(0, zTouch.oy - ((t0.clientY - zTouch.y) / h) * 100 * 1.6));
  }, { passive: false });

  // Sürükleme: yatayda fotoğraflar arasında geçiş (fare), aşağı çekince görünüm kapanır (fare ve dokunmatik)
  let g = null;
  const curImg = () => vTrack.children[vIndex]?.querySelector("img");
  const setPull = (dy, anim) => {
    const im = curImg(); if (!im) return;
    const k = Math.min(Math.max(dy, 0) / 400, 1);
    im.style.transition = anim ? "transform .35s var(--ease)" : "none";
    viewer.style.transition = anim ? "background-color .35s var(--ease)" : "none";
    im.style.transform = dy ? `translateY(${dy}px) scale(${1 - k * 0.15})` : "";
    viewer.style.backgroundColor = dy ? `rgba(14,14,15,${0.9 * (1 - k * 0.85)})` : "";
    $$(".viewer__top, .viewer__nav, .viewer__dots").forEach((el) => { el.style.opacity = dy ? String(1 - k * 1.6) : ""; });
  };
  const resetPull = () => { setPull(0, false); const im = curImg(); if (im) im.style.transition = ""; viewer.style.transition = ""; };
  vTrack.addEventListener("pointerdown", (e) => {
    if (zoomImg) return; // yakınken sürükleme yok, fotoğraf içinde gezilir
    if (e.pointerType === "mouse" && e.button !== 0) return;
    g = { x: e.clientX, y: e.clientY, sl: vTrack.scrollLeft, axis: null, id: e.pointerId, mouse: e.pointerType === "mouse" };
    dragged = false;
  });
  vTrack.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      g.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x";
      if (g.axis === "x" && !g.mouse) { g = null; return; } // dokunmatikte yatay kaydırmayı tarayıcı yapar
      dragged = true;
      vTrack.setPointerCapture(e.pointerId);
      if (g.axis === "x") vTrack.classList.add("is-drag");
    }
    if (g.axis === "x") vTrack.scrollLeft = g.sl - dx;
    else setPull(Math.max(0, dy), false);
  });
  const endDrag = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, axis = g.axis; g = null;
    if (axis === "x") {
      vTrack.classList.remove("is-drag");
      const dir = document.dir === "rtl" ? -1 : 1;
      goTo(Math.abs(dx) > 60 ? vIndex + (dx < 0 ? 1 : -1) * dir : vIndex);
    } else if (axis === "y") {
      if (dy > 110 && e.type !== "pointercancel") {
        setPull(Math.max(dy, 260) + 300, true);
        setTimeout(() => { closeViewer(); resetPull(); }, 260);
      } else {
        setPull(0, true);
        setTimeout(resetPull, 360);
      }
    }
    setTimeout(() => { dragged = false; }, 0);
  };
  vTrack.addEventListener("pointerup", endDrag);
  vTrack.addEventListener("pointercancel", endDrag);

  // Ana sayfa üst alanındaki arka plan videosu: görünmüyorsa durur, hareket azaltma tercihinde oynamaz
  const heroVid = $(".hero__video");
  if (heroVid) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { heroVid.removeAttribute("autoplay"); heroVid.pause(); }
    else if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { if (en.isIntersecting) heroVid.play().catch(() => {}); else heroVid.pause(); }).observe(heroVid.parentElement);
    }
  }

  // Kaydırırken bölümlerin yumuşakça belirmesi (bilgisayar ve telefon)
  const revealSel = [
    ".section .wrap > *", ".cats > *", "#productGrid > *", ".services > *", ".split", ".atelier-book", ".show", ".map",
    ".footer__cols > *", ".reviews__list > *"
  ].join(",");
  const revObs = "IntersectionObserver" in window ? new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in"); revObs.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  const applyReveal = () => {
    if (!revObs) return;
    $$(revealSel).forEach((el) => {
      if (el.classList.contains("rv") || el.closest(".panel, .modal, .gallery, .viewer, .intro")) return;
      const sibs = el.parentElement ? [...el.parentElement.children] : [];
      const i = Math.max(0, sibs.indexOf(el));
      const grid = el.parentElement && el.parentElement.matches(".cats, #productGrid, .services, .footer__cols, .reviews__list");
      el.style.setProperty("--d", grid ? Math.min(i % 4, 3) * 0.08 + "s" : "0s");
      el.classList.add("rv");
      if (el.matches(".split, .atelier-book, .show, .map")) el.classList.add("rv--scale");
      revObs.observe(el);
    });
  };
  applyReveal();
  new MutationObserver(applyReveal).observe($("main") || document.body, { childList: true, subtree: true });

  // Üst menüde, ekranda olan bölümün kutusu koyu görünür
  const navLinks = $$(".nav a[href^='#']");
  if (navLinks.length && "IntersectionObserver" in window) {
    const secs = navLinks.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
    const navObs = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach((s) => navObs.observe(s));
    addEventListener("scroll", () => { if (scrollY < 200) navLinks.forEach((a) => a.classList.remove("is-active")); }, { passive: true });
    // Üst menü: kapak üzerinde şeffaf, aşağı inince buzlu cam
    const setScrolled = () => document.documentElement.classList.toggle("is-scrolled", scrollY > 24);
    addEventListener("scroll", setScrolled, { passive: true }); setScrolled();
    const setHH = () => document.documentElement.style.setProperty("--hh", ($(".header")?.offsetHeight || 64) + "px");
    addEventListener("resize", setHH); setHH();
  }

  // ================= GİRİŞ EKRANI =================
  const intro = $("#intro");
  if (document.documentElement.classList.contains("has-intro")) intro.hidden = false;
  let introTimer;
  const enterSite = () => {
    try { sessionStorage.setItem("gv_intro", "1"); } catch {}
    intro.classList.add("is-leaving");
    document.documentElement.classList.remove("has-intro");
    clearTimeout(introTimer); introTimer = setTimeout(() => { intro.hidden = true; }, 520);
    ev("intro_enter");
  };
  // Giriş ekranında dil seçimi dışında herhangi bir yere tıklamak siteye girer
  intro.addEventListener("click", (e) => { if (!e.target.closest("[data-setlang]") && !intro.classList.contains("is-leaving")) enterSite(); });
  intro.addEventListener("keydown", (e) => { if (e.key === "Escape") enterSite(); });
  // Giriş ekranını parmakla ya da fareyle herhangi bir yöne sürüklemek de siteye girer
  let dragStart = null;
  intro.addEventListener("pointerdown", (e) => { if (e.isPrimary) dragStart = { x: e.clientX, y: e.clientY }; });
  intro.addEventListener("pointermove", (e) => {
    if (!dragStart || !e.isPrimary || intro.classList.contains("is-leaving")) return;
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 40) { dragStart = null; enterSite(); }
  });
  ["pointerup", "pointercancel"].forEach((t) => intro.addEventListener(t, () => { dragStart = null; }));

  // ---- Üst menü: sınıflandırılmış alt sekmeler (fareyle üzerine gelince ya da tıklayınca açılır) ----
  const navGrps = $$(".nav__grp");
  const closeNav = (except) => navGrps.forEach((g) => { if (g !== except) { g.classList.remove("is-open"); $(".nav__btn", g).setAttribute("aria-expanded", "false"); } });
  navGrps.forEach((g) => {
    const btn = $(".nav__btn", g);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !g.classList.contains("is-open");
      closeNav(g); g.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open));
    });
    $$(".nav__menu a", g).forEach((a) => a.addEventListener("click", () => { closeNav(); a.blur(); }));
    g.addEventListener("mouseleave", () => { if (g.contains(document.activeElement)) document.activeElement.blur(); closeNav(); });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".nav__grp")) closeNav(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(); });

  // Üstteki Givani Bridal logosu giriş ekranını tekrar açar
  const showIntro = () => {
    closeAll(); clearTimeout(introTimer);
    intro.hidden = false;
    intro.classList.add("is-leaving");
    document.documentElement.classList.add("has-intro");
    void intro.offsetWidth;
    intro.classList.remove("is-leaving");
    window.scrollTo({ top: 0, behavior: "instant" });
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    setTimeout(() => $("#introEnter").focus({ preventScroll: true }), 50);
    ev("logo_intro");
  };
  $$(".header .logo").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); showIntro(); }));

  // ================= DİL SEÇİCİ =================
  const langBtn = $("#langBtn"), langMenu = $("#langMenu");
  function closeLangMenu() { langMenu.hidden = true; langBtn.setAttribute("aria-expanded", "false"); }
  langBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = langMenu.hidden;
    langMenu.hidden = !open;
    langBtn.setAttribute("aria-expanded", String(open));
    if (open) langMenu.querySelector('[aria-selected="true"]')?.focus();
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("#lang")) closeLangMenu(); });

  const renderLangLists = () => {
    langMenu.innerHTML = LANGS.map((l) => `<li><button role="option" data-setlang="${l.code}" lang="${l.code}" aria-selected="${l.code === lang}">
        <span>${esc(l.name)}</span><span class="lang__tag">${l.code.toUpperCase()}</span></button></li>`).join("");
    $("#drawerLangs").innerHTML = LANGS.map((l) =>
      `<button class="chip${l.code === lang ? " is-active" : ""}" data-setlang="${l.code}" lang="${l.code}" aria-pressed="${l.code === lang}">${esc(l.name)}</button>`).join("");
    $("#langCode").textContent = lang.toUpperCase();
    $("#introLangs").innerHTML = LANGS.map((l) =>
      `<button data-setlang="${l.code}" lang="${l.code}" aria-pressed="${l.code === lang}">${esc(l.name)}</button>`).join("");
  };

  const applyLang = () => {
    const L = langOf(lang);
    document.documentElement.lang = L.code;
    document.documentElement.dir = L.dir;
    document.title = t("meta.title");
    $('meta[name="description"]')?.setAttribute("content", t("meta.description"));
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    renderLangLists();
    renderQuick();
    fillTimes();
    renderBooked();
    renderBookModel();
    renderAbout();
    renderServices();
    renderBlog();
    renderSizes();
    renderShowSection();
    renderBrides();
    if (!$("#panel-gal").hidden) renderGal();
    renderHours();
    renderReviews();
    applySettings();
    refresh();
  };

  function setLang(code) {
    if (!langOf(code)) return;
    const changed = code !== lang;
    lang = code;
    store.set("gv_lang", code);
    closeLangMenu();
    applyLang();
    if (changed) ev("lang_change");
  }

  // ================= BÖLÜM GÖRÜNTÜLEME =================
  if ("IntersectionObserver" in window) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const k = en.target.dataset.sec;
      if (en.isIntersecting && !seen.has(k)) { seen.add(k); ev(k); io.unobserve(en.target); }
    }), { threshold: 0.35 });
    $$("[data-sec]").forEach((s) => io.observe(s));
  }

  $("#year").textContent = new Date().getFullYear();
  applyLang();

  // ================= GÜNCEL İÇERİK (yönetim panelinden) =================
  fetch("/api/public?a=content")
    .then((r) => (r.ok ? r.json() : null))
    .then((c) => {
      if (!c || !c.ok) return;
      if (c.settings) SETTINGS = { ...SETTINGS, ...c.settings, hours: { ...SETTINGS.hours, ...(c.settings.hours || {}) } };
      if (Array.isArray(c.products)) PRODUCTS = c.products.map((p) => ({ ...p, id: String(p.id) }));
      if (c.show) { SHOW = c.show; IMGS = (SHOW.images || []).filter((im) => im && im.src); }
      if (Array.isArray(c.reviews)) REVIEWS = c.reviews;
      if (Array.isArray(c.brides)) BRIDES = c.brides.filter((im) => im && im.src);
      if (c.about && typeof c.about === "object") ABOUT = c.about;
      if (c.texts && typeof c.texts === "object") TEXTS = c.texts;
      if (Array.isArray(c.blog)) BLOG = c.blog;
      cleanSaved();
      applyLang();
      restoreScroll();
    })
    .catch(restoreScroll);

  // Blog / Hakkımızda sayfasından "Geri dön" ile gelindiğinde tam kaldığı yere döner
  addEventListener("pagehide", () => { try { sessionStorage.setItem("gv_scroll", String(Math.round(scrollY))); } catch {} });
  function restoreScroll() {
    let y = null;
    try {
      const nav = performance.getEntriesByType("navigation")[0];
      if (nav && nav.type === "back_forward") y = Number(sessionStorage.getItem("gv_scroll"));
    } catch {}
    if (NAV_TYPE === "reload") { scrollTo({ top: 0, behavior: "instant" }); return; }
    if (y == null || isNaN(y)) return;
    $$(".rv").forEach((el) => el.classList.add("in"));
    requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" })));
  }

  // Başka sayfadan "/#randevu" ile gelindiyse randevu sayfası açılır
  if (location.hash === "#randevu" || location.hash === "#atolye") {
    history.replaceState(null, "", location.pathname + location.search);
    setTimeout(openBook, 80);
  }

  // ---- İki parmakla yakınlaştırma (Instagram gibi): parmaklar bırakılınca yakınlık korunur;
  //      tek parmakla gezilir, iki parmakla yeniden büyütülür/küçültülür, dokununca ya da × ile kapanır ----
  const PINCH_SEL = ".brides-slide img, #productGrid .shot img, .gal-item img, .viewer__slide img, img.bl-card__img";
  let pz = null;
  const tdist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const tmid = (a, b) => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
  const pzApply = () => {
    pz.clone.style.transform = `translate(${pz.tx}px, ${pz.ty}px) scale(${pz.s})`;
    pz.layer.style.backgroundColor = `rgba(10,10,11,${pz.locked ? 0.88 : Math.min(0.75, (pz.s - 1) * 0.6)})`;
  };
  const pzClose = () => {
    if (!pz) return;
    const cur = pz; pz = null;
    cur.clone.style.transition = "transform .32s cubic-bezier(.2,.7,.2,1)";
    cur.layer.style.transition = "background-color .32s ease";
    cur.clone.style.transform = ""; cur.layer.style.backgroundColor = "rgba(10,10,11,0)";
    cur.layer.classList.remove("is-locked");
    setTimeout(() => { cur.layer.remove(); cur.img.style.visibility = ""; }, 330);
  };
  const pzLock = () => {
    pz.locked = true; pz.layer.classList.add("is-locked");
    pz.clone.style.transition = "none";
    pzApply();
    ev("photo_pinch");
  };
  document.addEventListener("touchstart", (e) => {
    if (pz) {
      if (e.touches.length >= 2) pz.g = { type: "pinch", d0: tdist(e.touches[0], e.touches[1]), s0: pz.s, m0: tmid(e.touches[0], e.touches[1]), tx0: pz.tx, ty0: pz.ty };
      else if (pz.locked) pz.g = { type: "pan", x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx0: pz.tx, ty0: pz.ty, t0: Date.now(), moved: false };
      return;
    }
    if (e.touches.length !== 2) return;
    const img = e.touches[0].target.closest?.(PINCH_SEL) || e.touches[1].target.closest?.(PINCH_SEL);
    if (!img) return;
    if (img.closest(".viewer")) unzoom();
    const r = img.getBoundingClientRect(), m = tmid(e.touches[0], e.touches[1]);
    const layer = document.createElement("div"); layer.className = "pinch-layer";
    const clone = new Image(); clone.src = img.currentSrc || img.src; clone.className = "pinch-img"; clone.alt = "";
    Object.assign(clone.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", objectFit: getComputedStyle(img).objectFit, transformOrigin: (m.x - r.left) + "px " + (m.y - r.top) + "px" });
    const x = document.createElement("button"); x.type = "button"; x.className = "pinch-close"; x.setAttribute("aria-label", t("ui.close"));
    x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.addEventListener("click", (ev2) => { ev2.stopPropagation(); pzClose(); });
    layer.append(clone, x); document.body.appendChild(layer);
    img.style.visibility = "hidden";
    pz = { img, layer, clone, s: 1, tx: 0, ty: 0, locked: false, g: { type: "pinch", d0: tdist(e.touches[0], e.touches[1]), s0: 1, m0: m, tx0: 0, ty0: 0 } };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!pz || !pz.g) return;
    e.preventDefault();
    const g = pz.g;
    if (g.type === "pinch" && e.touches.length >= 2) {
      const m = tmid(e.touches[0], e.touches[1]);
      pz.s = Math.min(5, Math.max(pz.locked ? 0.8 : 1, g.s0 * tdist(e.touches[0], e.touches[1]) / g.d0));
      pz.tx = g.tx0 + (m.x - g.m0.x); pz.ty = g.ty0 + (m.y - g.m0.y);
      pzApply();
    } else if (g.type === "pan" && e.touches.length === 1) {
      const dx = e.touches[0].clientX - g.x0, dy = e.touches[0].clientY - g.y0;
      if (Math.abs(dx) + Math.abs(dy) > 8) g.moved = true;
      pz.tx = g.tx0 + dx; pz.ty = g.ty0 + dy;
      pzApply();
    }
  }, { passive: false });
  const pinchEnd = (e) => {
    if (!pz) return;
    const g = pz.g;
    if (e.touches && e.touches.length === 1 && g && g.type === "pinch") {
      // Bir parmak kalktı: kalan parmakla gezinmeye geçilir
      if (!pz.locked && pz.s > 1.12) pzLock();
      if (pz.locked) pz.g = { type: "pan", x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx0: pz.tx, ty0: pz.ty, t0: 0, moved: true };
      return;
    }
    if (e.touches && e.touches.length) return;
    pz.g = null;
    if (!pz.locked) { if (pz.s > 1.12) pzLock(); else pzClose(); }
    else if (g && g.type === "pan" && !g.moved && Date.now() - g.t0 < 300) pzClose();
    else if (pz.s < 1.02) pzClose();
  };
  document.addEventListener("touchend", pinchEnd);
  document.addEventListener("touchcancel", pinchEnd);

  // Ziyaret kaydı ve "şu an sitede" sayacı
  track("pv", { d: device(), l: lang, r: document.referrer, p: location.pathname });
  setInterval(() => { if (!document.hidden) track("ping"); }, 120000);
}
