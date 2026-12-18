import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const SOURCE_IMG = path.join(ROOT, 'archive', 'map_v3_original.jpeg');
const ASSETS_OUT = path.join(ROOT, 'assets', 'map_v3.jpeg');
const PUBLIC_OUT = path.join(ROOT, 'public', 'art', 'map_v3.jpeg');
const SCRATCH_DIR = path.join(os.tmpdir(), 'map-v3-fix');

function findEdge() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Microsoft Edge not found.');
}

function buildOverlayHtml(baseImgDataUri) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 2720px;
    height: 1530px;
    overflow: hidden;
    background: #f5eedb;
  }
  .canvas {
    position: relative;
    width: 2720px;
    height: 1530px;
    overflow: hidden;
  }
  .base-img {
    position: absolute;
    inset: 0;
    width: 2720px;
    height: 1530px;
    display: block;
  }

  /* Condensed display font using installed offline Windows fonts */
  .cond {
    font-family: 'Bahnschrift SemiBold Condensed', 'Arial Narrow', 'Franklin Gothic Medium Cond', sans-serif;
  }
  .sans {
    font-family: 'Segoe UI', Arial, sans-serif;
  }

  /* 1. Budapest Header Subtitle Fix */
  .fix-budapest-sub {
    position: absolute;
    left: 78px;
    top: 329px;
    width: 660px;
    height: 30px;
    background: #fdf5e2;
    display: flex;
    align-items: center;
    font-size: 19.5px;
    font-weight: 600;
    color: #1f1e1a;
    letter-spacing: 0.1px;
  }

  /* 2. Budapest Stronghold Trait Ribbons */
  .trait-ribbon {
    position: absolute;
    background: #fdf6e6;
    border: 1.8px solid #2c2d27;
    border-radius: 3px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.25px;
    color: #22211c;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
    white-space: nowrap;
    padding: 0 5px;
  }
  .trait-ribbon.vital {
    background: #fdf4ea;
    border-color: #8f2222;
    color: #8f2222;
  }

  /* 3. Hungary Strategic Outskirts Breach Badges & City Labels */
  .breach-pill {
    position: absolute;
    width: 64px;
    height: 26px;
    transform: translate(-50%, -50%);
    background: #fff4e8;
    border: 2.2px solid #962928;
    border-radius: 13px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13.5px;
    font-weight: 700;
    color: #8d1f1e;
    letter-spacing: 0.5px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
  }
  .city-label {
    position: absolute;
    transform: translate(-50%, -50%);
    background: rgba(248, 241, 224, 0.94);
    border: 1.2px solid #5d5749;
    border-radius: 3px;
    padding: 1px 6px;
    font-size: 12.5px;
    font-weight: 700;
    color: #1f1d18;
    letter-spacing: 0.3px;
    white-space: nowrap;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.16);
  }
  .city-label em {
    font-style: normal;
    color: #255941;
  }

  /* 4. Legacy Track Box Tints (align 12 to tier 8-12, 17 to tier 13-17) */
  .legacy-box {
    position: absolute;
    top: 1375px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 29px;
    font-weight: 700;
    color: #141310;
  }
  .legacy-box-12 {
    left: 1099px;
    width: 41px;
    background: linear-gradient(to bottom, #9c9476 0%, #c8bf9b 50%, #d4c897 100%);
  }
  .legacy-box-17 {
    left: 1312px;
    width: 40px;
    background: linear-gradient(to bottom, #7d7c60 0%, #989778 50%, #aba988 100%);
  }

  /* Legacy Track Brackets & Corrected Labels */
  .legacy-footer-cover {
    position: absolute;
    left: 585px;
    top: 1418px;
    width: 910px;
    height: 44px;
    background: #fdf5e2;
  }
  .legacy-tier-label {
    position: absolute;
    top: 1433px;
    transform: translateX(-50%);
    font-size: 14.5px;
    font-weight: 600;
    letter-spacing: -0.15px;
    color: #1f1d19;
    white-space: nowrap;
    text-align: center;
  }

  /* 5. Bottom-Right Reference Panel */
  .ref-cover {
    position: absolute;
    left: 1858px;
    top: 1262px;
    width: 544px;
    height: 204px;
    background: #fdf5e2;
    padding: 4px 8px 4px 6px;
    color: #1b1a16;
  }
  .ref-heading {
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.35px;
    text-transform: uppercase;
    line-height: 1.1;
    color: #171613;
  }
  .ref-line {
    font-size: 16px;
    font-weight: 500;
    line-height: 1.24;
    color: #1e1d19;
    margin-bottom: 1px;
  }
</style>
</head>
<body>
  <div class="canvas">
    <img class="base-img" src="${baseImgDataUri}" alt="Map Base" />

    <!-- 1. Budapest Subtitle ("Slege" -> "Siege") -->
    <div class="fix-budapest-sub cond">Point-to-Point Urban Siege Network &bull; Stacking Limit: Max 4 Cubes per Node</div>

    <!-- 2. Budapest Stronghold Special Trait Subtitles -->
    <div class="trait-ribbon vital cond" style="left:970px; top:488px; width:270px; height:22px;">
      &#9733; VITAL (LOSS = DEFEAT) &bull; REFORM SEAT
    </div>
    <div class="trait-ribbon cond" style="left:195px; top:560px; width:215px; height:22px; font-size:11px;">
      ANTI-TANK (+1 vs ARMOR) &bull; WEST ENTRY
    </div>
    <div class="trait-ribbon cond" style="left:208px; top:825px; width:212px; height:22px;">
      STARTING MARCH HUB (2 REBELS)
    </div>
    <div class="trait-ribbon cond" style="left:456px; top:1126px; width:236px; height:22px;">
      SOUTHERN APPROACHES (1 REBEL)
    </div>
    <div class="trait-ribbon cond" style="left:852px; top:807px; width:192px; height:22px;">
      +1 LEGACY AT TWILIGHT (2 ÁVH)
    </div>
    <div class="trait-ribbon cond" style="left:1245px; top:692px; width:244px; height:22px;">
      PARTY HQ &bull; ÁVH STRONGHOLD (2 ÁVH)
    </div>
    <div class="trait-ribbon cond" style="left:1132px; top:946px; width:274px; height:22px;">
      ANTI-TANK (+1 vs ARMOR) &bull; MALÉTER (R04)
    </div>
    <div class="trait-ribbon cond" style="left:1184px; top:1212px; width:224px; height:22px; font-size:11px;">
      SUPPLY ORIGIN &bull; WORKERS 2&times; (2 REBELS)
    </div>

    <!-- 3. Hungary Track Outskirts Breach Badges & City Labels -->
    <div class="breach-pill cond" style="left:2195px; top:609px;">BREACH</div>
    <div class="breach-pill cond" style="left:2152px; top:751px;">BREACH</div>
    <div class="breach-pill cond" style="left:1937px; top:699px;">BREACH</div>
    <div class="breach-pill cond" style="left:1986px; top:825px;">BREACH</div>

    <!-- Northeast Track City Labels -->
    <div class="city-label cond" style="left:2524px; top:525px;">ZÁHONY</div>
    <div class="city-label cond" style="left:2442px; top:563px;">DEBRECEN</div>
    <div class="city-label cond" style="left:2338px; top:603px;">MISKOLC <em>(Train)</em></div>

    <!-- East Track City Labels -->
    <div class="city-label cond" style="left:2383px; top:903px;">SZOLNOK</div>
    <div class="city-label cond" style="left:2272px; top:866px;">KECSKEMÉT</div>
    <div class="city-label cond" style="left:2168px; top:826px;">TÖKÖL AIRFIELD</div>

    <!-- West Track City Labels -->
    <div class="city-label cond" style="left:1672px; top:780px;">AUSTRIAN BORDER</div>
    <div class="city-label cond" style="left:1756px; top:695px;">GYŐR <em>(+1 SUP)</em></div>
    <div class="city-label cond" style="left:1847px; top:677px;">KOMÁROM</div>

    <!-- South Track City Labels -->
    <div class="city-label cond" style="left:1966px; top:1022px;">PÉCS</div>
    <div class="city-label cond" style="left:1852px; top:922px;">SZÉKESFEHÉRVÁR</div>

    <!-- 4. Legacy Box Tier Tints (12 in 8-12 tier, 17 in 13-17 tier) -->
    <div class="legacy-box legacy-box-12 cond">12</div>
    <div class="legacy-box legacy-box-17 cond">17</div>

    <!-- Legacy Track Brackets & Corrected Labels -->
    <div class="legacy-footer-cover"></div>
    <svg style="position:absolute; left:585px; top:1419px; width:908px; height:16px;" viewBox="0 0 908 16">
      <!-- 0-3 (x: 11..174 relative to 585) -->
      <path d="M12 2 V10 H174 V2" fill="none" stroke="#22211e" stroke-width="2" />
      <!-- 4-7 (x: 180..343) -->
      <path d="M180 2 V10 H343 V2" fill="none" stroke="#22211e" stroke-width="2" />
      <!-- 8-12 (x: 349..554) -->
      <path d="M349 2 V10 H554 V2" fill="none" stroke="#22211e" stroke-width="2" />
      <!-- 13-17 (x: 560..765) -->
      <path d="M560 2 V10 H765 V2" fill="none" stroke="#22211e" stroke-width="2" />
      <!-- 18+ (x: 771..892) -->
      <path d="M771 2 V10 H892 V2" fill="none" stroke="#22211e" stroke-width="2" />
    </svg>
    <div class="legacy-tier-label cond" style="left:678px;">0–3: Silent Suppression</div>
    <div class="legacy-tier-label cond" style="left:847px;">4–7: Flickering Flame</div>
    <div class="legacy-tier-label cond" style="left:1036px;">8–12: Defiant Memory</div>
    <div class="legacy-tier-label cond" style="left:1247px;">13–17: Democratic Breakthrough</div>
    <div class="legacy-tier-label cond" style="left:1417px;">18+: Immortal Beacon</div>

    <!-- 5. Bottom-Right Reference Box -->
    <div class="ref-cover">
      <div class="ref-heading cond">REVOLUTIONARY POOL:</div>
      <div class="ref-line cond" style="margin-bottom:6px;">17 Rebels, 4 Army &bull; Max 4 per node</div>

      <div class="ref-heading cond">COMBAT SUMMARY:</div>
      <div class="ref-line cond">&bull; Rev Assault: 1d6 + Local Str + Fort + Adj (+1) + Mods vs Defense (4 + Enemy)</div>
      <div class="ref-line cond" style="margin-bottom:6px;">&bull; Soviet Attack: 1d6 + Card Str + Tanks (max +2) vs Defense (3 + Rev Str + Fort)</div>

      <div class="ref-heading cond">SPILLOVER PATHS:</div>
      <div class="ref-line cond">NE &rarr; Köztársaság &rarr; Parliament &nbsp;|&nbsp; E &rarr; Corvin &rarr; Radio &rarr; Parliament</div>
      <div class="ref-line cond">W &rarr; Széna &rarr; Parliament &nbsp;|&nbsp; S &rarr; Móricz &rarr; Castle &rarr; Parliament</div>
    </div>
  </div>
</body>
</html>`;
}

function main() {
  if (!fs.existsSync(SOURCE_IMG)) {
    throw new Error(`Missing source backup image: ${SOURCE_IMG}`);
  }
  fs.mkdirSync(SCRATCH_DIR, { recursive: true });
  const htmlPath = path.join(SCRATCH_DIR, 'fix_map_v3.html');
  const rawPngPath = path.join(SCRATCH_DIR, 'map_v3_raw.png');
  const baseB64 = fs.readFileSync(SOURCE_IMG).toString('base64');
  const html = buildOverlayHtml(`data:image/jpeg;base64,${baseB64}`);
  fs.writeFileSync(htmlPath, html, 'utf8');

  const edgePath = findEdge();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-mapfix-'));
  const fileUrl = pathToFileURL(htmlPath).href;
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    '--window-size=2720,1530',
    `--user-data-dir=${userDataDir}`,
    `--screenshot=${rawPngPath}`,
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
      { stdio: 'pipe', timeout: 45000 }
    );
  } finally {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore transient Edge helper lock
    }
  }

  if (!fs.existsSync(rawPngPath)) {
    throw new Error('Headless Edge did not produce screenshot PNG.');
  }

  // Convert PNG (croppping strictly to 2720x1530 if needed) to high-quality JPEG
  const psConvert = `
    Add-Type -AssemblyName System.Drawing
    $src = [System.Drawing.Image]::FromFile('${rawPngPath.replace(/'/g, "''")}')
    $bmp = New-Object System.Drawing.Bitmap(2720, 1530)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.DrawImage($src, 0, 0, (New-Object System.Drawing.Rectangle(0, 0, 2720, 1530)), [System.Drawing.GraphicsUnit]::Pixel)
    $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
    $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 94L)
    $bmp.Save('${ASSETS_OUT.replace(/'/g, "''")}', $encoder, $ep)
    $bmp.Save('${PUBLIC_OUT.replace(/'/g, "''")}', $encoder, $ep)
    $g.Dispose(); $bmp.Dispose(); $src.Dispose()
  `;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', psConvert], { stdio: 'pipe', timeout: 30000 });
  console.log('Successfully generated fixed 2720x1530 assets/map_v3.jpeg and public/art/map_v3.jpeg');
}

main();
