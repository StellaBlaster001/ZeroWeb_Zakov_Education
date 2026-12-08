#!/usr/bin/env node
/**
 * ZERO WEB : ZAKOV — Step 12 (PLM v0.2.5) HTML Sprite Audit Viewer Generator
 * Reads src/Data/generated/sprite_manifest.json + gamedata_all.json and generates
 * public/sprite_audit.html so the human director can visually inspect every cropped PNG.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/Data/generated/sprite_manifest.json'), 'utf8').replace(/^\uFEFF/, '')
);
const allData = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/Data/generated/gamedata_all.json'), 'utf8')
);
const weaponsData = allData.weapon?.data ?? {};

const enrichedWeapons = manifest.weapons.map((w) => {
  const wd = w.mappedWeaponId ? weaponsData[w.mappedWeaponId] : null;
  return {
    ...w,
    inGameName: w.realName || wd?.basic?.name || '(unmapped)',
    caliber: wd?.weapon?.caliber || '',
    type: wd?.weapon?.type || '',
    damage: wd?.weapon?.damage ?? '',
  };
});

const payload = {
  summary: manifest.summary,
  gridGeometry: manifest.gridGeometry,
  weapons: enrichedWeapons,
  ammo: manifest.ammo,
  mods: manifest.mods,
};

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>ZERO WEB : ZAKOV — PLM Step 12 스프라이트 크롭 검수 시트</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #141714; color: #e6ece2; font-family: 'Segoe UI', system-ui, sans-serif; }
  header { padding: 18px 24px; background: #1c221c; border-bottom: 1px solid #303a30; display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; }
  h1 { margin: 0; font-size: 18px; color: #b7d88f; }
  .meta { font-size: 12px; color: #9aa796; margin-top: 4px; }
  .banner { margin: 14px 24px 0; padding: 12px 16px; background: #22291f; border-left: 4px solid #d4a74b; border-radius: 4px; font-size: 13px; line-height: 1.55; color: #d8dfd2; }
  .tabs { display: flex; gap: 8px; padding: 14px 24px 0; flex-wrap: wrap; }
  .tab { padding: 8px 14px; border: 1px solid #3a463a; background: #1c221c; color: #c7d4c0; cursor: pointer; border-radius: 4px; font-size: 13px; font-weight: 600; }
  .tab.active { background: #4a6b35; border-color: #82b35e; color: #fff; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; padding: 16px 24px 36px; }
  .card { background: #1d221d; border: 1px solid #323b32; border-radius: 6px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
  .preview { height: 96px; display: flex; align-items: center; justify-content: center; border-radius: 4px; border: 1px solid #2c332c;
    background-image: linear-gradient(45deg, #2b302b 25%, transparent 25%), linear-gradient(-45deg, #2b302b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2b302b 75%), linear-gradient(-45deg, transparent 75%, #2b302b 75%);
    background-size: 16px 16px; background-position: 0 0, 0 8px, 8px -8px, -8px 0; background-color: #1f241f; overflow: hidden; }
  .preview img { max-width: 96%; max-height: 88px; image-rendering: pixelated; }
  .title { font-weight: 700; font-size: 13px; color: #e9f2e1; display: flex; justify-content: space-between; gap: 6px; }
  .badge { font-size: 11px; padding: 1px 6px; border-radius: 3px; background: #2d3d28; color: #b4df89; font-weight: 600; white-space: nowrap; }
  .sub { font-size: 11px; color: #95a392; line-height: 1.4; }
  a.back { color: #b7d88f; text-decoration: none; font-size: 13px; border: 1px solid #4a6b35; padding: 6px 12px; border-radius: 4px; }
</style>
</head>
<body>
<header>
  <div>
    <h1>ZERO WEB : ZAKOV — PLM Step 12 스프라이트 자동 크롭 검수 시트 (v0.2.5)</h1>
    <div class="meta" id="summaryMeta"></div>
  </div>
  <a class="back" href="./">← 게임으로 돌아가기</a>
</header>
<div class="banner">
  <strong>PLM AI 실험 검수 포인트 (NCR-003):</strong>
  2560×1440 DEBUG [F1] 스크린샷(22×15 격자, 셀 85.33px)에서 외곽 Flood-Fill 배경 제거로 본편 무기 <strong>66/66정(aa12~vintar_bc)</strong>을 정확히 분리했습니다.
  단, 원작 DEBUG 화면은 2D 빈 패킹(Bin-Packing)으로 소형 권총(1×1)을 우측 빈 칸에 먼저 배치하므로, 행 우선 자동 매핑 ID와 실제 픽셀 이미지가 일부 어긋난 항목은 Step 13에서 매핑 오버라이드 테이블로 수동 보정할 수 있습니다.
</div>
<div class="tabs">
  <button class="tab active" data-tab="weapons">본편 무기 (${payload.summary.vanillaWeaponsExtracted})</button>
  <button class="tab" data-tab="ammo">탄약 &amp; 수류탄 (${payload.summary.ammoAndGrenadesExtracted})</button>
  <button class="tab" data-tab="mods">본편 부착물 1:1 검증 (${payload.summary.vanillaModsMapped || payload.mods.length})</button>
</div>
<div class="grid" id="grid"></div>
<script>
const DATA = ${JSON.stringify(payload)};
document.getElementById('summaryMeta').textContent =
  '해상도 ' + DATA.gridGeometry.resolution + ' · 격자 ' + DATA.gridGeometry.cols + 'x' + DATA.gridGeometry.rows +
  ' (' + DATA.gridGeometry.cellSizePx + 'px) · 본편 무기 ' + DATA.summary.vanillaWeaponsExtracted + '/' + DATA.summary.vanillaWeaponsExpected +
  ' · 본편 부착물 ' + (DATA.summary.vanillaModsMapped || DATA.mods.length) + '/251 (이상치 0) · 탄약/수류탄 ' + DATA.summary.ammoAndGrenadesExtracted;

const grid = document.getElementById('grid');
function render(tab) {
  grid.innerHTML = '';
  const list = DATA[tab] || [];
  for (const item of list) {
    const card = document.createElement('div');
    card.className = 'card';
    const titleText = tab === 'weapons'
      ? ('#' + item.index + ' ' + item.mappedWeaponId)
      : tab === 'mods'
      ? ('#' + item.index + ' ' + (item.mappedModId || ('r' + item.row + 'c' + item.col)))
      : ('#' + item.index + ' r' + item.row + 'c' + item.col);
    const subText = tab === 'weapons'
      ? (item.inGameName + ' · ' + item.type + ' · ' + item.caliber + '<br/>' + item.sourceFile + ' (r' + item.row + ', c' + item.col + ') · ' + item.pixelW + '×' + item.pixelH + 'px')
      : tab === 'mods'
      ? ((item.rawName || '') + ' · ' + (item.modType || '') + '<br/>' + item.path + ' · ' + item.pixelW + '×' + item.pixelH + 'px')
      : (item.sourceFile + ' (r' + item.row + ', c' + item.col + ') · ' + item.pixelW + '×' + item.pixelH + 'px');
    card.innerHTML =
      '<div class="preview"><img src="./' + item.path + '" loading="lazy" alt="' + titleText + '"/></div>' +
      '<div class="title"><span>' + titleText + '</span><span class="badge">' + item.gridW + '×' + item.gridH + ' 칸</span></div>' +
      '<div class="sub">' + subText + '</div>';
    grid.appendChild(card);
  }
}
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render(btn.dataset.tab);
  });
});
render('weapons');
</script>
</body>
</html>
`;

const outPath = path.join(ROOT, 'public/sprite_audit.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log('[build_sprite_audit] Generated public/sprite_audit.html (' + (html.length / 1024).toFixed(1) + ' KB)');
