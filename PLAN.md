# Plan de posicionamiento — builders-sa.com

**Fecha del informe:** 10 de septiembre de 2026
**Fuentes:** Google Search Console (propiedad `sc-domain:builders-sa.com`, cuenta `infothebuilderssa@gmail.com`), Bing Webmaster Tools, Google Tag Manager. Todos los datos de este documento son los que muestran esas herramientas en vivo — no hay cifras estimadas ni inventadas.

---

## 1. Qué se ha hecho hoy

| Acción | Detalle | Estado |
|---|---|---|
| **Perfil de Bing Webmaster Tools creado** | Importado directamente desde Google Search Console (sin verificación manual). Sitio activo: `builders-sa.com/`, rol Administrador. | ✅ Hecho |
| **Sitemap enviado a Bing** | `https://builders-sa.com/sitemap.xml` enviado manualmente (la importación automática no lo trajo). | ✅ Enviado, en proceso (Bing tarda hasta 48h en procesar datos nuevos) |
| **Google Tag Manager creado e instalado** | Cuenta "S&A The Builders", contenedor `GTM-5KDNVWKB`. Snippet instalado en las 336 páginas del sitio (head + body), commit `590efbe`, desplegado a producción y verificado en vivo con el test oficial de GTM. | ✅ Hecho y verificado |

**Importante sobre Tag Manager:** el contenedor está **vacío de etiquetas** — es la "caja" donde a partir de ahora se pueden añadir mediciones (Google Analytics 4, conversión de WhatsApp, envíos de formulario, clics a llamada, etc.) sin tocar código cada vez. No he añadido ninguna etiqueta porque no tengo un ID de Google Analytics 4 ni una lista de eventos de conversión que quieras medir — es la primera decisión pendiente del plan (§4).

---

## 2. Situación actual — Google Search Console

Periodo con datos: **3 de agosto – 8 de septiembre de 2026** (Search Console solo conserva ~16 meses y muestra por defecto las últimas semanas).

### 2.1 Cifras globales
- **97 clics** / **3.230 impresiones** / **CTR medio 3 %** / **posición media 15,9** (página 2 de Google)
- **278 páginas indexadas** de 336 totales · **66 no indexadas**
- **0 problemas de seguridad**, **0 acciones manuales**

### 2.2 Quién te encuentra y cómo
- **España domina**: 68 de 97 clics, 2.170 de 3.230 impresiones.
- Tráfico internacional real pero con **CTR muy bajo**: Reino Unido tiene 277 impresiones pero solo 3 clics (~1 % CTR); Suecia, en cambio, convierte mejor (11 clics / 157 impresiones, ~7 % CTR). Esto encaja con la posición media de 15,9 — en la mayoría de idiomas apareces en página 2, donde casi nadie hace clic.
- **La home concentra casi todo**: 42 de 97 clics y 1.011 de 3.230 impresiones vienen de `builders-sa.com/`. El resto del tráfico está muy repartido entre decenas de páginas con 1-5 clics cada una.
- Página con caída reciente detectada por Google: `/servicios/reformas-integrales/` (−100 % impresiones recientes) — merece revisión.

### 2.3 Qué te busca la gente
De las 166 consultas registradas, las que más impresiones generan (pero 0 clics, señal de que rankeas pero muy abajo):
- "tow builder" — 55 impresiones, 0 clics
- "builders orihuela costa" — 52 impresiones, 0 clics
- "reformas integrales torrevieja" — 39 impresiones, 0 clics
- "construcciones y reformas daniel torrevieja" — 40 impresiones, 0 clics *(nombre de un competidor o negocio local; posible confusión de Google entre entidades — vale la pena vigilar, no es un error tuyo)*

Las que sí generan clics son mayoritariamente **marca** ("the builders", "builders sa") — señal de que quien ya te conoce te encuentra, pero la captación por búsquedas genéricas de servicio todavía no convierte en clics porque no estás en primera página.

### 2.4 Por qué 66 páginas no están indexadas
| Motivo | Páginas | Quién decide |
|---|---|---|
| Descubierta, aún sin indexar | 38 | Google (falta de "prioridad"/calidad percibida) |
| Rastreada, aún sin indexar | 18 | Google (contenido revisado pero no indexado) |
| No encontrada (404) | 7 | El propio sitio — URLs rotas |
| Con redirección | 3 | El propio sitio — normal si son redirecciones intencionadas |

Los 56 casos "decisión de Google" (38+18) son típicos en sitios con muchas páginas traducidas muy parecidas entre sí (mismo contenido en 7 idiomas) — Google prioriza indexar solo las versiones con más señales de calidad/enlaces. Los 7 errores 404 sí merecen revisión puntual.

### 2.5 Resultados enriquecidos (rich snippets)
- **170 rutas de exploración (breadcrumbs)** válidas, 0 con errores.
- **62 fragmentos de reseña (AggregateRating)** válidos, 0 con errores — esto confirma que el trabajo de la sesión anterior (añadir el `AggregateRating` 5.0★/14 reseñas al schema) se está leyendo correctamente.
- Core Web Vitals: **sin datos** — el sitio aún no tiene tráfico suficiente para que Google reporte esta métrica (no es un problema, es falta de volumen).

---

## 3. Diagnóstico — de dónde viene el problema

No es un problema de que Google no te vea (indexación, schema, sitemap, HTTPS, seguridad: todo correcto). El problema es de **posición**: con una posición media de 15,9 estás en la página 2 de resultados para la mayoría de búsquedas no-marca, y ahí el CTR es estructuralmente bajo (3 % de media, y en mercados como UK cae a ~1 %). Es decir: **te indexan bien, pero aún no ranqueas lo bastante alto como para que te hagan clic**, salvo cuando alguien ya busca tu marca por nombre.

Esto es coherente con un sitio de ~1 mes de vida en su dominio propio (migrado a `builders-sa.com` el 3 de agosto de 2026) — es la fase esperada, no una señal de que algo esté roto.

---

## 4. Plan de acción priorizado

### Prioridad alta (próximas 2 semanas)
1. **Decidir qué medir en Tag Manager y publicarlo.** Necesito de ti: ¿tienes ya una propiedad de Google Analytics 4 creada (ID `G-XXXXXXX`)? Si no, la creo yo. Después añado en GTM las etiquetas de conversión que más valgan para el negocio: clic a WhatsApp, clic a llamada, envío del formulario de presupuesto, reserva en cal.com. Sin esto, hoy no hay forma de saber qué páginas generan leads reales, solo qué páginas generan visitas.
2. **Arreglar los 7 errores 404** detectados en Search Console (enlaces internos o externos rotos) — impacto directo y rápido.
3. **Revisar por qué cayeron las impresiones de `/servicios/reformas-integrales/`** — es una página de servicio clave.
4. **Vigilar el procesamiento de Bing** (48h) y revisar el primer informe de rendimiento cuando esté disponible — hoy no hay histórico, es la línea base.

### Prioridad media (próximo mes)
5. **Reforzar autoridad de la home** con enlaces internos desde las páginas de servicio/zona hacia ella y viceversa — es la página que más tracciona, tiene sentido consolidarla como núcleo de enlazado interno.
6. **Contenido dirigido a los términos con impresiones pero 0 clics** ("reformas integrales torrevieja", "builders orihuela costa"): son búsquedas que ya te muestran, solo falta subir posición — candidatos claros para reforzar en el copy de esas páginas concretas en vez de crear contenido nuevo desde cero.
7. **Revisar el idioma inglés especialmente**: es el mercado con más impresiones fuera de España (277) pero el CTR más bajo (~1 %) — probablemente title/meta description poco atractivos para ese público o posición aún más baja que la media general en ese idioma. Comparar posición media filtrando solo por Reino Unido.
8. **Consolidar señales en las 66 páginas no indexadas**: en vez de pedir indexación forzada, revisar si esas páginas (sobre todo las traducciones menos visitadas) tienen contenido suficientemente diferenciado o si conviene fusionarlas/enlazarlas mejor.

### Prioridad baja / seguimiento (trimestral)
9. Investigar la aparición de "construcciones y reformas daniel torrevieja" en las consultas — confirmar que no hay confusión de listing en Google Business Profile con otro negocio.
10. Revisar Core Web Vitals en cuanto haya volumen de tráfico suficiente para que Google lo reporte.
11. Repetir este informe cada 4-6 semanas para medir si la posición media (15,9 hoy) y el CTR (3 % hoy) mejoran — son las dos métricas que mejor explican la situación actual.

---

## 5. Pendiente de una decisión tuya

- **ID de Google Analytics 4** (o autorización para crear uno nuevo) — bloquea el punto 1 del plan.
- **Qué acciones cuentan como "conversión"** para el negocio (¿solo WhatsApp/llamada, o también reserva de visita técnica y envío de formulario?) — define qué etiquetas se configuran en GTM.
- Los pendientes ya conocidos de sesiones anteriores (NIF en aviso legal, tercer teléfono sin identificar en Facebook, cambio de nombre de la página de Facebook) siguen abiertos y no se han tocado en esta sesión.
