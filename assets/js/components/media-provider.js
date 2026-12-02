/* ==================================================================
   components/media-provider.js — resolución segura de proveedores
   ------------------------------------------------------------------
   Convierte una URL pública en un embed SOLO si la plataforma está
   en la lista permitida y el ID extraído es válido. Nunca se usa la
   URL cruda como src de iframe: la URL de embed se construye aquí,
   desde plantillas fijas + ID validado. Todo lo demás se presenta
   como tarjeta con enlace externo (sin iframe).
   Agregar un proveedor = una entrada en PROVIDERS + su regex de ID.
   ================================================================== */

const ID_PATTERNS = {
  youtube: /^[A-Za-z0-9_-]{11}$/,
  instagram: /^[A-Za-z0-9_-]{5,30}$/,
  tiktok: /^\d{8,25}$/,
  vimeo: /^\d{6,15}$/
};

const PROVIDERS = {
  youtube: {
    label: "YouTube",
    hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"],
    aspectRatio: "16:9",
    extractId(url) {
      if (url.hostname === "youtu.be") return url.pathname.split("/")[1] || "";
      if (url.pathname === "/watch") return url.searchParams.get("v") || "";
      const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
      return m ? m[1] : "";
    },
    embedUrl(id) { return "https://www.youtube-nocookie.com/embed/" + id; },
    thumbnail(id) { return "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"; }
  },
  instagram: {
    label: "Instagram",
    hosts: ["instagram.com", "www.instagram.com"],
    aspectRatio: "9:16",
    extractId(url) {
      const m = url.pathname.match(/^\/(?:p|reel|reels|tv)\/([^/?#]+)/);
      return m ? m[1] : "";
    },
    embedUrl(id) { return "https://www.instagram.com/p/" + id + "/embed/captioned/"; },
    thumbnail() { return ""; } /* IG no ofrece miniatura pública estable sin token */
  },
  tiktok: {
    label: "TikTok",
    hosts: ["tiktok.com", "www.tiktok.com"],
    aspectRatio: "9:16",
    extractId(url) {
      const m = url.pathname.match(/\/video\/(\d+)/);
      return m ? m[1] : "";
    },
    embedUrl(id) { return "https://www.tiktok.com/embed/v2/" + id; },
    thumbnail() { return ""; }
  },
  vimeo: {
    label: "Vimeo",
    hosts: ["vimeo.com", "www.vimeo.com", "player.vimeo.com"],
    aspectRatio: "16:9",
    extractId(url) {
      const m = url.pathname.match(/\/(?:video\/)?(\d+)/);
      return m ? m[1] : "";
    },
    embedUrl(id) { return "https://player.vimeo.com/video/" + id; },
    thumbnail() { return ""; }
  }
};

/** ¿La URL es https y de un host permitido para `provider`? */
function isAllowedHost(provider, url) {
  return provider && PROVIDERS[provider].hosts.indexOf(url.hostname.toLowerCase()) > -1;
}

/**
 * Resuelve una URL pública. Devuelve null si no es segura/conocida.
 * Resultado: { provider, providerId, embedUrl, originalUrl, aspectRatio }
 */
export function parseMediaUrl(rawUrl) {
  let url;
  try { url = new URL(String(rawUrl || "").trim()); } catch { return null; }
  if (url.protocol !== "https:") return null;
  for (const key of Object.keys(PROVIDERS)) {
    if (!isAllowedHost(key, url)) continue;
    const id = PROVIDERS[key].extractId(url);
    if (!id || !ID_PATTERNS[key].test(id)) return null;
    return {
      provider: key,
      providerId: id,
      embedUrl: PROVIDERS[key].embedUrl(id),
      originalUrl: url.href,
      aspectRatio: PROVIDERS[key].aspectRatio
    };
  }
  return null;
}

/**
 * Resuelve un registro del manifiesto (data.multimedia.items[]).
 * La URL manda: provider/providerId del registro solo se aceptan si
 * coinciden con lo extraído de la URL. Sin coincidencia => sin embed.
 */
export function resolveMediaItem(item) {
  if (!item || !item.url) return null;
  const parsed = parseMediaUrl(item.url);
  if (!parsed) return null;
  if (item.provider && item.provider !== parsed.provider) return null;
  if (item.providerId && item.providerId !== parsed.providerId) return null;
  const provider = PROVIDERS[parsed.provider];
  return {
    ...parsed,
    label: provider.label,
    thumbnail: item.thumbnail || provider.thumbnail(parsed.providerId) || "",
    aspectRatio: item.aspectRatio || parsed.aspectRatio,
    embeddable: item.embeddable !== false
  };
}

export function providerLabel(key) {
  return PROVIDERS[key] ? PROVIDERS[key].label : "";
}
