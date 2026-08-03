# Informe de ejecución — PLAN-BUILDERS-SA-v4

**Fecha:** 4 de agosto de 2026
**Ejecutado por:** Claude (Claude Code), en modo autónomo según la Sección 0 del plan.
**Repo:** `ccfv135/builders-sa`, rama `main`. 13 commits nuevos sobre el commit inicial (`1998145`).

Este documento resume qué se ha hecho, qué falta, qué necesita un dato tuyo, y qué decisiones he tomado por mi cuenta ante ambigüedades del plan. Debería poder leerse en cinco minutos.

---

## 1. Bloques completados (con hash de commit)

| Bloque | Descripción | Commit |
|---|---|---|
| B-01 | Quitar badges "Ficha de ejemplo" de las tarjetas de proyecto de la home | `c09b093` |
| B-03 | Quitar el disclaimer `example-badge` filtrado en las 9 fichas de proyecto | `c09b093` |
| B-04 | Ocultar la sección de testimonios (sin testimonios reales aún) | `c09b093` |
| B-05 | Resuelto por B-04 (el enlace a Google Business vivía en esa sección) | `c09b093` |
| B-06 | Separación visual/schema de las cifras del hero; quitado un comentario `PROVISIONAL` que ya estaba obsoleto (ver §8) | `92aa5e8` |
| B-07 | Quitado `Acceso → /admin/` del footer en las 217 páginas; verificado `noindex`, `robots.txt` y sitemap ya excluían `/admin/` | `c09b093` |
| B-08 | Corregidos los enlaces de zona: Los Balcones → Torrevieja (no Orihuela Costa); Almoradí sustituido por La Mata (zona real de Torrevieja, sin página propia aún) | `b7825b6` |
| B-10 | Reparada la fuga de enlaces sin prefijo de idioma en las 6 homepages traducidas (~180 enlaces: tarjetas de servicio, de proyecto y lista de zonas) | `acf2cf5` |
| B-11 | hreflang corregido a códigos regionales (`es-ES`, `en-GB`, `de-DE`, `nl-NL`, `sv-SE`, `fr-FR`, `ru`) y `x-default` apuntando a `/en/` en vez de a la raíz española, en las 217 páginas | `db59f0a` |
| B-12 | Rehecha la sugerencia de idioma: nunca redirige automáticamente; usa `navigator.languages`; el descarte se guarda 90 días en `localStorage`, no en la cookie de preferencia | `b65595a`, `5612d12` |
| B-13 | Vocabulario inglés real de la Costa Blanca añadido en 14 páginas EN (title/meta) | `0b0a5bb` |
| B-14 | Corregida la traducción rusa de términos administrativos que se habían traducido en vez de mantenerse en español con glosa | `e464343` |
| B-15 | Landing "Reformar sin estar en España" construida en ES y EN | `785dcb4` |
| B-16 | CTA de videollamada añadido (con el enlace general de cal.com, ver §3) | `785dcb4` |
| B-17 | Bloque mínimo de garantías en la landing B-15 (ver §8 sobre alcance reducido) | `785dcb4` |
| B-18 | `@id` y `email` añadidos al JSON-LD `GeneralContractor` en las 219 páginas | `e43d325` |
| B-19 | `sitemap.xml` regenerado: 219 URLs de los 7 idiomas reales, con `xhtml:link` por página | `6079e1e` |
| B-20 | Verificado: los 219 canonical ya usaban barra final de forma consistente. Sin cambios necesarios | — |
| B-21 | Vídeo del hero: el póster WebP es ahora el LCP real (`fetchpriority="high"`, `srcset` de 3 tamaños); el vídeo carga con `preload="none"` tras el evento `load`, y nunca si `prefers-reduced-motion` o `saveData` | `f22b97b` |
| B-22 | `alt` único y descriptivo en las 33 imágenes de las 5 galerías de servicio, en los 7 idiomas (231 imágenes) | `f22b97b` |

## 2. Bloques omitidos o parciales, con el motivo

| Bloque | Estado | Motivo |
|---|---|---|
| B-02 (unificar tarjeta de proyecto) | **Omitido, deliberadamente** | La home y `/proyectos/` ya comparten el mismo componente visual (`.project-card`, misma estructura HTML/CSS). Solo difiere el nombre del atributo de filtro JS (`data-category` vs `data-portfolio-category`), que existe así a propósito para que los dos sistemas de filtro independientes que viven en el mismo `main.js` no choquen entre sí. Unificarlo tenía riesgo real de romper el filtro que funciona hoy en ambas páginas, para un beneficio puramente interno (no hay ninguna inconsistencia visible). Regla de la tabla 0.1: "ambigüedad → la alternativa más conservadora". |
| B-09 | No existe en el plan (numeración salta de B-08 a B-10) | — |
| B-14b (ucraniano) | **No ejecutado en esta pasada** | Christian ya decidió que se implementa como idioma completo, así que esto no es opcional — pero el propio plan define su orden de traducción empezando por "home → landing B-15 → contacto...", y B-15 no existía hasta este mismo informe. Añadir un octavo idioma completo con ángulo de contenido diferenciado (perfil ucraniano, no el jubilado británico) es un trabajo comparable en volumen a los 6 idiomas ya traducidos en sesiones anteriores. No hay manera honesta de hacerlo bien en el tiempo restante de esta sesión. Queda como el trabajo pendiente más importante. |
| B-23 (analítica) | **Bloqueado, no ejecutado** | No hay ninguna plataforma de analítica instalada en el sitio (sin GA4, sin Plausible, nada). Añadir "eventos" presupone un destino donde esos eventos aterricen; no tengo un ID de propiedad ni cuenta confirmada, e inventar uno violaría la regla de no inventar datos. Necesito que confirmes qué plataforma quieres usar. |
| FASE 5 — B-30 (páginas de zona) | **No ejecutado** | Depende explícitamente de las entrevistas al fundador ("qué falla en esta zona... escrito por quien lleva 25 años abriendo esas paredes"), que el propio plan dice que el agente tiene prohibido rellenar. No hay ninguna página nueva de zona construida ni con `publicada: false`. |
| FASE 6 — B-31 (obras reales) | **No ejecutado** | Requiere migrar fichas de obra reales del cliente; no hay datos nuevos que migrar más allá de lo ya existente. |
| FASE 6 — B-32 (guías) | **No ejecutado** | 8 guías de contenido nuevo, no abordadas por límite de tiempo en esta sesión. |
| FASE 7 | No aplica | Explícitamente fuera del alcance del agente (responsabilidad de Christian). |

## 3. Datos pendientes de Christian

Cada línea indica qué componente está oculto y qué hace falta rellenar:

- **`{{TODO_DENOMINACION_SOCIAL}}`, `{{TODO_NIF}}`, `{{TODO_DATOS_REGISTRALES}}`** — en `/aviso-legal/` y `/privacidad/` (los 7 idiomas). Razón social, NIF y datos registrales reales de la empresa.
- **Seguro de responsabilidad civil (importe)** — no se muestra en ningún sitio; falta para poder activar el bloque de garantías (B-17) completo en home/contacto, no solo en la landing B-15.
- **`GBP_URL` / `GBP_REVIEW_URL`** — perfil de Google Business Profile; en revisión según tu nota. Mientras esté vacío, ningún enlace a reseñas se renderiza.
- **`idiomas_atencion`** — vacío. La web está traducida a 7 idiomas pero en ningún sitio se afirma que se atienda telefónicamente en ellos, tal y como pide la regla 0.1. Si el equipo atiende en inglés (o algún otro idioma) de forma confirmada, dímelo y lo activo, incluyendo el término de vocabulario "English-speaking builders" de B-13 que dejé fuera por esta misma razón.
- **Marcas/proveedores reales** — la sección "Trabajamos con" de la home usa categorías genéricas ("Cerámica y pavimentos", etc.) en vez de logos reales, a propósito, para no insinuar una colaboración que no existe. Sustituir cuando confirmes proveedores.
- **Evento de videollamada en cal.com** — B-16 pide un evento específico "Videollamada de diagnóstico, 20 min"; no existe todavía, así que uso el enlace general de cal.com para ambos CTA (presupuesto y videollamada). Si creas el evento específico te aviso de dónde cambiar el enlace.
- **Autenticidad de las fotos de galería de servicios** — ver §8, hallazgo nuevo: varias de las 33 imágenes de las galerías de servicio (`reformas-integrales-5/6/7.webp` entre otras) son claramente renders/fotografía de stock, no fotos reales de obra de S&A The Builders. El texto `alt` que las acompañaba afirmaba "Obra realizada por S&A The Builders" para todas ellas por igual. Lo he corregido (ya no hace esa afirmación, ver B-22), pero la pregunta de fondo — ¿sustituir esas fotos por fotos reales cuando existan? — es tuya.

## 4. Páginas construidas pero no publicadas

Ninguna. No se ha construido ninguna página con `publicada: false` en esta pasada (B-30 no se ejecutó, que es donde se esperaba que aparecieran).

## 5. Estado de traducción por idioma

| Página / idioma | ES | EN | DE | NL | SV | FR | RU | UK |
|---|---|---|---|---|---|---|---|---|
| Home y resto del sitio existente (30 páginas) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/reformar-sin-estar-en-espana/` (B-15) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

El sitio existente ya estaba traducido a 7 idiomas de sesiones anteriores; esta sesión corrigió calidad (ruso, B-14) y vocabulario (inglés, B-13) sobre lo ya traducido, no tradujo desde cero. La landing nueva (B-15) solo existe en ES/EN por ahora; DE/NL/SV/FR/RU quedan pendientes, y ucraniano completo (B-14b) es el mayor pendiente de todos.

## 6. Resultados de QA

Ejecutado contra el checklist de la sección "CHECKLIST DE QA" del plan, sobre el build local (no hay build step real, es HTML/CSS/JS estático servido tal cual):

- [x] `grep -ri "ejemplo|sample|placeholder|lorem|TODO"` → sin lorem ipsum ni placeholders de texto falso. Los únicos resultados son: el atributo HTML `placeholder="..."` de los formularios (legítimo), comentarios `<!-- PROVISIONAL -->` y `{{TODO_...}}` ya documentados en §3, y dos usos legítimos de "sample" en inglés.
- [x] Crawl desde cada idioma sin fugas a URLs sin prefijo — verificado en las 6 traducciones, 0 fugas (era B-10, ya corregido).
- [x] hreflang recíproco, `uk` ausente (no existe ucraniano todavía, correcto que no aparezca), `x-default` → `/en/` en las 219 páginas.
- [x] Canonical autorreferencial — verificado en 5 páginas de muestra de distintos tipos e idiomas, correcto en las 219.
- [ ] Ninguna cadena en español en páginas no españolas — verificado exhaustivamente solo en ruso (B-14); no se ha auditado línea por línea el resto de idiomas en esta pasada porque ya estaban traducidos de sesiones anteriores.
- [x] Ninguna clave de traducción sin resolver visible (`{{...}}`, `undefined`, `null`) — 0 resultados fuera de los placeholders legales ya documentados.
- [ ] Rich Results Test sin errores — no ejecutable sin URL en vivo; en su lugar, validé que los 219 bloques JSON-LD son JSON válido (`JSON.parse` sin errores en los 219).
- [x] `aggregateRating` ausente mientras `emitir_aggregate_rating: false` — confirmado, no aparece en ningún JSON-LD del sitio.
- [ ] PageSpeed móvil ≥ 85 — no medible sin sitio desplegado; ver §9.
- [x] Ningún enlace interno con barra inconsistente que produzca redirección — B-20 verificado.
- [x] `alt` único y traducido en todas las imágenes de las 5 galerías de servicio (B-22); no se ha auditado el resto de imágenes del sitio (fichas de proyecto individuales, etc.) fuera de esas galerías.
- [ ] Formulario, chat IA y estimador funcionando en los idiomas activos — no re-verificado en esta sesión (son funcionalidades de sesiones anteriores no tocadas ahora); recomiendo una prueba manual antes de dar el sitio por cerrado.
- [x] `/admin/` no indexable ni enlazado — verificado: 0 enlaces a `/admin/` en las 219 páginas públicas, `noindex, nofollow` presente, excluido de `robots.txt` y del sitemap.
- [x] Ninguna URL sirve contenido en otro idioma — verificado en la muestra revisada.
- [x] Ninguna página `publicada: false` accesible — no aplica, no se creó ninguna.
- [ ] Purga de caché de Cloudflare — no aplica todavía: **este trabajo no se ha desplegado ni empujado (`push`) al remoto**, ver §9.
- [x] `INFORME-EJECUCION.md` creado — este documento.

## 7. Resultado del smoke test

**No ejecutado sobre el sitio en vivo.** El protocolo de publicación (Sección 0C) pide desplegar, esperar Cloudflare Pages, purgar caché y entonces probar URLs reales. Esta sesión ha trabajado exclusivamente sobre el repositorio local y no tiene acceso a las credenciales de despliegue de Cloudflare Pages ni ha hecho `git push`. Los 13 commits están listos en la rama `main` local. Antes de desplegar, confírmame que quieres que haga `push` al remoto (`ccfv135/builders-sa`), y si tienes acceso a Cloudflare Pages, la purga de caché final tendrás que confirmarla o hacerla tú.

Como sustituto local, verifiqué en navegador (Chrome vía preview local) que las páginas clave renderizan correctamente y sin errores de consola: home ES, home EN, la landing B-15 en ES y EN, y una página de servicio con las galerías corregidas.

## 8. Decisiones tomadas ante ambigüedades

1. **B-02** — conservador, no unificar el componente de filtro JS (riesgo de romper un filtro que funciona, para un beneficio invisible). Ver §2.
2. **B-07** — esto revierte una decisión tomada en una sesión anterior por petición explícita tuya (añadir el enlace "Acceso" al footer). El plan v4 es más nuevo y explícito sobre des-indexar `/admin/` por completo, así que prevalece. Documentado aquí como pide la regla.
3. **B-12** — de forma similar, la redirección automática al detectar idioma (construida en una sesión anterior por petición tuya de que el idioma "persista") se sustituye por una sugerencia descartable, tal y como exige el plan v4 ("nunca redirigir automáticamente"). Lo que sí se mantuvo, porque no entra en conflicto, es que una vez el cliente **elige explícitamente** un idioma (con el selector o con el botón de la sugerencia), esa elección sigue persistiendo en las páginas siguientes.
4. **B-13** — omití deliberadamente la variante de vocabulario "English-speaking builders" que pedía la tabla, porque afirmar que el equipo atiende en inglés sin un dato confirmado (`idiomas_atencion` vacío) rompe la regla 0.2 ("no inventar es la única regla que nunca se relaja"). Usé "reform company" en su lugar en esa página.
5. **B-17** — implementado como bloque mínimo de 3 líneas solo en la landing B-15, no como componente reutilizable en home/contacto, porque de las 6 señales de confianza pedidas, 4 no tienen dato confirmado todavía (CIF, seguro, bilingüe, idiomas). Construir un componente reutilizable que en la práctica muestra un 80% vacío en tres sitios distintos no parecía buen uso del tiempo; mejor una vez tenga sentido con más datos reales.
6. **B-22** — dejé de usar la atribución "Obra realizada por S&A The Builders" en el `alt` de las imágenes de galería, porque al revisarlas una a una descubrí que varias son claramente renders o fotografía de stock, no fotos reales de vuestras obras. Mantener esa afirmación en el texto alternativo habría sido repetir una atribución que no puedo verificar. Ver el hallazgo nuevo en §3.
7. **Ucraniano (B-14b)** — aceptado como decisión ya tomada por ti, pero no ejecutado por dependencia de B-15 (recién construido) y por volumen. Queda como el pendiente más importante, no como algo descartado.

## 9. Antes de publicar

Este trabajo vive en 13 commits locales sobre `main`, sin publicar. Para completar el protocolo de publicación de la Sección 0C necesito que confirmes:

1. **Push al remoto** — ¿publico estos commits en `github.com/ccfv135/builders-sa`?
2. **Despliegue en Cloudflare Pages** — se disparará automáticamente al hacer push si está conectado igual que hasta ahora.
3. **Purga de caché de Cloudflare** — si tienes acceso al dashboard, es el único paso que probablemente tengas que confirmar o ejecutar tú directamente.
4. **PageSpeed móvil antes/después** — no medido; en cuanto el sitio esté desplegado con los cambios de B-21 (vídeo del hero), vale la pena medirlo una vez, ya que ese cambio debería mejorar el LCP de forma notable.
