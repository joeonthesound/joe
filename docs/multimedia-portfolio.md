# Portafolio Multimedia — guía técnica

Extensión natural del sitio: sin build, sin dependencias nuevas, sin backend.
Todo el contenido vive en `data/site-content.json` (regla de oro del proyecto).

## Arquitectura

| Pieza | Archivo | Rol |
|---|---|---|
| Manifiesto de contenido | `data/site-content.json` → clave `multimedia` | Única fuente de datos: textos localizados + `items[]` |
| Resolución de proveedores | `assets/js/components/media-provider.js` | URL → proveedor/ID/embed seguro (allowlist) |
| Presentación | `assets/js/components/multimedia-portfolio.js` | Fachada lazy, grid, preview en home, JSON-LD |
| Bloques SPA | `assets/js/core/renderer.js` → `multimediaPreview`, `multimediaPortfolio` | Conecta bloques con rutas del JSON |
| Arranque | `assets/js/app.js` → `ctx.multimedia` | Composición de módulos |
| Estilos | `assets/css/main.css` → sección «PORTAFOLIO MULTIMEDIA» | Tokens existentes, responsive, ratios |
| Rutas | `routes["/multimedia"]`, `routes["/inicio"]` (+`multimediaPreview`) | Página + CTA en home |
| SEO por ruta | `seoByRoute["/multimedia"]`, `sitemap.xml` | Description localizada (router) + 8 URLs |

Rutas públicas (SPA, History API): `/{es,br,en,fr,de,ar,zh,ja}/multimedia`.
El Worker (`_worker.js`) ya sirve la carcasa de idioma para subrutas conocidas;
no requirió cambios. En local, abre `http://localhost:8000/es/` y navega desde
el menú (un servidor estático simple no resuelve `/es/multimedia` directo,
igual que ocurre con `/es/proyectos`).

## Registro multimedia (`multimedia.items[]`)

```json
{
  "id": "youtube-003",
  "provider": "youtube",
  "url": "https://www.youtube.com/watch?v=cFAvf2oLWyY",
  "providerId": "cFAvf2oLWyY",
  "title":       { "es": "…", "br": "…", "en": "…", "fr": "…", "de": "…", "ar": "…", "zh": "…", "ja": "…" },
  "description": { "es": "…", "en": "…" },
  "category":    { "es": "…", "en": "…" },
  "tags": ["YouTube", "Video"],
  "thumbnail": "https://i.ytimg.com/vi/cFAvf2oLWyY/hqdefault.jpg",
  "publishedAt": null,
  "status": "published",
  "order": 3,
  "aspectRatio": "16:9",
  "featured": true,
  "embeddable": true
}
```

Campos: `publishedAt` en ISO (`"2026-01-31"`) o `null` si no es verificable —
nunca inventar fechas/títulos/resultados. `status:"draft"` oculta el recurso.
`featured:true` lo incluye en la vista previa del home (máx. 3).
`aspectRatio`: `16:9` horizontal, `9:16` vertical, `1:1`, `4:5`.

## Agregar contenido (solo editar el JSON)

Validar siempre después: `python -m json.tool data/site-content.json > /dev/null && echo OK`

### YouTube
Duplica un registro, cambia `id`/`order`, y pon:
`"provider":"youtube"`, `"url":"https://www.youtube.com/watch?v=<ID>"`,
`"providerId":"<ID de 11 caracteres>"`, `"aspectRatio":"16:9"`,
`"thumbnail":"https://i.ytimg.com/vi/<ID>/hqdefault.jpg"`.

### Instagram
`"provider":"instagram"`, `"url":"https://www.instagram.com/p/<SHORTCODE>/"`,
`"providerId":"<SHORTCODE>"`, `"aspectRatio":"9:16"`, `"thumbnail":""`.
Instagram no ofrece miniatura pública estable sin token: la tarjeta muestra
una fachada neutra con la plataforma. El embed usa `/p/<id>/embed/captioned/`;
algunas publicaciones restringen el embed — el enlace «Ver publicación
original» siempre está presente como alternativa.

### TikTok
`"provider":"tiktok"`, `"url":"https://www.tiktok.com/@usuario/video/<ID_NUMÉRICO>"`,
`"providerId":"<ID_NUMÉRICO>"`, `"aspectRatio":"9:16"`, `"thumbnail":""`.

### Vimeo / archivo directo / otro
Vimeo: `"provider":"vimeo"`, URL `https://vimeo.com/<ID_NUMÉRICO>`, `16:9`.
Archivo directo u otra plataforma: hoy **no** se genera iframe (por diseño de
seguridad). La tarjeta se presenta con enlace externo seguro. Para soportar
un proveedor nuevo: añade una entrada en `PROVIDERS` de
`media-provider.js` (hosts permitidos, `extractId`, `embedUrl`, patrón de ID
en `ID_PATTERNS`) + su prueba en el resolver. Nunca pegues HTML/iframes en el JSON.

## Seguridad (cómo está garantizado)

- El `src` del iframe **nunca** viene de la URL cruda: se construye desde
  plantillas fijas (`youtube-nocookie.com`, `instagram.com`, `tiktok.com`,
  `player.vimeo.com`) + ID validado por regex.
- Solo `https:` y hosts de la allowlist. `provider`/`providerId` del registro
  deben coincidir con lo extraído de la URL; si no, no hay embed.
- Todo texto del JSON se escapa con `esc()` antes de insertarse (anti-XSS).
- Sin tokens ni claves en cliente. Sin HTML arbitrario desde el manifiesto.

## Rendimiento

- Carga inicial: **cero iframes**. Cada tarjeta es una fachada (miniatura
  `loading="lazy"` o placeholder CSS) con dimensiones por `aspect-ratio`
  (sin CLS). El iframe se crea solo tras clic, un recurso cada vez.
- Sin autoplay con sonido, sin scripts externos nuevos, sin dependencias.

## Accesibilidad

Botón de reproducción real (`<button>`) con `aria-label` localizado
(`languages.<idioma>.multimediaPlay`), foco visible, `iframe title`
localizado, enlace original siempre disponible, `prefers-reduced-motion`
respetado por los estilos globales existentes.

## SEO

- `routes["/multimedia"].title` localizado → `<title>` vía router.
- `seoByRoute["/multimedia"].description` → meta description localizada.
- Canonical dinámico del router; hreflang en carcasas y en `sitemap.xml`
  (8 URLs `/xx/multimedia` con alternates).
- JSON-LD `CollectionPage` + `VideoObject` inyectado solo cuando hay
  metadatos verificados (título + miniatura + embed). Hoy: el video de
  YouTube. Instagram queda fuera hasta tener miniatura verificable.

## Categorías, destacados y traducciones

- Categoría: texto localizado en `category` de cada registro (sin taxonomía
  rígida todavía; con 3 recursos no hay filtros — añadirlos solo cuando el
  catálogo crezca, agrupando por `category`/`tags`).
- Destacado en home: `"featured": true` (la preview toma hasta 3).
- Nueva traducción: añade la clave de idioma en `title`/`description`/
  `category` y en `multimedia.*`; lo que falte cae a es/en (respaldo `i18n.t`).
- Textos de interfaz: `languages.<idioma>.multimediaPlay`,
  `multimediaViewOriginal`, `multimediaUnavailable`.

## Solución de problemas

| Síntoma | Causa probable | Fix |
|---|---|---|
| Tarjeta sin botón play | URL fuera de allowlist o ID inválido | Revisa `url`/`providerId`; quedará tarjeta+enlace |
| Embed de Instagram en blanco | La publicación restringe embeds | Usa «Ver publicación original»; o `"embeddable": false` |
| No aparece en home | `featured:false` o ya hay 3 destacados | Ajusta `featured`/`order` |
| No aparece en la página | `status:"draft"` o `visible:false` | Corrige el registro |
| Título en español en otro idioma | Falta la clave de ese idioma | Añádela; el fallback es/en es el comportamiento previsto |

## Estado de los 3 recursos iniciales (verificado 2026-12-01)

| # | Recurso | Verificación | Embed |
|---|---|---|---|
| 001 | instagram.com/p/DX_KBDJJK_8 | oEmbed público: es Reel, sin título público | Fachada + iframe IG bajo demanda |
| 002 | instagram.com/p/DVn4_44FXjB | oEmbed público: es Reel, sin título público | Fachada + iframe IG bajo demanda |
| 003 | youtube.com/watch?v=cFAvf2oLWyY | oEmbed: «MEMENTO AMORIS Ft Luna», autor Joe, miniatura HQ | Fachada con miniatura + iframe youtube-nocookie |
| 004 | instagram.com/p/DgGWirGp3Kk | oEmbed público: es Reel, sin título público | Fachada + iframe IG bajo demanda |
| 005 | instagram.com/p/DdMo1XeJkdc | oEmbed público: es Reel, sin título público | Fachada + iframe IG bajo demanda |
| 006 | instagram.com/p/Daa9BwFpHJP | oEmbed público: es Reel, sin título público | Fachada + iframe IG bajo demanda |

Propósito comercial de la sección: demostrar con trabajo real las habilidades
contratables del autor. El copy localizado (`multimedia.lead`,
`multimedia.previewLead`, `multimedia.skills` y la descripción de cada
recurso) lo expresa sin inventar clientes ni resultados: planificación y
preproducción, dirección y filmmaking, edición de video, postproducción,
IA aplicada a la producción, dirección creativa, estrategia de contenido y
storytelling audiovisual. Esas habilidades ya constan en el sitio
(`expertise.cards`: «Producción creativa y audiovisual», «IA aplicada y
automatización»). La lista visible de habilidades se edita en
`multimedia.skills` (array por idioma); se muestra como nube de pastillas
en la página y en la vista previa del home.

Los títulos de Instagram son etiquetas neutras editables («Reel de
Instagram · 001/002»): no se inventaron títulos ni descripciones.
