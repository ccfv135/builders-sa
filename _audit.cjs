const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const files = execSync('find . -name index.html -not -path "./.git/*"', { encoding: 'utf8' }).trim().split('\n').filter(Boolean).map(f => f.replace(/^\.\//, ''));
const pageSet = new Set(files.map(f => '/' + f.replace(/index\.html$/, '')));

const issues = { brokenLinks: [], brokenImgs: [], badJson: [], hreflangMiss: [], canonicalBad: [], dupTitles: {}, dupDescs: {}, titleLen: [], noAlt: [], langMismatch: [] };
const inboundLinks = new Map();

for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const myPath = '/' + f.replace(/index\.html$/, '');

  // 1. Internal links resolve
  const hrefs = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map(m => m[1]);
  for (const h of hrefs) {
    if (h.startsWith('/assets/')) {
      if (!fs.existsSync(h.slice(1))) issues.brokenLinks.push(`${f} -> ${h}`);
      continue;
    }
    const norm = h.endsWith('/') ? h : h + '/';
    if (!pageSet.has(norm) && !h.match(/\.(xml|txt|css|js|webp|png|svg|jpg)$/)) {
      issues.brokenLinks.push(`${f} -> ${h}`);
    } else if (pageSet.has(norm)) {
      inboundLinks.set(norm, (inboundLinks.get(norm) || 0) + 1);
    }
  }

  // 2. Images exist + alt
  for (const m of html.matchAll(/<img([^>]*)>/g)) {
    const src = (m[1].match(/src="([^"]+)"/) || [])[1];
    if (src && src.startsWith('/') && !fs.existsSync(src.slice(1))) issues.brokenImgs.push(`${f} -> ${src}`);
    if (!/alt=/.test(m[1])) issues.noAlt.push(`${f}: ${(src||'').slice(0,60)}`);
  }

  // 3. JSON-LD
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { issues.badJson.push(`${f}: ${e.message.slice(0,60)}`); }
  }

  // 4. hreflang targets exist (skip external domain prefix)
  for (const m of html.matchAll(/hreflang="[^"]+" href="https:\/\/builders-sa\.com(\/[^"]*)"/g)) {
    const p = m[1].endsWith('/') ? m[1] : m[1] + '/';
    if (!pageSet.has(p)) issues.hreflangMiss.push(`${f} -> ${m[1]}`);
  }

  // 5. Canonical self-reference
  const canon = (html.match(/rel="canonical" href="https:\/\/builders-sa\.com(\/[^"]*)"/) || [])[1];
  if (canon !== undefined) {
    const cp = canon.endsWith('/') ? canon : canon + '/';
    if (cp !== myPath) issues.canonicalBad.push(`${f}: canonical=${canon}`);
  } else if (!f.startsWith('admin/')) {
    issues.canonicalBad.push(`${f}: SIN canonical`);
  }

  // 6. Titles/descs
  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [,''])[1].trim();
  const desc = (html.match(/name="description" content="([^"]*)"/) || [,''])[1];
  if (title) (issues.dupTitles[title] = issues.dupTitles[title] || []).push(f);
  if (desc) (issues.dupDescs[desc] = issues.dupDescs[desc] || []).push(f);
  if (title.length > 70) issues.titleLen.push(`${f}: title ${title.length} chars`);
  if (desc && (desc.length < 70 || desc.length > 165)) issues.titleLen.push(`${f}: desc ${desc.length} chars`);

  // 7. lang attribute vs directory
  const lang = (html.match(/<html lang="([^"]+)"/) || [])[1];
  const dirLang = (f.match(/^(en|de|nl|sv|fr|ru|uk)\//) || [])[1] || 'es';
  if (lang && lang !== dirLang && !f.startsWith('admin/')) issues.langMismatch.push(`${f}: lang=${lang} dir=${dirLang}`);
}

// Orphans (no inbound links, excluding admin)
const orphans = [...pageSet].filter(p => !inboundLinks.has(p) && !p.startsWith('/admin/') && p !== '/');

// Report
console.log(`PÁGINAS AUDITADAS: ${files.length}\n`);
const dupT = Object.entries(issues.dupTitles).filter(([,v]) => v.length > 1);
const dupD = Object.entries(issues.dupDescs).filter(([,v]) => v.length > 1);
console.log(`ENLACES INTERNOS ROTOS (${issues.brokenLinks.length}):`); issues.brokenLinks.slice(0,15).forEach(x=>console.log("  " + x));
console.log(`IMÁGENES ROTAS (${issues.brokenImgs.length}):`); issues.brokenImgs.slice(0,10).forEach(x=>console.log("  " + x));
console.log(`IMG SIN ALT (${issues.noAlt.length}):`); issues.noAlt.slice(0,5).forEach(x=>console.log("  " + x));
console.log(`JSON-LD INVÁLIDO (${issues.badJson.length}):`); issues.badJson.slice(0,5).forEach(x=>console.log("  " + x));
console.log(`HREFLANG A PÁGINA INEXISTENTE (${issues.hreflangMiss.length}):`); issues.hreflangMiss.slice(0,10).forEach(x=>console.log("  " + x));
console.log(`CANONICAL INCORRECTO (${issues.canonicalBad.length}):`); issues.canonicalBad.slice(0,10).forEach(x=>console.log("  " + x));
console.log(`TITLES DUPLICADOS (${dupT.length} grupos):`); dupT.slice(0,5).forEach(([t,v])=>console.log(`  "${t.slice(0,60)}" x${v.length}`));
console.log(`DESCRIPTIONS DUPLICADAS (${dupD.length} grupos):`); dupD.slice(0,5).forEach(([t,v])=>console.log(`  "${t.slice(0,50)}..." x${v.length}`));
console.log(`TITLE/DESC FUERA DE RANGO (${issues.titleLen.length}):`); issues.titleLen.slice(0,10).forEach(x=>console.log("  " + x));
console.log(`LANG≠DIRECTORIO (${issues.langMismatch.length}):`); issues.langMismatch.slice(0,5).forEach(x=>console.log("  " + x));
console.log(`PÁGINAS HUÉRFANAS sin enlaces entrantes (${orphans.length}):`); orphans.slice(0,15).forEach(x=>console.log("  " + x));
