/**
 * Generates self-contained print HTML sheets and renders 4 print-ready PDFs
 * into print_materials/ using headless Microsoft Edge:
 *   1. 01_Board_A3_Landscape.pdf          (A3 Landscape, 420mm x 297mm)
 *   2. 02_Rulebook_A4.pdf                 (A4 Portrait, 210mm x 297mm)
 *   3. 03_Cards_Cutout_A4.pdf             (A4 Portrait, 3x3 poker cards 63x88mm + backs)
 *   4. 04_Day_Start_Event_Cards_A4.pdf    (A4 Portrait, 2x2 = 4 cards per A4 + backs)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'print_materials');
const SRC_DIR = path.join(OUT_DIR, 'src');

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findEdge() {
  for (const p of EDGE_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Microsoft Edge not found in standard Windows paths.');
}

function toDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const FACTION_META = {
  Students: { color: '#2f5c8f', dark: '#1e3e63', bonus: 'Students: 1-Op Reform' },
  'Street Fighters': { color: '#9e2a2b', dark: '#691819', bonus: 'Fighters: 1-Op/+2 Corvin·Széna · Cross Barricade' },
  Workers: { color: '#b58300', dark: '#7a5700', bonus: 'Workers: 2× Csepel · +1 Sup Hub' },
  Army: { color: '#2d6a4f', dark: '#1b4332', bonus: 'Army: +1 Combat · Place Army Cube' },
  Friction: { color: '#7b2d26', dark: '#4b1813', bonus: 'Friction: Fires on Ops (1 Supply to Reserve)' },
};

function getCardArtFile(cardId, faction) {
  if (cardId === 'R04') return { file: path.join(ROOT, 'public/art/leaders/maleter.jpg'), portrait: true };
  if (cardId === 'R18') return { file: path.join(ROOT, 'public/art/leaders/nagy.jpg'), portrait: true };
  if (cardId.startsWith('S') || cardId.startsWith('W')) {
    return { file: path.join(ROOT, 'public/art/cards/soviet.jpg'), portrait: false };
  }
  switch (faction) {
    case 'Students':
      return { file: path.join(ROOT, 'public/art/cards/students.jpg'), portrait: false };
    case 'Workers':
      return { file: path.join(ROOT, 'public/art/cards/workers.jpg'), portrait: false };
    case 'Army':
      return { file: path.join(ROOT, 'public/art/cards/army.jpg'), portrait: false };
    case 'Street Fighters':
    case 'Friction':
    default:
      return { file: path.join(ROOT, 'public/art/cards/friction.jpg'), portrait: false };
  }
}

const PHOTO_CAPTIONS = {
  1: { caption: 'Removing the Rákosi crest above Szabadság Bridge, Oct 1956', credit: 'Fortepan 24330' },
  2: { caption: 'Toppled head of the Budapest Stalin statue, Oct 1956', credit: 'Fortepan 93004' },
  3: { caption: 'Central Budapest on the afternoon of Oct 25, 1956', credit: 'Fortepan 24650' },
  4: { caption: 'Strike placards on tram barricade at Széna Square, Oct 1956', credit: 'Fortepan 31605' },
  5: { caption: 'Armed Hungarian freedom fighters on truck patrol', credit: 'Anefo / NL-HaNA' },
  6: { caption: 'Radio interview outside former ÁVH HQ, Jászai Mari tér', credit: 'Fortepan 24784' },
  7: { caption: 'Soviet T-34-85 tank in the streets of Budapest, Oct 1956', credit: 'Wikimedia Commons' },
  8: { caption: 'Party Committee HQ at Köztársaság Square, Oct 1956', credit: 'Fortepan 7127' },
  9: { caption: 'Armored vehicle along the Budapest boulevard, Oct 1956', credit: 'Wikimedia Commons' },
  10: { caption: 'View across Margaret Bridge toward Buda, autumn 1956', credit: 'Fortepan 79413' },
  11: { caption: 'Two Soviet tanks holding the Kossuth Bridge Buda approach', credit: 'Fortepan 79444' },
  12: { caption: 'Maj. Gen. Pál Maléter, Minister of Defense in Nagy cabinet', credit: 'Anefo 909-6508' },
  13: { caption: 'Wrecked Soviet T-34-85 & shelled buildings in Budapest', credit: 'Wikimedia Commons' },
};

function parseHeadlinesFromTs() {
  const tsPath = path.join(ROOT, 'src/data/headlines.ts');
  const raw = fs.readFileSync(tsPath, 'utf8');
  const entries = [];
  const blockRe = /\{\s*day:\s*(\d+),\s*date:\s*'([^']+)',\s*title:\s*'([^']+)',\s*subtitle:\s*'([^']+)',\s*effectSummary:\s*(?:\n\s*)?'([^']+)',/g;
  let m;
  while ((m = blockRe.exec(raw)) !== null) {
    entries.push({
      day: Number(m[1]),
      date: m[2],
      title: m[3],
      subtitle: m[4],
      effectSummary: m[5],
    });
  }
  return entries;
}

/* ============================================================================
 * 1. A3 LANDSCAPE BOARD (420mm x 297mm)
 * ========================================================================== */
function buildBoardHtml(mapDataUri) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>1956: The Hungarian Revolution — Board (A3 Landscape)</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600;700&family=Oswald:wght@500;600;700&display=swap');
  @page { size: 420mm 297mm; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 420mm;
    height: 297mm;
    background: #ece5d4;
    font-family: 'IBM Plex Sans', 'Segoe UI', Arial, sans-serif;
    color: #1e1d1a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    overflow: hidden;
  }
  .sheet {
    position: relative;
    width: 420mm;
    height: 297mm;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 8mm 8mm 8mm 8mm;
  }
  /* Corner crop marks inside 5mm bleed boundary */
  .trim { position: absolute; width: 6mm; height: 6mm; border-color: #6f6a5e; border-style: solid; pointer-events: none; }
  .trim.tl { top: 4mm; left: 4mm; border-width: 0.3mm 0 0 0.3mm; }
  .trim.tr { top: 4mm; right: 4mm; border-width: 0.3mm 0.3mm 0 0; }
  .trim.bl { bottom: 4mm; left: 4mm; border-width: 0 0 0.3mm 0.3mm; }
  .trim.br { bottom: 4mm; right: 4mm; border-width: 0 0.3mm 0.3mm 0; }

  .top-banner {
    width: 404mm;
    height: 18mm;
    background: #2b2d27;
    color: #f3ede0;
    border: 0.5mm solid #1a1916;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 7mm;
  }
  .banner-title {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 18pt;
    font-weight: 700;
    letter-spacing: 1.4pt;
    text-transform: uppercase;
  }
  .banner-sub {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 10pt;
    letter-spacing: 0.8pt;
    color: #d6cfbc;
    text-transform: uppercase;
  }
  .tricolor-pill {
    display: inline-flex;
    align-items: center;
    gap: 4mm;
  }
  .flag-chip {
    width: 12mm;
    height: 7.5mm;
    border: 0.3mm solid #f3ede0;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .flag-chip i { flex: 1; display: block; font-style: normal; }
  .flag-hole {
    position: absolute;
    top: 50%; left: 50%;
    width: 2.6mm; height: 2.6mm;
    border-radius: 50%;
    background: #2b2d27;
    border: 0.25mm solid #c49a3a;
    transform: translate(-50%, -50%);
  }

  .board-frame {
    position: relative;
    width: 404mm;
    height: 227.25mm; /* exact 16:9 matching 2720x1530 */
    border: 0.7mm solid #22211e;
    box-shadow: 0 1mm 3mm rgba(0,0,0,0.18);
    background: #f5eedb;
    overflow: hidden;
  }
  .board-frame img {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: fill;
  }

  /* Percentage-anchored v2/Rebels patches matching assets/map_v2.png */
  .patch-alarm {
    position: absolute;
    left: 12.0%;
    top: 87.55%;
    width: 9.8%;
    height: 2.15%;
    background: #f5eedb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 7.7pt;
    font-weight: 500;
    color: #1d1c19;
    letter-spacing: 0.05pt;
    white-space: nowrap;
  }
  .patch-pool {
    position: absolute;
    left: 68.3%;
    top: 84.5%;
    width: 23.0%;
    height: 2.1%;
    background: #f5edd8;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    padding-left: 0.3%;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 9.2pt;
    font-weight: 500;
    color: #1d1c19;
    letter-spacing: 0.1pt;
    white-space: nowrap;
  }

  .bottom-strip {
    width: 404mm;
    height: 24mm;
    background: #f5efe0;
    border: 0.5mm solid #49463e;
    display: grid;
    grid-template-columns: 1.5fr 1fr 1.2fr;
    align-items: center;
    padding: 0 5mm;
    gap: 5mm;
  }
  .strip-block h4 {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 8.5pt;
    letter-spacing: 0.6pt;
    text-transform: uppercase;
    color: #9a3534;
    margin-bottom: 0.8mm;
  }
  .strip-block p {
    font-size: 7.8pt;
    line-height: 1.3;
    color: #25231f;
  }
  .legend-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 3mm;
    align-items: center;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 1.5mm;
    font-size: 7.8pt;
    font-weight: 600;
  }
  .swatch-cube { width: 3.2mm; height: 3.2mm; border: 0.25mm solid #1e1d1a; display: inline-block; }
  .swatch-disc { width: 3.4mm; height: 3.4mm; border-radius: 50%; border: 0.25mm solid #1e1d1a; display: inline-block; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="trim tl"></div><div class="trim tr"></div>
    <div class="trim bl"></div><div class="trim br"></div>

    <div class="top-banner">
      <div class="tricolor-pill">
        <div class="flag-chip">
          <i style="background:#9e2a2b"></i>
          <i style="background:#f5f0e3"></i>
          <i style="background:#2d6a4f"></i>
          <span class="flag-hole"></span>
        </div>
        <span class="banner-title">1956: The Hungarian Revolution</span>
      </div>
      <div class="banner-sub">Official Tabletop Map Board &bull; A3 Landscape Print Edition (v2.0) &bull; Survive Nov 4 &amp; Maximize Legacy</div>
    </div>

    <div class="board-frame">
      <img src="${mapDataUri}" alt="1956 Budapest & Hungary Map" />
      <div class="patch-alarm">Hidden Alarm Chit Space: [7 / 8 / 9]</div>
      <div class="patch-pool">17 Rebels, 4 Army &bull; Max 4 per node</div>
    </div>

    <div class="bottom-strip">
      <div class="strip-block">
        <h4>Component Inventory (Hard Finite Pools)</h4>
        <div class="legend-pills">
          <span class="pill"><span class="swatch-cube" style="background:#2a9d8f"></span>17 Rebels (Power 1)</span>
          <span class="pill"><span class="swatch-cube" style="background:#52b788"></span>4 Army (Power 2*)</span>
          <span class="pill"><span class="swatch-disc" style="background:#6d4368"></span>12 ÁVH (Power 1)</span>
          <span class="pill"><span class="swatch-disc" style="background:#b53233"></span>12 Soviet Armor (Power 2)</span>
        </div>
      </div>
      <div class="strip-block">
        <h4>Phase &amp; Deck Reminders</h4>
        <p><strong>Phase 1 (Days 1&ndash;9):</strong> 3 Impulses &bull; Hand 5 &bull; Mid Day 4, Late Day 8.<br/>
        <strong>Phase 2 (Days 10&ndash;13 / Alarm &ge; Chit):</strong> 4 Impulses &bull; Hand 4 &bull; <strong>W06 enters Day 12 Dawn</strong>.</p>
      </div>
      <div class="strip-block">
        <h4>Immediate Defeat &amp; Survival</h4>
        <p>Lose immediately if <strong>Parliament falls</strong>, <strong>0 strongholds held</strong>, or <strong>Alarm = 10 before Day 9</strong>.<br/>
        Clear all Fortifications whenever a stronghold flips to Soviet/ÁVH. Supply Cap: <strong>5</strong>.</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/* ============================================================================
 * 2. A4 PORTRAIT RULEBOOK (from docs/RULEBOOK.md)
 * ========================================================================== */
function renderInlineMd(text) {
  const codeSpans = [];
  let out = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${esc(code)}</code>`);
    return `@@CODE${idx}@@`;
  });
  out = esc(out);
  // Bold + italic
  out = out.replace(/\*\*\*([^\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold
  out = out.replace(/\*\*([^\n]+?)\*\*/g, '<strong>$1</strong>');
  // Italic
  out = out.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
  // Clean arrows
  out = out.replace(/-&gt;/g, '&rarr;').replace(/&lt;-&gt;/g, '&harr;');
  // Restore code spans
  out = out.replace(/@@CODE(\d+)@@/g, (_, idx) => codeSpans[Number(idx)]);
  return out;
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed === '---') {
      html += '<hr class="section-rule" />\n';
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      html += `<h3>${renderInlineMd(trimmed.slice(4))}</h3>\n`;
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      html += `<h2>${renderInlineMd(trimmed.slice(3))}</h2>\n`;
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      // Skip duplicate top H1 since we have a dedicated cover banner
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const bq = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        bq.push(lines[i].trim().slice(2));
        i++;
      }
      html += `<blockquote class="callout">${bq.map(renderInlineMd).join('<br/>')}</blockquote>\n`;
      continue;
    }

    // Markdown Table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|') && lines[i + 1].includes('---')) {
      const parseRow = (r) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(lines[i]);
      const alignRow = parseRow(lines[i + 1]);
      const aligns = alignRow.map((a) => (a.startsWith(':') && a.endsWith(':') ? 'center' : a.endsWith(':') ? 'right' : 'left'));
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      html += '<table><thead><tr>';
      headers.forEach((h, idx) => {
        html += `<th style="text-align:${aligns[idx] || 'left'}">${renderInlineMd(h)}</th>`;
      });
      html += '</tr></thead><tbody>';
      for (const row of rows) {
        html += '<tr>';
        headers.forEach((_, idx) => {
          html += `<td style="text-align:${aligns[idx] || 'left'}">${renderInlineMd(row[idx] ?? '')}</td>`;
        });
        html += '</tr>';
      }
      html += '</tbody></table>\n';
      continue;
    }

    // Ordered or Unordered list (supports 1 level of sub-bullets)
    if (/^(\d+\.\s+|-\s+)/.test(trimmed)) {
      const isOrdered = /^\d+\.\s+/.test(trimmed);
      const tag = isOrdered ? 'ol' : 'ul';
      html += `<${tag}>\n`;
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (!curTrim) break;
        const topMatch = cur.match(/^(\d+\.\s+|-\s+)(.*)$/);
        if (!topMatch) break;
        const itemText = topMatch[2];
        i++;
        let subHtml = '';
        if (i < lines.length && /^\s{2,}-\s+/.test(lines[i])) {
          subHtml += '<ul>';
          while (i < lines.length && /^\s{2,}-\s+/.test(lines[i])) {
            subHtml += `<li>${renderInlineMd(lines[i].trim().slice(2))}</li>`;
            i++;
          }
          subHtml += '</ul>';
        }
        html += `<li>${renderInlineMd(itemText)}${subHtml}</li>\n`;
      }
      html += `</${tag}>\n`;
      continue;
    }

    // Paragraph
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      lines[i].trim() !== '---' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('|') &&
      !/^(\d+\.\s+|-\s+)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i++;
    }
    html += `<p>${renderInlineMd(para.join(' '))}</p>\n`;
  }

  return html;
}

function buildRulebookHtml(rulebookMd) {
  // Drop the subtitle H3 right under the H1 since our cover header shows it cleanly
  const cleanedMd = rulebookMd.replace(/^### Official Tabletop Rulebook.*$/m, '');
  const bodyHtml = markdownToHtml(cleanedMd);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>1956: The Hungarian Revolution — Official Rulebook (A4)</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400&family=IBM+Plex+Sans:wght@400;500;600;700&family=Oswald:wght@500;600;700&display=swap');
  @page {
    size: A4 portrait;
    margin: 13mm 14mm 15mm 14mm;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    background: #ffffff;
    color: #201f1b;
    font-family: 'IBM Plex Sans', 'Segoe UI', Arial, sans-serif;
    font-size: 9pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .cover-banner {
    background: #232620;
    color: #f4efe3;
    border-top: 2mm solid #9a3534;
    border-bottom: 2mm solid #2d6a4f;
    padding: 5.5mm 7mm;
    margin-bottom: 5mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .cover-banner h1 {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 21pt;
    letter-spacing: 1pt;
    text-transform: uppercase;
    margin: 0 0 1mm 0;
    color: #fbf7ee;
  }
  .cover-banner .sub {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 10pt;
    letter-spacing: 0.7pt;
    text-transform: uppercase;
    color: #d6ceb9;
  }
  .cover-badge {
    border: 0.4mm solid #c49a3a;
    background: #33372e;
    padding: 2mm 4mm;
    text-align: center;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 9pt;
    letter-spacing: 0.6pt;
    color: #f0d78c;
    text-transform: uppercase;
  }

  h2 {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 12.5pt;
    letter-spacing: 0.6pt;
    text-transform: uppercase;
    color: #ffffff;
    background: #2f3a2c;
    border-left: 2.2mm solid #9a3534;
    padding: 1.4mm 3.5mm;
    margin: 5mm 0 2.5mm 0;
    break-after: avoid;
    page-break-after: avoid;
  }
  h3 {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 10.5pt;
    letter-spacing: 0.4pt;
    text-transform: uppercase;
    color: #8e2424;
    border-bottom: 0.35mm solid #c8bfa9;
    padding-bottom: 0.6mm;
    margin: 3.5mm 0 1.8mm 0;
    break-after: avoid;
    page-break-after: avoid;
  }
  p { margin: 0 0 2.2mm 0; }
  ul, ol { margin: 0 0 2.5mm 0; padding-left: 5.5mm; }
  li { margin-bottom: 1mm; }
  li > ul { margin-top: 0.8mm; margin-bottom: 0.8mm; }

  code {
    font-family: 'IBM Plex Sans', monospace;
    font-size: 8.3pt;
    font-weight: 600;
    background: #efe9d8;
    border: 0.2mm solid #d2c8af;
    border-radius: 1mm;
    padding: 0.1mm 1.1mm;
    color: #1f1e1a;
  }

  blockquote.callout {
    margin: 2.5mm 0 3mm 0;
    padding: 2.5mm 3.5mm;
    background: #f5efe0;
    border: 0.35mm solid #bfb49a;
    border-left: 1.8mm solid #b58300;
    font-size: 8.7pt;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  hr.section-rule {
    border: none;
    border-top: 0.35mm solid #cfc6b2;
    margin: 3.5mm 0;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 2mm 0 3.5mm 0;
    font-size: 8.2pt;
    line-height: 1.32;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  thead th {
    background: #3d4838;
    color: #f8f5ed;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-weight: 600;
    letter-spacing: 0.35pt;
    text-transform: uppercase;
    padding: 1.6mm 2.2mm;
    border: 0.25mm solid #2a3126;
  }
  tbody td {
    padding: 1.4mm 2.2mm;
    border: 0.25mm solid #cfc6b2;
    vertical-align: top;
  }
  tbody tr:nth-child(even) td {
    background: #f7f3e8;
  }
  tbody tr:nth-child(odd) td {
    background: #ffffff;
  }

  .player-aid-box {
    margin-top: 5mm;
    border: 0.6mm solid #2a2c25;
    background: #f5efe1;
    padding: 3.5mm 4.5mm;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .player-aid-box h3 {
    margin-top: 0;
    color: #232620;
    border-bottom-color: #9a3534;
  }
  .aid-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3.5mm;
    font-size: 8.2pt;
  }
</style>
</head>
<body>
  <div class="cover-banner">
    <div>
      <h1>1956: The Hungarian Revolution</h1>
      <div class="sub">Official Tabletop Rulebook &amp; Field Manual &bull; Edition v2.0 (Rebels &amp; Reformist Army)</div>
    </div>
    <div class="cover-badge">SOLO WARGAME<br/>OCT 23 &ndash; NOV 4</div>
  </div>

  ${bodyHtml}

  <div class="player-aid-box">
    <h3>Back-Cover Quick Combat &amp; Twilight Player Aid</h3>
    <div class="aid-grid">
      <div>
        <strong>Revolutionary Assault (2 Ops / Street Fighters 1 Op):</strong><br/>
        <code>1d6 + Local Rebels (1 ea) + Army (2 ea, 1 if Maléter arrested) + Fortifications + Adj Support (+1) + Modifiers</code><br/>
        vs. Target Defense <code>4 + ÁVH (1 ea) + Soviet Armor (2 ea)</code>.<br/>
        Hit &rarr; remove 1 Enemy (2 on +3 margin). Nat <code>1</code> or <code>2</code> miss &rarr; lose 1 local cube.
      </div>
      <div>
        <strong>Soviet / ÁVH Attack &amp; Twilight:</strong><br/>
        Enemy rolls <code>1d6 + Card Str + Local Soviet Tanks (max +2)</code> vs. <code>3 + Local Rev Str + Fortifications</code>.<br/>
        Hit damages Fortification first; if Fort = 0, removes 1 Rev cube. <strong>If flipped to Enemy, clear ALL Fortifications.</strong><br/>
        <strong>Twilight:</strong> Supply loss = <code>ceil(Isolated / 2)</code>. Radio held &amp; unjammed = <code>+1 Legacy</code> (+ discard 1 Phase 2 AI card).
      </div>
    </div>
  </div>
</body>
</html>`;
}

/* ============================================================================
 * 3. A4 GAME CARDS CUTOUT SHEETS (63mm x 88mm, 3x3 = 9 per A4 page)
 * ========================================================================== */
function renderRevCard(card, artUriCache) {
  const f = FACTION_META[card.faction] || FACTION_META.Friction;
  const artMeta = getCardArtFile(card.id, card.faction);
  const artUri = artUriCache.get(artMeta.file);
  const alarmBadge =
    card.alarm !== 0
      ? `<span class="alarm-badge">ALARM ${card.alarm > 0 ? `+${card.alarm}` : card.alarm}</span>`
      : '';
  const frictionPill = card.is_friction
    ? `<span class="tag-friction">&#9888; FRICTION</span>`
    : '';
  const oneTimePill = card.one_time
    ? `<span class="tag-onetime">&#9733;</span>`
    : '';

  return `
  <div class="card-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="rev-card">
      <div class="rev-head" style="background:${f.color}; border-bottom: 0.4mm solid ${f.dark};">
        <span class="rev-faction">${esc(card.faction)}</span>
        <div class="rev-metrics">
          ${alarmBadge}
          <span class="ops-coin">${card.ops}</span>
        </div>
      </div>
      <div class="rev-art">
        <img src="${artUri}" style="object-position:${artMeta.portrait ? '50% 20%' : '50% 50%'}" alt="" />
        ${frictionPill}
        ${oneTimePill}
      </div>
      <div class="rev-body">
        <div class="rev-title">${esc(card.name)}</div>
        <div class="rev-effect">${esc(card.effect)}</div>
      </div>
      <div class="rev-foot">
        <span class="card-id">${esc(card.id)} &bull; ${esc(card.wave.toUpperCase())}</span>
        <span class="card-bonus">${esc(f.bonus)}</span>
      </div>
    </div>
  </div>`;
}

function renderAidPokerCard(title, rows, footer) {
  return `
  <div class="card-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="rev-card" style="background:#f5efe2;">
      <div class="rev-head" style="background:#2c3227;">
        <span class="rev-faction">PLAYER REFERENCE CARD</span>
        <span class="ops-coin" style="font-size:7pt;">AID</span>
      </div>
      <div class="rev-body" style="padding: 2.5mm 3mm; gap: 1.5mm;">
        <div class="rev-title" style="font-size:9.5pt; border-bottom:0.3mm solid #b5a687; padding-bottom:1mm;">${esc(title)}</div>
        ${rows.map((r) => `<div style="font-size:6.8pt; line-height:1.28; color:#2b2319;">${r}</div>`).join('')}
      </div>
      <div class="rev-foot">
        <span class="card-id">1956 REFERENCE</span>
        <span class="card-bonus">${esc(footer)}</span>
      </div>
    </div>
  </div>`;
}

function renderBlankPokerCard(num) {
  return `
  <div class="card-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="rev-card" style="background:#f7f2e6; border-style:dashed; border-color:#b2a488;">
      <div class="rev-head" style="background:#6d6657;">
        <span class="rev-faction">SPARE / CUSTOM CARD</span>
        <span class="ops-coin">?</span>
      </div>
      <div class="rev-body" style="justify-content:center; align-items:center; text-align:center; color:#7c7361;">
        <div style="font-family:'Oswald',sans-serif; font-size:9pt; text-transform:uppercase;">Replacement Slot #${num}</div>
        <div style="font-size:7pt; margin-top:1mm;">Cut for sleeve backing or custom event</div>
      </div>
      <div class="rev-foot"><span class="card-id">SPARE</span><span class="card-bonus">63 &times; 88 mm</span></div>
    </div>
  </div>`;
}

function renderSovietCard(card, phaseNum, artUri) {
  const targetStr = card.target_priority?.length ? card.target_priority.join(' -> ') : 'Global / Deck';
  const minAlarm = card.min_alarm ? `MIN ALARM &ge; ${card.min_alarm}` : 'ALWAYS ACTIVE';
  const phaseLabel = phaseNum === 1 ? 'PHASE 1 &bull; KREMLIN AI' : 'PHASE 2 &bull; OP. WHIRLWIND';
  const holdNote = card.inject_on_day
    ? `HOLD UNTIL DAY ${card.inject_on_day} DAWN`
    : card.one_time
      ? 'ONE-TIME DIRECTIVE'
      : 'RECIRCULATING DIRECTIVE';

  return `
  <div class="card-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="sov-card">
      <div class="sov-head" style="background:${phaseNum === 1 ? '#3a2224' : '#6c1718'};">
        <span class="rev-faction">${phaseLabel}</span>
        <span class="str-coin">STR ${card.strength}</span>
      </div>
      <div class="rev-art" style="border-bottom-color:#8a4343;">
        <img src="${artUri}" alt="" />
        <span class="tag-sov-type">${esc(card.type.toUpperCase())}</span>
        ${card.min_alarm ? `<span class="tag-min-alarm">${minAlarm}</span>` : ''}
      </div>
      <div class="rev-body" style="background:#f3eae2;">
        <div class="rev-title" style="color:#381212;">${esc(card.id)} &mdash; ${esc(card.name)}</div>
        <div class="sov-target"><strong>Priority:</strong> ${esc(targetStr)}</div>
        <div class="rev-effect" style="color:#261a1a;">${esc(card.effect)}</div>
      </div>
      <div class="rev-foot" style="background:#2b1b1b; color:#ecdcd8;">
        <span class="card-id">${esc(card.id)}</span>
        <span class="card-bonus" style="color:#f0c475;">${esc(holdNote)}</span>
      </div>
    </div>
  </div>`;
}

function renderCardBackSlot(variant) {
  if (variant === 'rev') {
    return `
    <div class="card-slot">
      <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
      <div class="back-rev">
        <div class="back-inner-rev">
          <div class="back-flag">
            <i style="background:#9e2a2b"></i>
            <i style="background:#fbf6e8"></i>
            <i style="background:#2d6a4f"></i>
            <span class="back-flag-hole"></span>
          </div>
          <div class="back-title">1956 DECK</div>
          <div class="back-sub">THE HUNGARIAN REVOLUTION</div>
        </div>
      </div>
    </div>`;
  }
  return `
  <div class="card-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="back-sov">
      <div class="back-inner-sov">
        <div class="back-star">&#9733;</div>
        <div class="back-title">SOVIET AI</div>
        <div class="back-sub">KREMLIN DIRECTIVE</div>
      </div>
    </div>
  </div>`;
}

function buildCardsHtml(cardsData) {
  const artCache = new Map();
  for (const card of [...cardsData.revolutionary_deck, ...cardsData.soviet_phase1_deck, ...cardsData.soviet_phase2_deck]) {
    const meta = getCardArtFile(card.id, card.faction);
    if (!artCache.has(meta.file)) {
      artCache.set(meta.file, toDataUri(meta.file));
    }
  }
  const sovietArtUri = toDataUri(path.join(ROOT, 'public/art/cards/soviet.jpg'));

  const rev = cardsData.revolutionary_deck; // 20 cards
  const revPage1 = rev.slice(0, 9).map((c) => renderRevCard(c, artCache)).join('');
  const revPage2 = rev.slice(9, 18).map((c) => renderRevCard(c, artCache)).join('');
  const revPage3Slots = [
    ...rev.slice(18, 20).map((c) => renderRevCard(c, artCache)),
    renderAidPokerCard(
      'Faction Action Bonuses',
      [
        '<strong>Students:</strong> Political Reform costs <strong>1 Op</strong> (instead of 2).',
        '<strong>Street Fighters:</strong> Move across <strong>Barricaded</strong> bridges. Assault costs <strong>1 Op</strong> and gains <strong>+2 combat</strong> in Corvin/Kilian or Széna Sq.',
        '<strong>Workers:</strong> Mobilize places <strong>2 Rebels</strong> at Csepel Island, or gains <strong>+1 Supply</strong> (max 5) when clearing a Hub. Sabotage also clears ÁVH blockade.',
        '<strong>Army (after R04):</strong> Mobilize places <strong>1 Army cube</strong> (Power 2; 1 if arrested). Assault gains <strong>+1 combat</strong>.',
      ],
      '6 Ops Actions'
    ),
    renderAidPokerCard(
      'Supply, Army & Reserve',
      [
        '<strong>Supply Cap:</strong> Maximum <strong>5 Supply</strong> at any time.',
        '<strong>Emergency Reserve:</strong> Discard any non-Friction card for <strong>1 Op</strong> + clear 1 condition OR <strong>+1 Supply</strong>. Friction cards cost <strong>1 Supply</strong> to discard safely.',
        '<strong>Stacking Limit:</strong> Max <strong>4 Rev cubes</strong> per Budapest node (17 Rebels, 4 Army total pool).',
        '<strong>Fortification Loss:</strong> If a stronghold flips to Soviet/ÁVH, remove ALL Fortifications there.',
      ],
      'Core Limits v2.0'
    ),
    renderBlankPokerCard(1),
    renderBlankPokerCard(2),
    renderBlankPokerCard(3),
    renderBlankPokerCard(4),
    renderBlankPokerCard(5),
  ].join('');

  const revBackPage = Array.from({ length: 9 }, () => renderCardBackSlot('rev')).join('');

  const sovAll = [
    ...cardsData.soviet_phase1_deck.map((c) => ({ card: c, phase: 1 })),
    ...cardsData.soviet_phase2_deck.map((c) => ({ card: c, phase: 2 })),
  ]; // 12 cards
  const sovPage1 = sovAll.slice(0, 9).map((x) => renderSovietCard(x.card, x.phase, sovietArtUri)).join('');
  const sovPage2Slots = [
    ...sovAll.slice(9, 12).map((x) => renderSovietCard(x.card, x.phase, sovietArtUri)),
    renderAidPokerCard(
      'Soviet AI & Phase 2 Timing',
      [
        '<strong>Phase 1 (S01&ndash;S06):</strong> S02 and S05 stand down if <strong>Kremlin Alarm &lt; 3</strong>.',
        '<strong>Phase 2 Trigger:</strong> End of Day 9 (Oct 31) OR when Alarm &ge; Hidden Chit (7/8/9).',
        '<strong>Phase 2 Setup:</strong> Shuffle <strong>W01&ndash;W05</strong>. Keep <strong>W06</strong> out until Day 12 Dawn (bottom), or top on Day 13.',
        '<strong>Outskirts Spillover:</strong> When W01/W02 pushes a column past Outskirts, spawn 1 Soviet Armor along path and attack (Str 3).',
      ],
      'Soviet AI Rules'
    ),
    renderBlankPokerCard(6),
    renderBlankPokerCard(7),
    renderBlankPokerCard(8),
    renderBlankPokerCard(9),
    renderBlankPokerCard(10),
  ].join('');
  const sovBackPage = Array.from({ length: 9 }, () => renderCardBackSlot('soviet')).join('');

  const pages = [
    { label: 'Sheet 1 of 7 &bull; Revolutionary Cards (R01&ndash;R09) &bull; Cut on corner marks (63&times;88 mm) &bull; Print 100% Actual Size', content: revPage1 },
    { label: 'Sheet 2 of 7 &bull; Revolutionary Cards (R10&ndash;R18) &bull; 63&times;88 mm Poker Size', content: revPage2 },
    { label: 'Sheet 3 of 7 &bull; Revolutionary Cards (R19&ndash;R20), Player Aids &amp; Spare Slots', content: revPage3Slots },
    { label: 'Sheet 4 of 7 &bull; Revolutionary Deck Backs (Duplex Reverse for Sheets 1&ndash;3)', content: revBackPage },
    { label: 'Sheet 5 of 7 &bull; Soviet &amp; ÁVH AI Deck (S01&ndash;S06, W01&ndash;W03)', content: sovPage1 },
    { label: 'Sheet 6 of 7 &bull; Soviet &amp; ÁVH AI Deck (W04&ndash;W06) &amp; Reference', content: sovPage2Slots },
    { label: 'Sheet 7 of 7 &bull; Soviet AI Deck Backs (Duplex Reverse for Sheets 5&ndash;6)', content: sovBackPage },
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>1956: The Hungarian Revolution — Cutout Game Cards (A4)</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;600;700&family=IBM+Plex+Sans:wght@400;600;700&family=Oswald:wght@500;600;700&display=swap');
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 210mm;
    background: #ffffff;
    font-family: 'IBM Plex Sans', 'Segoe UI', Arial, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    position: relative;
    width: 210mm;
    height: 297mm;
    padding: 15mm 9.5mm 14mm 9.5mm;
    page-break-after: always;
    break-after: page;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .sheet-header {
    width: 191mm;
    text-align: center;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 7.5pt;
    letter-spacing: 0.6pt;
    text-transform: uppercase;
    color: #5a554a;
    margin-bottom: 2.5mm;
  }
  .grid-3x3 {
    display: grid;
    grid-template-columns: repeat(3, 63mm);
    grid-template-rows: repeat(3, 88mm);
    gap: 1mm;
  }
  .card-slot {
    position: relative;
    width: 63mm;
    height: 88mm;
  }
  .crop {
    position: absolute;
    width: 2.2mm;
    height: 2.2mm;
    border-color: #777;
    border-style: solid;
    pointer-events: none;
    z-index: 10;
  }
  .crop.tl { top: -0.4mm; left: -0.4mm; border-width: 0.2mm 0 0 0.2mm; }
  .crop.tr { top: -0.4mm; right: -0.4mm; border-width: 0.2mm 0.2mm 0 0; }
  .crop.bl { bottom: -0.4mm; left: -0.4mm; border-width: 0 0 0.2mm 0.2mm; }
  .crop.br { bottom: -0.4mm; right: -0.4mm; border-width: 0 0.2mm 0.2mm 0; }

  /* Card Styles (strictly following tabletop_boardgame_style_guide.md & CardVisual.tsx) */
  .rev-card, .sov-card {
    width: 63mm;
    height: 88mm;
    border-radius: 2mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: #f4ead2;
    border: 0.55mm solid #8c6f47;
  }
  .sov-card {
    background: #f3eae2;
    border-color: #8e2424;
  }
  .rev-head, .sov-head {
    height: 8.5mm;
    padding: 0 2.5mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: #fbf6e8;
    flex-shrink: 0;
  }
  .rev-faction {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 8.2pt;
    font-weight: 700;
    letter-spacing: 0.4pt;
    text-transform: uppercase;
  }
  .rev-metrics { display: flex; align-items: center; gap: 1.5mm; }
  .alarm-badge {
    font-family: 'Oswald', sans-serif;
    font-size: 6.8pt;
    font-weight: 700;
    background: rgba(0,0,0,0.34);
    color: #ffd280;
    padding: 0.4mm 1.2mm;
    border-radius: 0.8mm;
  }
  .ops-coin, .str-coin {
    width: 5.8mm;
    height: 5.8mm;
    border-radius: 50%;
    background: #c49a3a;
    border: 0.4mm solid #4e3b22;
    color: #1e1813;
    font-family: 'Oswald', sans-serif;
    font-size: 9pt;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .str-coin {
    width: auto;
    border-radius: 1mm;
    padding: 0 1.6mm;
    font-size: 8pt;
    background: #d8a74a;
  }
  .rev-art {
    position: relative;
    height: 29mm;
    width: 100%;
    overflow: hidden;
    border-bottom: 0.45mm solid #b9a27b;
    background: #dfd0b0;
    flex-shrink: 0;
  }
  .rev-art img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .tag-friction {
    position: absolute;
    top: 1.4mm; left: 1.4mm;
    background: rgba(123, 45, 38, 0.94);
    border: 0.25mm solid #e2b453;
    color: #fbf6e8;
    font-family: 'Oswald', sans-serif;
    font-size: 6.5pt;
    font-weight: 700;
    padding: 0.3mm 1.4mm;
    border-radius: 0.8mm;
  }
  .tag-onetime {
    position: absolute;
    top: 1.4mm; right: 1.4mm;
    width: 5mm; height: 5mm;
    border-radius: 50%;
    background: rgba(36, 26, 18, 0.88);
    border: 0.3mm solid #c49a3a;
    color: #f7d882;
    font-size: 8.5pt;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tag-sov-type {
    position: absolute;
    bottom: 1.3mm; left: 1.4mm;
    background: rgba(25, 16, 16, 0.88);
    border: 0.25mm solid #a84242;
    color: #f8e9e4;
    font-family: 'Oswald', sans-serif;
    font-size: 6.5pt;
    font-weight: 700;
    padding: 0.3mm 1.5mm;
    border-radius: 0.7mm;
  }
  .tag-min-alarm {
    position: absolute;
    top: 1.3mm; right: 1.4mm;
    background: rgba(142, 36, 36, 0.92);
    border: 0.25mm solid #f3c46b;
    color: #fff3d6;
    font-family: 'Oswald', sans-serif;
    font-size: 6.3pt;
    font-weight: 700;
    padding: 0.3mm 1.3mm;
    border-radius: 0.7mm;
  }
  .rev-body {
    flex: 1;
    padding: 2.4mm 2.8mm 1.8mm 2.8mm;
    display: flex;
    flex-direction: column;
    gap: 1.4mm;
    overflow: hidden;
  }
  .rev-title {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 10pt;
    font-weight: 700;
    line-height: 1.15;
    color: #1e1813;
  }
  .sov-target {
    font-size: 7.2pt;
    color: #6f2222;
    background: #e9d9d4;
    border-left: 0.8mm solid #8e2424;
    padding: 0.5mm 1.4mm;
  }
  .rev-effect {
    font-family: 'Crimson Pro', Georgia, serif;
    font-size: 8.8pt;
    line-height: 1.24;
    color: #35291e;
  }
  .rev-foot {
    height: 6.2mm;
    padding: 0 2.2mm;
    gap: 1.5mm;
    background: #e6d8b9;
    border-top: 0.3mm solid #bfa981;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 5.5pt;
    color: #3f3223;
    flex-shrink: 0;
  }
  .card-id {
    font-family: 'Oswald', sans-serif;
    font-weight: 700;
    font-size: 6.4pt;
    letter-spacing: 0.25pt;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .card-bonus {
    font-weight: 600;
    font-size: 5.3pt;
    text-align: right;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    min-width: 0;
  }

  /* Card Backs */
  .back-rev, .back-sov {
    width: 63mm;
    height: 88mm;
    border-radius: 2mm;
    padding: 3.5mm;
    display: flex;
    align-items: stretch;
  }
  .back-rev { background: #2a3b2c; border: 0.8mm solid #c49a3a; }
  .back-sov { background: #4b1819; border: 0.8mm solid #a84242; }
  .back-inner-rev, .back-inner-sov {
    flex: 1;
    border: 0.45mm solid rgba(196, 154, 58, 0.72);
    border-radius: 1mm;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 3mm;
  }
  .back-flag {
    width: 28mm;
    height: 17mm;
    border: 0.4mm solid #c49a3a;
    border-radius: 1mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
    margin-bottom: 4mm;
  }
  .back-flag i { flex: 1; display: block; font-style: normal; }
  .back-flag-hole {
    position: absolute;
    top: 50%; left: 50%;
    width: 6.5mm; height: 6.5mm;
    border-radius: 50%;
    background: #2a3b2c;
    border: 0.45mm solid #c49a3a;
    transform: translate(-50%, -50%);
  }
  .back-star { font-size: 28pt; color: #e26363; line-height: 1; margin-bottom: 3mm; }
  .back-title {
    font-family: 'Oswald', sans-serif;
    font-size: 13pt;
    font-weight: 700;
    letter-spacing: 1.2pt;
    color: #f3ead3;
  }
  .back-sub {
    font-family: 'Oswald', sans-serif;
    font-size: 6.8pt;
    letter-spacing: 0.8pt;
    color: #d6c59c;
    margin-top: 1.5mm;
  }
</style>
</head>
<body>
  ${pages
    .map(
      (p) => `
    <div class="page">
      <div class="sheet-header">${p.label}</div>
      <div class="grid-3x3">${p.content}</div>
    </div>`
    )
    .join('\n')}
</body>
</html>`;
}

/* ============================================================================
 * 4. DAY-START EVENT CARDS (4 per A4 Page, 2x2 grid with historical photos)
 * ========================================================================== */
function renderDayEventCard(hl, photoDataUri, configHeadline) {
  const isPhase2 = hl.day >= 10;
  const phaseLabel = isPhase2 ? 'PHASE 2: OPERATION WHIRLWIND' : 'PHASE 1: THE UPRISING';
  const meta = PHOTO_CAPTIONS[hl.day] || { caption: hl.title, credit: 'Wikimedia Commons' };
  const effectText = hl.effectSummary || configHeadline?.effect || '';

  const isPortraitPhoto = hl.day === 4 || hl.day === 12;
  const imgStyle =
    hl.day === 12
      ? 'object-position: 50% 18%; transform: scale(1.15);'
      : hl.day === 4
        ? 'object-position: 50% 30%;'
        : 'object-position: 50% 40%;';

  return `
  <div class="day-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="day-card ${isPhase2 ? 'phase2' : 'phase1'}">
      <div class="day-head">
        <span>DAY ${String(hl.day).padStart(2, '0')} &bull; ${esc(hl.date.toUpperCase())}, 1956</span>
        <span class="day-phase">${phaseLabel}</span>
      </div>
      <div class="day-photo-wrap">
        <div class="day-photo-frame" data-portrait="${isPortraitPhoto}">
          <img src="${photoDataUri}" style="${imgStyle}" alt="${esc(hl.title)}" />
        </div>
        <div class="day-photo-caption">${esc(meta.caption)} <span>(${esc(meta.credit)})</span></div>
      </div>
      <div class="day-text">
        <div class="day-title">${esc(hl.title)}</div>
        <div class="day-sub">&ldquo;${esc(hl.subtitle)}&rdquo;</div>
      </div>
      <div class="day-effect-box">
        <div class="day-effect-label">MORNING HEADLINE &bull; DAWN EFFECT</div>
        <div class="day-effect-text">${esc(effectText)}</div>
      </div>
    </div>
  </div>`;
}

function renderUtilityDayCard(title, badge, bodyHtml) {
  return `
  <div class="day-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="day-card utility">
      <div class="day-head" style="background:#2b2d27;">
        <span>PRINT-AND-PLAY ACCESSORY</span>
        <span class="day-phase">${esc(badge)}</span>
      </div>
      <div class="utility-body">
        <div class="day-title" style="border-bottom:0.4mm solid #9a3534; padding-bottom:1.5mm; margin-bottom:2mm;">${esc(title)}</div>
        ${bodyHtml}
      </div>
    </div>
  </div>`;
}

function renderDayBackSlot() {
  return `
  <div class="day-slot">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <div class="day-back">
      <div class="day-back-inner">
        <div class="back-flag" style="width:36mm; height:22mm; margin-bottom:5mm;">
          <i style="background:#9e2a2b"></i>
          <i style="background:#f5f0e3"></i>
          <i style="background:#2d6a4f"></i>
          <span class="back-flag-hole" style="width:8mm; height:8mm; background:#232620;"></span>
        </div>
        <div style="font-family:'Oswald',sans-serif; font-size:16pt; font-weight:700; letter-spacing:1.4pt; color:#f4efe2;">MORNING DISPATCH</div>
        <div style="font-family:'Oswald',sans-serif; font-size:9pt; letter-spacing:1pt; color:#c49a3a; margin-top:2mm;">1956: THE HUNGARIAN REVOLUTION</div>
        <div style="font-size:7.5pt; color:#cfc8b4; margin-top:4mm; max-width:65mm;">Reveal 1 card in chronological order (Oct 23 &ndash; Nov 4) during Step 2 of each Day.</div>
      </div>
    </div>
  </div>`;
}

function buildDayEventsHtml(headlines, configData) {
  const photoUris = new Map();
  for (let d = 1; d <= 13; d++) {
    const p = path.join(OUT_DIR, 'historical_photos', `day${String(d).padStart(2, '0')}.jpg`);
    photoUris.set(d, toDataUri(p));
  }

  const byDay = (d) => headlines.find((h) => h.day === d);
  const cfgByDay = (d) => (configData.headlines || []).find((h) => h.day === d);

  const chitCardHtml = `
    <p style="font-size:7.6pt; margin-bottom:2.5mm;">Cut out these chits &amp; place face-down or on printed board tracks:</p>
    <div style="font-family:'Oswald',sans-serif; font-size:7.8pt; text-transform:uppercase; color:#8e2424; margin-bottom:1.2mm;">Hidden Kremlin Alarm Threshold Chits (Draw 1 Blindly)</div>
    <div style="display:flex; gap:3mm; margin-bottom:3.5mm;">
      <div class="chit-token" style="background:#9a3534; color:#fff;">7</div>
      <div class="chit-token" style="background:#9a3534; color:#fff;">8</div>
      <div class="chit-token" style="background:#9a3534; color:#fff;">9</div>
    </div>
    <div style="font-family:'Oswald',sans-serif; font-size:7.8pt; text-transform:uppercase; color:#2f3a2c; margin-bottom:1.2mm;">Fortification (+1) &amp; Pinned Markers</div>
    <div style="display:flex; flex-wrap:wrap; gap:2mm; margin-bottom:3.5mm;">
      ${Array.from({ length: 6 }, () => '<div class="chit-token" style="background:#c2c6b0;">FORT</div>').join('')}
      ${Array.from({ length: 4 }, () => '<div class="chit-token" style="background:#6d4368; color:#fff;">PIN</div>').join('')}
    </div>
    <div style="font-family:'Oswald',sans-serif; font-size:7.8pt; text-transform:uppercase; color:#2f3a2c; margin-bottom:1.2mm;">Track Markers &amp; Bridge State Chits</div>
    <div style="display:flex; flex-wrap:wrap; gap:2mm;">
      <div class="chit-token" style="background:#e0b341;">DAY</div>
      <div class="chit-token" style="background:#9a3534; color:#fff;">ALM</div>
      <div class="chit-token" style="background:#255941; color:#fff;">LEG</div>
      <div class="chit-token" style="background:#495240; color:#fff;">SUP</div>
      ${Array.from({ length: 3 }, () => '<div class="chit-token" style="background:#e0b341;">BARR</div>').join('')}
      ${Array.from({ length: 3 }, () => '<div class="chit-token" style="background:#9a3534; color:#fff;">SOV</div>').join('')}
    </div>`;

  const turnCardHtml = `
    <ol style="padding-left:4.2mm; font-size:7.8pt; line-height:1.38;">
      <li style="margin-bottom:1.5mm;"><strong>Dawn &amp; Supply:</strong> Advance Day. Clear Pins/Jams. Inject waves (Day 4 Mid, Day 8 Late, <strong>Day 12 W06 bottom</strong>). Collect Győr (+1 Sup), Csepel R05 (+1 Sup), Miskolc Even Days Phase 1 (+1 Rebel on Csepel). <strong>Supply cap = 5.</strong> Refill hand (5 in P1, 4 in P2, 3 on Nov 4 if Kádár).</li>
      <li style="margin-bottom:1.5mm;"><strong>Morning Headline:</strong> Reveal &amp; resolve today's Day-Start Event card.</li>
      <li style="margin-bottom:1.5mm;"><strong>Impulses (3 in P1 / 4 in P2):</strong> Alternate 1 Player Card (Ops, Event, or Reserve) &harr; 1 Soviet AI Card.</li>
      <li style="margin-bottom:1.5mm;"><strong>Twilight:</strong> Bridge Isolation loses <code>ceil(iso/2)</code> Supply. Radio held = +1 Legacy (+ discard 1 Phase 2 AI card).</li>
      <li><strong>Night:</strong> Check defeat (Parliament lost, 0 held, Alarm=10 &amp; Day&lt;9). Trigger Phase 2 after Day 9 or Alarm &ge; Chit.</li>
    </ol>`;

  const combatCardHtml = `
    <div style="font-size:7.8pt; line-height:1.38;">
      <p style="margin-bottom:2mm;"><strong>Rev Units (Finite Pool 21):</strong> <strong>17 Rebels</strong> (Power 1) + <strong>4 Army</strong> (Power 2, or 1 if Maléter arrested). Max <strong>4 cubes/node</strong>.</p>
      <p style="margin-bottom:2mm;"><strong>Rev Assault:</strong> <code>1d6 + Local Str + Fort + Support(+1) + Mod</code> vs. <code>4 + Enemy Str</code>. Hit removes 1 Enemy (2 on +3). Roll 1&ndash;2 miss loses 1 cube.</p>
      <p style="margin-bottom:2mm;"><strong>Soviet Attack:</strong> <code>1d6 + Card Str + Local Tanks(max+2)</code> vs. <code>3 + Rev Str + Fort</code>. Hits strip Fort first. <strong>Enemy flip clears ALL Fortifications!</strong></p>
      <p><strong>Danube Bridges:</strong> <em>Barricaded</em> blocks movement (except <em>Street Fighters</em>) &amp; blocks Supply lines; <em>Soviet</em> is hostile.</p>
    </div>`;

  const p1 = [1, 2, 3, 4].map((d) => renderDayEventCard(byDay(d), photoUris.get(d), cfgByDay(d))).join('');
  const p2 = [5, 6, 7, 8].map((d) => renderDayEventCard(byDay(d), photoUris.get(d), cfgByDay(d))).join('');
  const p3 = [9, 10, 11, 12].map((d) => renderDayEventCard(byDay(d), photoUris.get(d), cfgByDay(d))).join('');
  const p4 = [
    renderDayEventCard(byDay(13), photoUris.get(13), cfgByDay(13)),
    renderUtilityDayCard('Cutout Chits & Hidden Thresholds', 'TOKENS', chitCardHtml),
    renderUtilityDayCard('Daily Sequence & Supply Rules', 'TURN AID', turnCardHtml),
    renderUtilityDayCard('Combat, Bridges & Rebel Limits', 'COMBAT AID', combatCardHtml),
  ].join('');
  const p5 = Array.from({ length: 4 }, () => renderDayBackSlot()).join('');

  const pages = [
    { label: 'Sheet 1 of 5 &bull; Day-Start Event Cards (Days 1&ndash;4: Oct 23&ndash;26) &bull; 4 per A4 (92&times;132 mm)', content: p1 },
    { label: 'Sheet 2 of 5 &bull; Day-Start Event Cards (Days 5&ndash;8: Oct 27&ndash;30) &bull; 4 per A4 (92&times;132 mm)', content: p2 },
    { label: 'Sheet 3 of 5 &bull; Day-Start Event Cards (Days 9&ndash;12: Oct 31&ndash;Nov 3) &bull; 4 per A4 (92&times;132 mm)', content: p3 },
    { label: 'Sheet 4 of 5 &bull; Day 13 (Nov 4) &amp; Print-and-Play Chits / Reference Cards &bull; 4 per A4', content: p4 },
    { label: 'Sheet 5 of 5 &bull; Day-Start Event Card Backs (Duplex Reverse for Sheets 1&ndash;4)', content: p5 },
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>1956: The Hungarian Revolution — Day-Start Event Cards (4 per A4)</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400&family=IBM+Plex+Sans:wght@400;600;700&family=Oswald:wght@500;600;700&display=swap');
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 210mm;
    background: #ffffff;
    font-family: 'IBM Plex Sans', 'Segoe UI', Arial, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    position: relative;
    width: 210mm;
    height: 297mm;
    padding: 10mm 10mm 9mm 10mm;
    page-break-after: always;
    break-after: page;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .sheet-header {
    width: 190mm;
    text-align: center;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 7.5pt;
    letter-spacing: 0.6pt;
    text-transform: uppercase;
    color: #5a554a;
    margin-bottom: 3mm;
  }
  .grid-2x2 {
    display: grid;
    grid-template-columns: repeat(2, 92mm);
    grid-template-rows: repeat(2, 132mm);
    column-gap: 6mm;
    row-gap: 5.5mm;
  }
  .day-slot {
    position: relative;
    width: 92mm;
    height: 132mm;
  }
  .crop {
    position: absolute;
    width: 3mm;
    height: 3mm;
    border-color: #666;
    border-style: solid;
    pointer-events: none;
    z-index: 10;
  }
  .crop.tl { top: -0.6mm; left: -0.6mm; border-width: 0.25mm 0 0 0.25mm; }
  .crop.tr { top: -0.6mm; right: -0.6mm; border-width: 0.25mm 0.25mm 0 0; }
  .crop.bl { bottom: -0.6mm; left: -0.6mm; border-width: 0 0 0.25mm 0.25mm; }
  .crop.br { bottom: -0.6mm; right: -0.6mm; border-width: 0 0.25mm 0.25mm 0; }

  .day-card {
    width: 92mm;
    height: 132mm;
    background: #f5efe2;
    border: 0.7mm solid #22211e;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .day-card.phase2 { border-color: #7c1c1c; }
  .day-head {
    height: 9mm;
    padding: 0 3.2mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.4pt;
    color: #f8f4ea;
    background: #3d4e38;
    flex-shrink: 0;
  }
  .day-card.phase2 .day-head { background: #8e2424; }
  .day-phase {
    font-size: 7.2pt;
    font-weight: 500;
    letter-spacing: 0.5pt;
    opacity: 0.92;
  }
  .day-photo-wrap {
    padding: 3mm 3.2mm 1.5mm 3.2mm;
    flex-shrink: 0;
  }
  .day-photo-frame {
    width: 100%;
    height: 55mm;
    border: 0.45mm solid #2e2c26;
    background: #d8d0be;
    overflow: hidden;
  }
  .day-photo-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 35%;
    filter: contrast(1.06) sepia(12%);
    display: block;
  }
  .day-photo-caption {
    margin-top: 1.1mm;
    font-size: 6.4pt;
    line-height: 1.2;
    color: #544d40;
    font-style: italic;
    display: flex;
    justify-content: space-between;
    gap: 2mm;
  }
  .day-photo-caption span { font-style: normal; font-weight: 600; white-space: nowrap; }

  .day-text {
    padding: 1.5mm 3.4mm 1.5mm 3.4mm;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1.2mm;
  }
  .day-title {
    font-family: 'Oswald', 'Arial Narrow', sans-serif;
    font-size: 13pt;
    font-weight: 700;
    line-height: 1.12;
    color: #1c1b18;
    text-transform: uppercase;
  }
  .day-sub {
    font-family: 'Crimson Pro', Georgia, serif;
    font-size: 9.2pt;
    line-height: 1.24;
    font-style: italic;
    color: #3b352c;
  }

  .day-effect-box {
    margin: 0 3.2mm 3.2mm 3.2mm;
    border: 0.45mm solid #3c3a32;
    border-left: 1.8mm solid #3d4e38;
    background: #ebe3d0;
    padding: 2mm 2.6mm;
    flex-shrink: 0;
  }
  .day-card.phase2 .day-effect-box { border-left-color: #8e2424; }
  .day-effect-label {
    font-family: 'Oswald', sans-serif;
    font-size: 7.2pt;
    font-weight: 700;
    letter-spacing: 0.6pt;
    color: #8e2424;
    margin-bottom: 0.8mm;
  }
  .day-effect-text {
    font-size: 8.5pt;
    font-weight: 600;
    line-height: 1.28;
    color: #191815;
  }

  .utility-body {
    padding: 3mm 3.5mm;
    flex: 1;
  }
  .chit-token {
    width: 11mm;
    height: 11mm;
    border: 0.45mm solid #1e1d1a;
    border-radius: 1.2mm;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: 'Oswald', sans-serif;
    font-size: 9pt;
    font-weight: 700;
  }

  .day-back {
    width: 92mm;
    height: 132mm;
    background: #232620;
    border: 1mm solid #c49a3a;
    padding: 4.5mm;
    display: flex;
  }
  .day-back-inner {
    flex: 1;
    border: 0.45mm solid rgba(196, 154, 58, 0.72);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 4mm;
  }
  .back-flag {
    border: 0.45mm solid #c49a3a;
    border-radius: 1mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .back-flag i { flex: 1; display: block; font-style: normal; }
  .back-flag-hole {
    position: absolute;
    top: 50%; left: 50%;
    border-radius: 50%;
    border: 0.45mm solid #c49a3a;
    transform: translate(-50%, -50%);
  }
</style>
</head>
<body>
  ${pages
    .map(
      (p) => `
    <div class="page">
      <div class="sheet-header">${p.label}</div>
      <div class="grid-2x2">${p.content}</div>
    </div>`
    )
    .join('\n')}
</body>
</html>`;
}

function renderPdf(edgePath, htmlPath, pdfPath) {
  const fileUrl = pathToFileURL(htmlPath).href;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-print-'));
  if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--no-pdf-header-footer',
    `--user-data-dir=${userDataDir}`,
    `--print-to-pdf=${pdfPath}`,
    fileUrl,
  ];
  try {
    const argListPs = args.map((a) => `'${a.replace(/'/g, "''")}'`).join(',');
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `Start-Process -FilePath '${edgePath.replace(/'/g, "''")}' -ArgumentList ${argListPs} -WindowStyle Hidden -Wait`,
      ],
      { stdio: 'pipe', timeout: 60000 }
    );
  } finally {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Non-fatal if Edge background helper holds a transient lock on temp profile
    }
  }
}

function main() {
  const edgePath = findEdge();
  fs.mkdirSync(SRC_DIR, { recursive: true });

  const cardsData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cards.json'), 'utf8'));
  const configData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/game_config.json'), 'utf8'));
  const rulebookMd = fs.readFileSync(path.join(ROOT, 'docs/RULEBOOK.md'), 'utf8');
  const headlines = parseHeadlinesFromTs();
  const mapDataUri = toDataUri(path.join(ROOT, 'assets/map_v2.png'));

  const jobs = [
    {
      name: 'Board (A3 Landscape)',
      html: path.join(SRC_DIR, '01_board_a3.html'),
      pdf: path.join(OUT_DIR, '01_Board_A3_Landscape.pdf'),
      content: buildBoardHtml(mapDataUri),
    },
    {
      name: 'Rulebook (A4 Portrait)',
      html: path.join(SRC_DIR, '02_rulebook_a4.html'),
      pdf: path.join(OUT_DIR, '02_Rulebook_A4.pdf'),
      content: buildRulebookHtml(rulebookMd),
    },
    {
      name: 'Cards Cutout (A4 Portrait, 3x3)',
      html: path.join(SRC_DIR, '03_cards_cutout_a4.html'),
      pdf: path.join(OUT_DIR, '03_Cards_Cutout_A4.pdf'),
      content: buildCardsHtml(cardsData),
    },
    {
      name: 'Day-Start Event Cards (A4 Portrait, 4/page)',
      html: path.join(SRC_DIR, '04_day_start_event_cards_a4.html'),
      pdf: path.join(OUT_DIR, '04_Day_Start_Event_Cards_A4.pdf'),
      content: buildDayEventsHtml(headlines, configData),
    },
  ];

  for (const job of jobs) {
    console.log(`Writing ${path.relative(ROOT, job.html)}...`);
    fs.writeFileSync(job.html, job.content, 'utf8');
    console.log(`Rendering ${path.relative(ROOT, job.pdf)}...`);
    renderPdf(edgePath, job.html, job.pdf);
    const sz = fs.statSync(job.pdf).size;
    console.log(`  OK (${(sz / 1024).toFixed(1)} KB)`);
  }
}

main();
