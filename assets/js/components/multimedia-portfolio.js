/* ==================================================================
   components/multimedia-portfolio.js — Portafolio Multimedia
   ------------------------------------------------------------------
   Datos: data.multimedia.items[] (única fuente, ver site-content.json).
   Presentación: fachada ligera (miniatura/placeholder + botón play).
   El iframe del proveedor SOLO se crea tras clic del usuario
   (lazy on-demand, sin autoplay con sonido, sin carga inicial).
   Si el proveedor no es incrustable, la tarjeta enlaza al original.
   ================================================================== */
import { esc, extAttrs } from "../utils/dom.js";
import { isVisible } from "../utils/validation.js";
import { resolveMediaItem } from "./media-provider.js";

const RATIO_CLASS = { "16:9": "ratio-16-9", "9:16": "ratio-9-16", "1:1": "ratio-1-1", "4:5": "ratio-4-5" };

export function createMultimedia(ctx) {
  const { data, i18n } = ctx;
  const { t, ui } = i18n;
  let jsonLdEl = null;
  let bound = false;

  function items() {
    const m = data.multimedia || {};
    return (m.items || []).filter(isVisible)
      .filter((it) => it.status !== "draft")
      .slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function card(item) {
    const resolved = resolveMediaItem(item);
    const title = t(item.title);
    const desc = t(item.description);
    const category = t(item.category);
    const tags = (item.tags || []).map((tg) => '<span class="chip">' + esc(tg) + "</span>").join("");
    if (!resolved) {
      /* Proveedor no compatible / URL inválida: tarjeta segura sin iframe */
      return '<article class="media-card reveal"><div class="media-facade ratio-16-9 media-fallback">' +
        '<span class="media-platform">' + esc(t(item.providerLabel) || "Media") + "</span>" +
        '<p class="media-unavailable">' + esc(ui("multimediaUnavailable")) + "</p></div>" +
        '<div class="media-body">' + (category ? '<p class="media-cat">' + esc(category) + "</p>" : "") +
        "<h3>" + esc(title) + "</h3>" + (desc ? "<p>" + esc(desc) + "</p>" : "") +
        '<a class="media-original" href="' + esc(item.url || "#") + '"' + extAttrs(true) + ">" +
        esc(ui("multimediaViewOriginal")) + " ↗</a></div></article>";
    }
    const ratio = RATIO_CLASS[resolved.aspectRatio] || "ratio-16-9";
    const thumb = resolved.thumbnail
      ? '<img src="' + esc(resolved.thumbnail) + '" alt="' + esc(title) + '" loading="lazy" width="480" height="360">'
      : '<span class="media-thumb-empty" aria-hidden="true"><span class="media-thumb-platform">' + esc(resolved.label) + "</span></span>";
    const facade = resolved.embeddable
      ? '<button type="button" class="media-facade ' + ratio + '" data-media-activate data-embed="' +
        esc(resolved.embedUrl) + '" data-provider="' + esc(resolved.provider) + '" aria-label="' +
        esc(ui("multimediaPlay") + ": " + title) + '">' + thumb +
        '<span class="media-platform">' + esc(resolved.label) + "</span>" +
        '<span class="media-play" aria-hidden="true">▶</span></button>'
      : '<div class="media-facade ' + ratio + '">' + thumb +
        '<span class="media-platform">' + esc(resolved.label) + "</span></div>";
    return '<article class="media-card reveal' + (item.featured ? " is-featured" : "") + '">' + facade +
      '<div class="media-body">' +
      (category ? '<p class="media-cat">' + esc(category) + "</p>" : "") +
      "<h3>" + esc(title) + "</h3>" + (desc ? "<p>" + esc(desc) + "</p>" : "") +
      (tags ? '<div class="chiprow">' + tags + "</div>" : "") +
      '<a class="media-original" href="' + esc(resolved.originalUrl) + '"' + extAttrs(true) + ">" +
      esc(ui("multimediaViewOriginal")) + " · " + esc(resolved.label) + " ↗</a>" +
      "</div></article>";
  }

  /* Reemplaza la fachada por el iframe (solo tras interacción). */
  function activate(btn) {
    const embed = btn.getAttribute("data-embed");
    if (!embed) return;
    const title = btn.getAttribute("aria-label") || "Multimedia";
    const wrap = document.createElement("div");
    wrap.className = btn.className.replace("media-facade", "media-player");
    const iframe = document.createElement("iframe");
    iframe.src = embed;
    iframe.title = title;
    iframe.loading = "lazy";
    iframe.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    wrap.appendChild(iframe);
    btn.replaceWith(wrap);
    iframe.focus();
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-media-activate]");
      if (btn) activate(btn);
    });
  }

  /* VideoObject solo con metadatos verificados (título+miniatura+embed). */
  function injectJSONLD(list) {
    if (jsonLdEl) { jsonLdEl.remove(); jsonLdEl = null; }
    const videos = list.map((it) => ({ item: it, r: resolveMediaItem(it) }))
      .filter((x) => x.r && x.r.thumbnail && t(x.item.title))
      .map((x) => ({
        "@type": "VideoObject",
        name: t(x.item.title), thumbnailUrl: x.r.thumbnail,
        embedUrl: x.r.embedUrl, url: x.r.originalUrl
      }));
    if (!videos.length) return;
    jsonLdEl = document.createElement("script");
    jsonLdEl.type = "application/ld+json";
    jsonLdEl.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: t((data.multimedia || {}).heading),
      hasPart: videos
    });
    document.head.appendChild(jsonLdEl);
  }

  function skillsHtml(m) {
    const skills = t(m.skills) || [];
    if (!Array.isArray(skills) || !skills.length) return "";
    return '<div class="pill-cloud media-skills reveal" aria-label="' + esc(t(m.heading)) + '">' +
      skills.map((s) => '<span class="pill pill-accent">' + esc(s) + "</span>").join("") + "</div>";
  }

  function renderPreview() {
    const m = data.multimedia || {};
    if (!isVisible(m) || !items().length) return "";
    bind();
    const featured = items().filter((it) => it.featured);
    const shown = (featured.length ? featured : items()).slice(0, 3);
    return '<section class="section multimedia-preview"><div class="container">' +
      ctx.renderer.sectionHead(m.previewEyebrow || m.eyebrow, m.previewHeading || m.heading, m.previewLead || m.lead) +
      skillsHtml(m) +
      '<div class="media-grid media-grid-preview">' + shown.map(card).join("") + "</div>" +
      '<div style="margin-top:26px" class="reveal"><a class="btn btn-primary" href="' +
      esc(ctx.router.toUrl("/multimedia")) + '">' + esc(t(m.ctaLabel)) + "</a></div>" +
      "</div></section>";
  }

  function renderPortfolio() {
    const m = data.multimedia || {};
    if (!isVisible(m)) return "";
    bind();
    const list = items();
    injectJSONLD(list);
    return '<section class="section" style="padding-top:calc(var(--header-h) + 56px)"><div class="container">' +
      ctx.renderer.sectionHead(m.eyebrow, m.heading, m.lead) +
      skillsHtml(m) +
      (list.length
        ? '<div class="media-grid">' + list.map(card).join("") + "</div>"
        : '<p class="lead">' + esc(ui("multimediaUnavailable")) + "</p>") +
      "</div></section>";
  }

  return { renderPreview, renderPortfolio };
}
