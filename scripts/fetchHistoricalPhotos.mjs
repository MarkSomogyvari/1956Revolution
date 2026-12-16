/**
 * Downloads 13 verified archival 1956 Hungarian Revolution photographs
 * from Wikimedia Commons (Fortepan / Anefo / National Archives)
 * for the Day-Start Event Cards (Days 1–13) and writes PHOTO_CREDITS.md.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'print_materials', 'historical_photos');
const CREDITS_PATH = path.join(ROOT, 'print_materials', 'PHOTO_CREDITS.md');
const UA = 'HungarianRevolution1956PrintMaterials/1.0 (educational-tabletop-project; mailto:boardgame1956@example.org)';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DAY_PLAN = [
  {
    day: 1,
    date: 'Oct 23',
    headline: 'Students Gather at Bem Statue',
    caption: 'Removing the communist emblem over Szabadság Bridge, Oct 1956',
    candidates: [
      'File:Szabadság híd, címertelenítés. Fortepan 24330.jpg',
      'File:Egyetem tér, szemben a Kecskeméti utca. Fortepan 24593.jpg',
    ],
  },
  {
    day: 2,
    date: 'Oct 24',
    headline: 'Imre Nagy Named Prime Minister',
    caption: 'Toppled head of the Stalin statue on Budapest streets, Oct 1956',
    candidates: [
      'File:1956 a budapesti Sztálin-szobor elgurult feje fortepan 93004.jpg',
      'File:Nagykörút - Rákóczi út kereszteződése, a Sztálin-szobor darabolása. Fortepan 93005.jpg',
    ],
  },
  {
    day: 3,
    date: 'Oct 25',
    headline: 'Bloody Thursday at Kossuth Square',
    caption: 'Budapest city center on the afternoon of Oct 25, 1956 (Bloody Thursday)',
    candidates: [
      'File:Erzsébet (Engels) tér az Október 6. utcából nézve. 1956. október 25-e délután, - Fortepan 24650.jpg',
      'File:Petőfi Sándor utca a Ferenciek tere (Felszabadulás tér) felé nézve. 1956. október 25-e délután, - Fortepan 24651.jpg',
    ],
  },
  {
    day: 4,
    date: 'Oct 26',
    headline: 'General Strike Spreads Nationwide',
    caption: 'Caricature and strike slogans posted on railcar barricade at Széna Square',
    candidates: [
      'File:Vagonra ragasztott karikatúra a Széna téren. Fortepan 31605.jpg',
      'File:Népszínház utca 17., villamos végállomás a körútnál. 39M. 37 mm-es légvédelmi gépágyú. Fortepan 24863.jpg',
    ],
  },
  {
    day: 5,
    date: 'Oct 27',
    headline: 'National Unity Cabinet Formed',
    caption: 'Hungarian freedom fighters patrolling Budapest by truck',
    candidates: [
      'File:Laatste fotos uit Boedapest Verzetstrijders met vrachtauto op patrouille s nach, Bestanddeelnr 908-1191.jpg',
      'File:Gellért tér, magyar zászló a vörös csillag helyén a szovjet emlékművön. Fortepan 24452.jpg',
    ],
  },
  {
    day: 6,
    date: 'Oct 28',
    headline: 'Ceasefire & Dissolution of ÁVH',
    caption: 'Radio interview outside the former ÁVH headquarters, Jászai Mari tér',
    candidates: [
      'File:Jászai Mari tér, rádióriport készítése, háttérben az ÁVH egykori, ekkor már a BM-hez tartozó épülete, a mai Képviselői Irodaház (- Fortepan 24784.jpg',
      'File:Bródy Sándor utca - Szentkirályi utca sarok. Fortepan 79399.jpg',
    ],
  },
  {
    day: 7,
    date: 'Oct 29',
    headline: 'Soviet Armor Pulls Back to City Edge',
    caption: 'Soviet T-34-85 tank in the streets of Budapest, October 1956',
    candidates: [
      'File:Hungarian 1956 Uprising T-34-85 Tank in the Streets of Budapest.jpg',
      'File:Dohány utca eleje, szemben a Zsinagóga, az előtérben lángoló páncéltörő ágyú. Fortepan 24647.jpg',
    ],
  },
  {
    day: 8,
    date: 'Oct 30',
    headline: 'Battle for Köztársaság Square',
    caption: 'Budapest Party Committee headquarters at Köztársaság Square, Oct 1956',
    candidates: [
      'File:II. János Pál pápa (Köztársaság) tér 26., a Budapesti Pártbizottság székháza. Fortepan 7127.jpg',
      'File:Bezerédj utca a Csokonai utca felől a II. János Pál pápa (Köztársaság) tér felé nézve. Fortepan 24490.jpg',
    ],
  },
  {
    day: 9,
    date: 'Oct 31',
    headline: 'Moscow Votes for Intervention',
    caption: 'Armored vehicle along the Budapest boulevard during the October ceasefire',
    candidates: [
      'File:Hungarian 1956 Revolution Su-76M Assault Gun in the Streets of Budapest.jpg',
      'File:Ne lőjetek fortepan 6655.jpg',
    ],
  },
  {
    day: 10,
    date: 'Nov 1',
    headline: 'Neutrality Proclaimed at the UN',
    caption: 'Margaret Bridge view from Pest toward Buda, autumn 1956',
    candidates: [
      'File:Margit híd a pesti hídfőtől Buda felé nézve. Fortepan 79413.jpg',
      'File:Margit híd pesti hídfő. Fortepan 24830.jpg',
    ],
  },
  {
    day: 11,
    date: 'Nov 2',
    headline: 'Armored Ring Tightens Around Budapest',
    caption: 'Two Soviet tanks stationed at the Buda bridgehead of Kossuth Bridge',
    candidates: [
      'File:Két tank áll a Kossuth híd budai hídfőjénél, 1956. Fortepan 79444.jpg',
      'File:Gellért tér, magyar zászló a vörös csillag helyén a szovjet emlékművön. Fortepan 24452.jpg',
    ],
  },
  {
    day: 12,
    date: 'Nov 3',
    headline: 'Parley at Tököl Airfield',
    caption: 'Defense Minister Maj. Gen. Pál Maléter during the 1956 Revolution',
    candidates: [
      'File:Pal Maleter , voormalige minister van Defensie in regering Nagy, Bestanddeelnr 909-6508.jpg',
      'File:Pál Maléter Anefo.jpg',
    ],
  },
  {
    day: 13,
    date: 'Nov 4',
    headline: 'Operation Whirlwind Unleashed',
    caption: 'Destroyed Soviet T-34-85 tank and shelled apartment blocks in Budapest',
    candidates: [
      'File:Russian T-34-85 Tank Wreck Damaged Apartment Budapest Uprising 1956.jpg',
      'File:1956 Rákóczi út a Szövetség utca felől a Keleti pályaudvar felé nézve.fortepan 10665.jpg',
    ],
  },
];

function stripHtml(s = '') {
  return String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchWithRetry(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return res;
    const waitMs = res.status === 429 ? 5000 * (i + 1) : 2000 * (i + 1);
    console.warn(`HTTP ${res.status} for ${url}, retrying in ${waitMs}ms...`);
    await sleep(waitMs);
  }
  throw new Error(`Failed after ${tries} tries: ${url}`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const allTitles = [...new Set(DAY_PLAN.flatMap((d) => d.candidates))];
  const apiUrl =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      titles: allTitles.join('|'),
      prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata',
      iiurlwidth: '1000',
      format: 'json',
    });

  console.log(`Querying metadata for ${allTitles.length} files in 1 batch...`);
  const metaRes = await fetchWithRetry(apiUrl);
  const metaJson = await metaRes.json();
  const pages = Object.values(metaJson.query?.pages || {});

  const byTitle = new Map();
  for (const p of pages) {
    if (!p.missing && p.imageinfo?.[0]) {
      byTitle.set(p.title, p.imageinfo[0]);
    }
  }

  const usedTitles = new Set();
  const credits = [];

  for (const entry of DAY_PLAN) {
    let chosenTitle = null;
    let chosenInfo = null;
    for (const cand of entry.candidates) {
      if (usedTitles.has(cand)) continue;
      const info = byTitle.get(cand);
      if (info && info.mime === 'image/jpeg' && info.width >= 500) {
        chosenTitle = cand;
        chosenInfo = info;
        break;
      }
    }
    if (!chosenTitle || !chosenInfo) {
      throw new Error(`No valid candidate found for Day ${entry.day}: ${entry.candidates.join(', ')}`);
    }
    usedTitles.add(chosenTitle);

    const dlUrl = chosenInfo.thumburl || chosenInfo.url;
    const outFile = `day${String(entry.day).padStart(2, '0')}.jpg`;
    const outPath = path.join(OUT_DIR, outFile);

    await sleep(1100);
    console.log(`Downloading Day ${entry.day} (${outFile}) <- ${chosenTitle} [${chosenInfo.width}x${chosenInfo.height}]`);
    const imgRes = await fetchWithRetry(dlUrl);
    const buf = Buffer.from(await imgRes.arrayBuffer());

    if (buf.length < 15000 || buf[0] !== 0xff || buf[1] !== 0xd8) {
      throw new Error(`Downloaded invalid JPEG for ${outFile} (${buf.length} bytes)`);
    }
    fs.writeFileSync(outPath, buf);

    const ext = chosenInfo.extmetadata || {};
    const artist = stripHtml(ext.Artist?.value || ext.Credit?.value || 'Fortepan / Wikimedia Commons');
    const license = stripHtml(ext.LicenseShortName?.value || 'Public domain / CC-BY-SA');
    const sourceUrl = chosenInfo.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(chosenTitle)}`;

    credits.push({
      day: entry.day,
      date: entry.date,
      headline: entry.headline,
      caption: entry.caption,
      file: outFile,
      title: chosenTitle,
      width: chosenInfo.width,
      height: chosenInfo.height,
      bytes: buf.length,
      artist,
      license,
      sourceUrl,
    });
  }

  const md = [
    '# Historical Photograph Credits — 1956: The Hungarian Revolution',
    '',
    'All 13 archival photographs used on the **Day-Start Event Cards** (`04_Day_Start_Event_Cards_A4.pdf`) were downloaded from Wikimedia Commons (primarily the Fortepan historical archive and Dutch National Archive / Anefo).',
    '',
    '| Day | Date | Event Card | Local File | Wikimedia Commons File | Dimensions | Attribution / Source | License |',
    '| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :--- |',
    ...credits.map(
      (c) =>
        `| ${c.day} | ${c.date} | **${c.headline}** | \`${c.file}\` | [${c.title.replace(/^File:/, '')}](${c.sourceUrl}) | ${c.width}×${c.height} | ${c.artist} | ${c.license} |`
    ),
    '',
  ].join('\n');

  fs.writeFileSync(CREDITS_PATH, md, 'utf8');
  console.log(`\nDone! Saved 13 photos to ${OUT_DIR} and wrote ${CREDITS_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
