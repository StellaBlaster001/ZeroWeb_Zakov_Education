# 04. ECR / ECO / NCR 변경관리 및 AI 한계·수정 추적 대장

| 항목 | 내용 |
| :--- | :--- |
| **문서 ID** | `PLM-04-CHANGE-LOG` |
| **목적** | 기말고사 핵심 증적 — ① 설계 변경 이력(ECR/ECO) ② 부적합 및 AI 막힘 사례(NCR) ③ 인간 개입 및 수정 가능성 검증 기록 |
| **최종 갱신일** | 2026-12-08 |

> **분류 코드 정의**
> - **ECO (Engineering Change Order)**: 확정된 설계/규칙/구조 변경 지시 및 반영 기록
> - **NCR (Non-Conformance Report)**: 빌드 실패, 데이터 파싱 오류, AI 자동화 한계/결함 발생 및 근본 원인 수정(CAPA) 기록

---

## 1. 변경 및 결함 요약 대장 (Master Register)

| ID | 일시 | 유형 | 단계 | 제목 | AI 단독 해결 여부 | 상태 |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: |
| `ECO-001` | 2026-12-08 | ECO | Step 10 전 | `Readme_Worker.md` Unity 6 → ZERO WEB : ZAKOV + PLM 순도 정제 및 Unity 보류 아카이브 분리 | 인간 지시 + AI 실행 | **완료 (Closed)** |
| `NCR-001` | 2026-12-08 | NCR | Step 10 | `Tools/pack_project.ps1`가 `Tools/node/node_modules/npm`까지 제외하여 신규 PC `npm` 실행 실패 | AI 원인 규명 & CAPA 완료 | **완료 (Closed)** |
| `NCR-002` | 2026-12-08 | NCR | Step 11 | `ZeroWeb Data` 일부 JSON(GameMaker 포맷)의 후행 쉼표·주석 등 비표준 문법으로 표준 `JSON.parse()` 실패 | AI 상태머신 파서 구현 & 해결 | **완료 (Closed)** |
| `NCR-003` | 2026-12-08 | NCR | Step 12 | `ZeroSievert_Ingame_ItemSprite` JPG 그리드 스크린샷 & 모드 총기 혼재 + 1차 자동 크롭 오검출(프레임/커서/틈새 분리) | 인간 경계 지정 + AI 2차 튜닝 & HTML 검수 시트 구축 | **완료 (Closed)** |
| `ECO-002` | 2026-12-08 | ECO | Step 13 | 기말과제 핵심 시연 목표 반영 — 무기고 · 워크벤치 11슬롯 드래그 & 드롭 커스텀 모딩 시스템 구현 | 인간 요구사항 정의 + AI 완결 구현 | **완료 (Closed)** |
| `NCR-004` | 2026-12-08 | NCR | Step 13.5 | `DEBUG [F1]` 2D 빈 패킹으로 66정 무기 스프라이트-ID 밀림(`ak_74`에 권총 그림) + 가명(`CC12`/`Vlok`) 및 권총/동서구권 스코프 호환 보정 | 인간 육안 발견 → AI 연락시트·웹서치 66/66 1:1 교정 | **완료 (Closed)** |
| `ECO-003` | 2026-12-08 | ECO | Step 13.8 | 부착물 251종 실제 PNG 적용 + 실시간 모듈러 분해/조립 캔버스 + 분해 순서 잠금(`ATT→HG→BARREL`) + 모드 파츠 보류 & 구버전 `_BinVer/` 격리 | 인간 5대 요구사항 정의 + AI 완결 구현 | **완료 (Closed)** |
| `NCR-005` | 2026-12-08 | NCR | Step 13.9 | 스코프 장착 시 총기 몸체 파먹기 + 부착물 251종 2D 빈 패킹 밀림(`dilate=4` 뭉침 & ASCII 정렬 차이) → 251/251 개별 명명 PNG(`mods_named/<id>.png`) 1:1 분류 완료 | 인간 육안 발견 → AI 연락시트 4장 전수 분류 & 0 이상치 달성 | **완료 (Closed)** |
| `NCR-006` | 2026-12-08 | NCR | Step 13.9+ | 총열 교체 시 핸드가드 소실 & 롱배럴 과장 굵기 → 66정 본체 치수(`drawW×drawH`) 기반 비례 정규화 조립 엔진(`computeNormalizedModSize`) 리뉴얼 | 인간 육안 검수 → AI 비례 정규화 & 브라우저 실구동 검증 | **완료 (Closed)** |

---

## 2. 상세 이력 (Detail Records)

### [ECO-001] `Readme_Worker.md` 프로젝트 맞춤 정제 및 보류 분리
- **요청 배경**: 기존 Unity 6 HDRP 프로젝트(`GD_CodeFirstMD`)의 워커 프롬프트(`Readme_Worker.md`)를 본 웹 프로젝트에 투입했으나, Unity C#/HDRP 전용 규칙이 혼재되어 AI 오작동 위험 존재.
- **조치 내용**:
  - `Readme_Worker.md`를 WebGL 2.0(Vite/React/Three.js/TS) + PLM 6단계 체계 전용으로 순도 100% 재작성.
  - Unity 전용 규칙·스크립트 명세·HDRP 방어 수칙은 `_Archive_Hold/Readme_Worker_Unity_Archive.md`로 격리 보관.
- **검증**: `Readme_Worker.md` 내 Unity/C# 잔존 지침 0건 확인, 기존 `integrity_manifest.txt` 항목(`CodeFirst_Rule.txt`) 무손상 유지.

---

### [NCR-001] 멀티 PC 압축 스크립트(`pack_project.ps1`)의 포터블 `npm` 누락 결함 (CAPA 완료)
- **발생 단계 및 증상**:
  - Step 10 환경 복구 중 `Tools/node/npm.cmd install` 실행 시 `Cannot find module '...\Tools\node\node_modules\npm\bin\npm-cli.js'` 오류 발생.
  - 추가 확인: 시스템 PowerShell 실행 정책(`Restricted`)으로 인해 `. .\Tools\env.ps1` 직접 dot-sourcing 차단.
- **근본 원인 분석 (Root Cause — AI 생성 스크립트의 경계 조건 누락)**:
  - 이전 Step 9에서 AI가 작성한 `Tools/pack_project.ps1`의 제외 로직이 경로의 **모든 세그먼트**에서 `node_modules`를 필터링(`foreach ($part in $parts) { if ($excludeDirs -contains $part) ... }`)하여, 프로젝트 루트의 `node_modules`뿐만 아니라 포터블 런타임 내부 필수 폴더인 **`Tools/node/node_modules/npm`**까지 압축에서 누락시킴.
- **시정 및 예방 조치 (CAPA)**:
  1. **즉각 시정**: 포터블 `Tools/node/node.exe (v24.22.2)` 자체는 정상 동작함을 확인 → 공식 npm 레지스트리에서 `npm@11.3.0` tarball을 다운로드해 `Tools/node/node_modules/npm`에 완벽 복구.
  2. **재발 방지 (근본 수정)**: `Tools/pack_project.ps1`의 제외 조건을 **프로젝트 루트 1차 디렉토리(`$parts[0]`)** 기준으로 한정하여 `Tools/node/node_modules`가 향후 압축 시 절대 누락되지 않도록 수정.
- **교육/과제 인사이트**: *"AI가 만든 편의성 스크립트라도 멀티 PC 이관 같은 실환경 테스트에서 미처 못 본 경로 충돌이 발생하며, 에러 스택을 분석해 재발 방지 코드까지 수정할 수 있음"*을 입증한 첫 번째 실증 사례.

---

### [NCR-002] `ZeroWeb Data` 비표준 JSON(GameMaker 포맷) 파싱 실패 (Closed)
- **증상**: 46종(+`_game/gamedata_order.json`, 총 47개) JSON 사전 검사 시 `weapon.json`, `w_mod.json`, `armor.json`, `trader.json`, `chest.json`, `grenade.json`, `skills*.json` 등 **15개 파일**에서 표준 `JSON.parse()` 구문 에러 발생.
- **원인**: GameMaker 기반 원본 데이터에 후행 쉼표(trailing comma, 총 116건)와 인라인/블록 주석(총 43건)이 혼재.
- **해결 조치 (Step 11 완료)**:
  1. 원본 `ZeroWeb Data/`를 수정하지 않고, 문자열 리터럴 내부를 보존하는 2-pass 상태머신 렉서 컴파일러 `Tools/compile_gamedata.mjs` 구현.
  2. **47/47 파일(1,662개 엔트리, 830.0 KB)** 100% 무손실 컴파일 달성 (`src/Data/generated/gamedata_all.json`, `compile_report.json`, `vanilla_catalog.ts`).
  3. **추가 예방 발견**: `weapon.json` 내 더미 플레이스홀더 키 2건(`no_item`, `no_weapon`)을 사전 검출하여 `VANILLA_WEAPON_IDS`(**66정: `aa12` ~ `vintar_bc(VSS)`**)에서 자동 분리함으로써 Step 12 스프라이트 1:1 매핑 어긋남을 원천 차단.
- **검증**: `tests/gamedata.test.ts` 4개 신규 테스트(47/47 파싱, 본편 66정 범위, 13개 카테고리 수량, 무기↔탄약 교차 참조 0 누락) 전부 PASS.

---

### [NCR-003] `ZeroSievert_Ingame_ItemSprite` JPG 그리드 자동 크롭 & 경계 튜닝 (Closed)
- **증상**:
  1. 개별 투명 PNG가 아니라 `2560×1440` `DEBUG [F1]` 화면 JPG 스크린샷이며 2페이지 중간 이후 모드 총기가 혼재.
  2. 1차 자동 크롭 실행 시 **73개** 검출(기대값 66개 대비 +7 오차): 외곽 검정 프레임 거대 컴포넌트(2개), Page 1 우측 끝 마우스 커서 화살표(1개), AK 총몸-개머리판 3px 틈새 분리(1개), Page 2 파란 경계선 이후 모드 총기(3개).
- **해결 조치 (인간-AI 협업 피드백 루프)**:
  1. 인간 디렉터의 본편 경계 지정(`aa12` ~ `vintar_bc(VSS)`)과 `22×15` 정사각형 격자(`85.3333px`) 정밀 측정을 결합.
  2. `Tools/crop_sprites.ps1` (.NET `System.Drawing` 외곽 Flood-Fill 배경 제거)에 프레임/커서 필터, `dilate=4` 틈새 브릿지, Page 2 경계(`row<=6, col<16`)를 적용해 **정확히 66/66정 본편 무기 + 93개 탄약/수류탄 + 309개 부착물 = 총 468개 투명 PNG** 추출 달성.
  3. **추가 발견(AI 자동화 한계 기록)**: 원작 `DEBUG [F1]` 화면이 2D 빈 패킹(Bin-Packing)으로 소형 권총(1×1)을 우측 빈 칸에 먼저 배치하므로 행 우선 ID와 일부 시각적 순서가 어긋날 수 있음을 식별 → `public/sprite_audit.html` 육안 검수 시트를 구축해 Step 13에서 매핑 보정 가능하게 대비.
- **검증**: `aa12`·`vintar_bc` 추출 PNG 육안 검수 통과 + `tests/gamedata.test.ts` (`TC-006`) 66/66 디스크 파일 검증 PASS.

---

### [ECO-002] 무기고 · 워크벤치 11슬롯 드래그 & 드롭 커스텀 모딩 시스템 구현 (Closed)
- **요청 배경**: 기말고사 최종 제출용 핵심 기능으로, 원작 제로시버트의 무기고 워크벤치(좌측 11슬롯·중앙 무기 프리뷰·하단 드래그&드롭 파츠 그리드/장착칸/`REMOVE`·우측 10칸 세그먼트 스탯 바)를 웹에서 직접 체험 가능하게 구현.
- **조치 내용**:
  1. `src/CoreEngine/WorkbenchEngine.ts` (L2 순수 로직 + `WORKBENCH_TUNING` 상수화): `weapon.json` 66정 + `w_mod.json` 251종 연동, 핸드가드 장착 시 `att_1`~`att_4` 동적 레일 개방 및 핸드가드 교체 시 고아(orphan) 부착물 자동 정리, 전방 손잡이(`foregrip`) `ATTACHMENT 1` 전용 제약 강제, 실시간 5대 스탯 + 10칸 세그먼트 계산, `localStorage` 영구 저장.
  2. `src/CoreEngine/ArmoryWorkbench.tsx` (L5 UI) & `BunkerAndUI.tsx` 무삭제 확장: 벙커 상단에 `무기고 · 워크벤치` 탭 추가, HTML5 Drag & Drop(양방향 장착/해제) + 더블클릭 장착 + 호버 시 실시간 스탯 증감(`+`/`-`) 미리보기 구현.
- **검증**: `tests/workbench.test.ts` 4개 신규 테스트(11슬롯 순서, 동적 핸드가드 레일 및 고아 정리, `foregrip` `att_1` 전용 제약, 탄창/스탯 재계산) 전부 PASS.

---

### [NCR-004] 2D Bin-Packing 무기 스프라이트 밀림 교정 + 실총명 & 동서구권/권총 호환성 보정 (Closed)
- **발생 증상 (인간 디렉터 직접 테스트 발견)**:
  - 워크벤치 초기 화면에서 권총 그림에 `AK-74 아이언 사이트`가 기본 장착된 것처럼 보이고, `Glock 17` 등 여러 무기의 아이콘이 실제 총기와 불일치하며 가명(`CC12`, `Vlok 17`, `EC 74`)이 표기됨.
- **근본 원인 분석**:
  1. 원작 `DEBUG [F1]` 화면이 **2D First-Fit Bin-Packing**으로 소형 1×1 권총(`fn57`, `glock_17_1`, `m45a1`, `makarov`)을 우측 빈 열(`col 20`, `r0~r3`)에 먼저 끼워 넣었으나, Step 12 자동 크롭기가 단순 행 우선 순서로 0~65번 ID를 매핑하여 66정 중 다수가 1~5칸씩 밀림 (`ak_74` 데이터에 `r1c20` Glock 17 그림이 매핑됨).
  2. `w_mod.json`의 `weapon_all: true` 스코프 9종 중 배율 광학 스코프(`scope_optic: true`)가 권총에 허용되고, 동구권 코브라 사이트(`mod_scope_kobra`)가 서구권 총기에 노출됨.
- **시정 및 예방 조치 (CAPA — Step 13.5)**:
  1. 66정 전체 Contact Sheet PNG 생성 + 웹 서치 교차 검증 + 2D Bin-Packing 역추적으로 **`Tools/weapon_verified_map.json` (66/66 좌표→ID 100% 확정 테이블)** 작성 및 `crop_sprites.ps1`/`sprite_audit.html` 재생성 (`Unique=66, Nulls=0`).
  2. 66정 무기 & 251종 부착물 전체를 **스크립트 원본 기반 실총/실부품 정식 명칭**(`AA-12`, `AK-74`, `M4A1`, `Glock 17`, `VSS Vintorez`, `EOTech`, `PSO-1`, `Kobra` 등)으로 전환.
  3. `WorkbenchEngine.ts`에 **권총 배율 스코프 차단**, **동구권 도브테일 스코프(`Kobra/PSO/PU`) 서구권 차단**, `weapon.json` 원본 `RPM/재장전/배율/발사모드` 표기 적용.
- **검증**: `tests/workbench.test.ts`에 `NCR-004` 회귀 방지 테스트 2종 추가(권총 6정 소형 스프라이트·소총 대형 스프라이트 검증, 권총 배율 스코프·동서구권 호환성 검증) → **총 21/21 tests PASS**.

---

### [ECO-003] 모듈러 조립/분해 캔버스 · 251종 부착물 PNG · 분해 계층 잠금 & `_BinVer/` 격리 (Closed)
- **요청 내용**: ① 파츠 버튼에 실제 부착물 PNG 적용 ② 커스텀 파츠 실시간 조립 & 제거 시 해당 부위 소실(리시버 뼈대화) + 현실 분해 순서(`ATTACHMENT → HANDGUARD → BARREL`) 강제 ③ 66×251 데이터 오류 전수 감사 ④ 커스텀 모드 파츠 더미/보류 격리 ⑤ 원작 스탯 공식 검증 + 구버전 카탈로그 `.txt` 11종 `_BinVer/` 폴더로 분류.
- **조치 내용**:
  1. `Tools/map_vanilla_mods.mjs`: 본편 부착물 **251/251종** PNG 매핑 완료, 커스텀 모드 파츠 58개 + 모드 스크린샷 2장은 `_Archive_Hold/mod_parts_dummy_hold.json`에 보류 격리.
  2. `WorkbenchEngine.ts`: `getRemovalLockReason` (`ATTACHMENT` 미제거 시 `HANDGUARD` 차단, `HANDGUARD`/`MUZZLE` 미제거 시 `BARREL` 차단), `getEquipBlockReason` (총열 부재 시 핸드가드/총구 차단), `getMissingNeededSlots` (필수 부품 누락 경고), `getModularVisualState` (`weapon.json` 좌표 기반 마스킹/합성 메타) 구현.
  3. `ArmoryWorkbench.tsx`: `ModularWeaponCanvas` 실시간 `<canvas>` 분해 마스킹 & 부착물 PNG 레이어 합성 렌더러 + 파츠 그리드/장착 칸 실제 PNG 아이콘 적용 + 잠금 해제 점프 버튼 추가.
  4. 구버전 카탈로그 `.txt` 11종(`Weapons.txt`~`Muzzle.txt`)을 `_BinVer/` 폴더로 안전 이관하고 `Tools/integrity_manifest.txt` 갱신.
- **검증**: `ASh-12` 원작 스크린샷 수치(`DMG 30 / ACC 80 / REC 85 / ERGO 50 / MAG 10`) 100% 일치 테스트, 분해 계층 잠금 테스트, 251/251 부착물 PNG 테스트 포함 **Vitest 21/21 PASS**.

---

### [NCR-005] 스코프 몸체 파먹기 수정 & 본편 부착물 251종 개별 분리·스크립트 ID 명명 완료 (Closed)
- **발생 증상 (인간 디렉터 직접 테스트 발견)**:
  1. 스코프 장착 시 `destination-out` 마스킹이 리시버 상단 몸체까지 도려냄.
  2. `M4A1` 총열·핸드가드·부착물 1(포어그립) 등에 엉뚱한 부착물 이미지가 표시됨.
- **근본 원인 분석**:
  1. 완성형 무기 이미지에서 스코프/부착물 장착 시에도 `destination-out` 마스킹을 적용해 리시버를 침범함.
  2. 부착물 251종 크롭 시 `dilate=4`로 인해 인접 부품(`P2 r3c1`, `P1 r12c3`)이 뭉쳤고, `localeCompare` vs GameMaker ASCII 정렬(`'1' < '_'`) 차이 및 15개 1×1 부품의 2D First-Fit Bin-Packing 점프로 인해 인덱스가 밀림.
- **시정 및 예방 조치 (CAPA — Step 13.9)**:
  1. `Tools/crop_sprites.ps1`에서 부착물 전용 `dilate=1`로 분리 재크롭하여 뭉침 0건 달성.
  2. 4장의 대형 Contact Sheet 육안 전수 검수 + GameMaker ASCII 정렬 + 15개 Bin-Packing 점프 앵커(`Tools/build_mod_verified_map.mjs` → `Tools/mod_verified_map.json`)로 **251/251 본편 부착물 형상 이상치 0건** 달성 및 **`public/sprites/mods_named/<mod_id>.png` 251개 개별 명명 파일** 저장 완료.
  3. `ArmoryWorkbench.tsx`에서 스코프·부착물·총구 장착 시 본체 마스킹을 전면 제거하고 총기 바깥쪽 레일 좌표에 얹도록 수정.
- **검증**: `mod_ar15_barrel_1`, `mod_ar15_handguard_2`, `mod_foregrip_1`, `mod_scope_eotech_1` 추출 PNG 육안 검수 통과 + `tests/workbench.test.ts` 251/251 디스크 실존·형상 비율 검증 추가 → **총 22/22 tests PASS**.

---

### [NCR-006] 총열/핸드가드 정렬·굵기 보정 & 전 66정 본체 비례 정규화 리뉴얼 (Closed)
- **증상**: 롱배럴 장착 시 총열이 핸드가드 아래로 어긋나거나 기본 핸드가드를 지우고, 굵기가 .50 BMG처럼 과장되어 보임.
- **조치**: `ArmoryWorkbench.tsx`에 총열 중심선(`boreY = 0.35 * drawH`), 동적 끝단 연동(`dynamicBarrelTipX`, `dynamicHgEndX`), 그리고 전 66정 본체 크기 대비 슬롯 비례 정규화(`computeNormalizedModSize`)를 적용하고 실제 브라우저에서 9파츠 풀모딩 M4A1 스크린샷 검증 완료.
- **향후 `v1.1` 확장 백로그 (인간 디렉터 계획)**: 원작 인게임에서 총기별 부착물 조합 완성형 스크린샷 또는 개별 리시버/부품 원본 레이어 PNG를 추가 수집할 경우, `public/sprites/mods_named/<mod_id>.png` 및 `weapon_verified_map.json` 구조에 파일 교체만으로 무중단 업그레이드 가능하도록 아키텍처 확보 완료.

---

### [ECO-004] 스팀 창작마당 화이트리스트 4대 모드 통합 & 원작 동일 1× 픽셀 모듈러 착탈 워크벤치 (`v1.1.0`, Closed)
- **요청 배경**: 바닐라 66정 + HK G11 2종 범위 내에서 4개 창작마당 모드(`3498157079` 오버홀, `3586179887` ROF, `3787997812` VSS 리밸런스, `3771153058` HK G11 K2)를 우선순위에 따라 반영하고, 기존 완성 스샷 + 사각형 마스킹의 부자연스러운 착탈 버그를 실제 ZERO Sievert 워크벤치와 동일한 1× 리시버+파츠 레이어 합성 구조로 개편.
- **시뮬레이션·설계 판단 (인간-AI 협업 결정)**:
  1. `3498157079`에서 `15newweapon.script` / `Dummies.script` 제외 시 남은 55정 `_base_game` + 132종 `_game` 파츠가 기존 `ZeroWeb Data` ID와 100% 일치함을 사전 검증. 미포함 11정 및 119종 파츠는 `public/sprites/` 폴백 + 타입별 실측 축소비·피벗 정규화(`WORKBENCH_MODULAR_TUNING`) 적용.
  2. `3787997812`의 VSS(`vintar_bc`)는 `init.script`의 핸드가드 `(28,13)` 해금에 더해, 지정 그립 3종 호환을 실제 워크벤치에서 장착할 수 있도록 옵션 (B) `grip` 슬롯 `(17,17)`을 추가 해금(단, 통합 썸홀 스톡 리시버 특성상 그립 장착 시 스톡 손잡이 부위와 겹침은 정상 동작으로 허용).
  3. 기존 `ArmoryWorkbench.tsx`의 `SLOT_MASK_RECTS` `destination-out` 및 빨간 점선 `-SLOT` 박스가 스코프 미제거/리시버 파먹기 원인이었음을 규명하고, 네이티브 57정에 대해 순수 리시버+독립 파츠 레이어 합성(해제 시 레이어 즉시 소멸)으로 전면 교체.
- **조치 내용**:
  1. `Tools/sync_workshop_mods.mjs`: 바닐라(`ZeroWeb Data/`) → `3498157079` → `3586179887` → `3787997812` → `3771153058` 순차 컴파일 및 `public/sprites/overhaul/`, `public/sprites/mods_g11/`(33 PNG), `workshop_overlay.json`, `workshop_catalog.ts` 생성.
  2. `sprite_catalog.ts`, `WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`, `Types.ts`, `items.ts`, `AudioEngine.ts`: 68정·265파츠 통합, 원작 좌표·피벗·총열끝단·레일오프셋 정밀 조립/착탈 구현, `HK_G11` 2종 단발/연사 레이드 연동.
- **검증**: `Tools/sync_txt.ps1`(13/13) → `Tools/verify_compile.ps1`(0 Errors) → `Tools/check_integrity.ps1`(85 paths & Vitest **28/28 PASS**) + 로컬 브라우저 QA(M4A1·VSS·HK G11 2종 이미지 누락 0건, 콘솔 에러 0건) 통과.

---

### [ECO-005] 모바일 · PC 웹 화면 비율 적응형 어댑터 & 반응형 UI 구축 (`v1.1.5`, Closed)
- **요청 배경**: 기존 PC(16:9) 고정 레이아웃과 세로 기준 `d = 9.2` 직교 카메라를 모바일 세로/가로, 태블릿, PC, 울트라와이드 화면 비율에 자동 대응하도록 개선 요청.
- **조치 내용**:
  1. `src/CoreEngine/ViewportAdapter.ts` (L1, `.txt` 미러 동기화): `VIEWPORT_TUNING` 중앙화, `classifyViewport`, `computeAdaptiveOrthoFrustum`(모바일 세로 최소 가로 시야 보장 & 울트라와이드 과확장 캡), `applyViewportCssVars`, `useViewportMetrics` 훅 구현.
  2. `index.html`, `src/index.css`, `src/App.tsx`: `viewport-fit=cover`, `100dvh`, Safe-Area 패딩, 터치 최적화 적용.
  3. `WorldRenderer25D.tsx`, `BunkerAndUI.tsx`, `ArmoryWorkbench.tsx`: `ResizeObserver`·`orientationchange` 카메라 동기화, 반응형 벙커/상인/저널/사격장/HUD/워크벤치 레이아웃, `aspect-[520/172]` 비례 캔버스 및 터치 원탭 장착 지원.
- **검증**: `tests/viewport.test.ts` 3건 포함 `sync_txt`(14/14) → `verify_compile`(0 Errors) → `check_integrity`(87 paths, **Vitest 31/31 PASS**) + PC(`1440×900`)·모바일(`390×844`) 브라우저 QA 통과(콘솔 에러 0, 이미지 누락 0, 가로 넘침 0).

---

### [NCR-007] AR-15 등 폴백 탄창 인벤토리 스프라이트 직접 부착 오류 수정 (Closed)
- **발생 증상 (인간 디렉터 직접 지적)**: M4A1 등 AR-15 호환 총기에 `mod_ar15_magazine_*` 인벤토리 스프라이트를 그대로 부착해 급탄 립/삽탄부가 노출되고 탄창이 개머리판 쪽으로 거꾸로 휘어 보이는 부자연스러움 발생.
- **원인 분석**: 인벤토리 탄창 아이콘(`73×133`)에는 매거진웰 내부로 삽입되는 상단 40% 구간이 포함되어 있고, `mod_ar15_magazine_30`/`30_2`/`pmag`/`pmag_green`은 인벤토리 아이콘 자체가 왼쪽으로 휘어져 있음(`curveDx ≈ -0.139`). 또한 하단 삽탄 총기에서 탄창 레이어가 `BASE_RECEIVER` 위에 그려지고 있었음.
- **조치 및 검증**: `WorkbenchEngine.ts`(`fallbackMagTopCropRatio: 0.40`, `fallbackMagFlipXIds`) + `ArmoryWorkbench.tsx`(상단 40% 절단, `flipX`, 하단 삽탄 총기 `magazine → BASE_RECEIVER` Z-Order 적용) 수정 후 `sync_txt` → `verify_compile` → `check_integrity`(**32/32 PASS**) 및 M4A1·SCAR-L·AK-74 브라우저 육안 QA 통과.

---

### [ECO-006] QHD(2560×1440) 워크벤치 무기·파츠 시인성 확대 & 강조 박스 제거 (`v1.1.6`, Closed)
- **요청 배경**: 2560×1440 고해상도 모니터에서 워크벤치 총기와 파츠 아이콘이 너무 작게 보이고, 캔버스 초록색 선택 박스가 가시성을 해친다는 디렉터 피드백 반영.
- **조치 및 검증**: `ArmoryWorkbench.tsx`에서 캔버스 초록색 강조 사각형·십자 마커 제거, `840×280` 캔버스 + 1× 알파 여백 트리밍 정수 배율 확대, 파츠 카드(`h-16 xl:h-20`, `w-full h-full`)·장착 칸(`h-24 xl:h-28`) 업스케일 적용. `sync_txt` → `verify_compile`(0 Errors) → `check_integrity`(**32/32 PASS**) 및 `2560×1440` 브라우저 QA 통과.

---

### [ECO-007] Hi-Res 2-Pass 워크벤치 합성, 핸드가드 레일 원점 교정, VSS 그립 제거 및 전 총기 파츠 정합성 고증 (`v1.1.7`, Closed)
- **요청 배경**: 14종 총기 CRASH(시각 깨짐/폴백 오정렬)·VSS 그립 슬롯 버그·폴백 파츠 뭉개짐(AK 그립/머즐, PWS CQB, KAC NT4 2종, Annihilator, BCM Mod 3, DD M-LOK, 녹색 레이저, VSS 핸드가드)·AR-15 탄창 과삽입 및 D-60 볼륨·아이언 사이트 중앙 오배치·DD RIS II 3종(BLACK/FDE/GREEN) 짧은 핸드가드 포어그립 오배치 일괄 개선.
- **원인 분석**:
  1. Path A 1× `scratch` 캔버스에 `mods_named/` 고해상도 PNG를 먼저 그린 뒤 재확대해 4×4px 이하로 픽셀·색상이 훼손됨.
  2. `yorig !== 0` 핸드가드(DD RIS II 3종 `orig(0,2)` 등 18종)에서 레일 부착 좌표를 `hgPlaced.ax/ay` 대신 `hgPlaced.x/y`로 계산해 포어그립/상단 레이저가 위로 2px(확대 시 ~30px) 밀림.
  3. `fallbackMagTopCropRatio: 0.40`과 2px 총열 중심선 미반영, 중앙 `scope` 기준 아이언 사이트 배치, `vintar_bc` 옵션(B) `grip` 슬롯, Path B 일반 AR-15 마스크 공용화.
- **조치 및 검증**:
  - `Tools/sync_workshop_mods.mjs`, `WorkbenchEngine.ts`(`v4` 키 + `fallbackModOverrides`), `ArmoryWorkbench.tsx`(2-Pass Hi-Res 합성, `hgPlaced.ax/ay`, `PATH_B_WEAPON_PROFILES`, `getOpaqueCropRect`), `tests/workshop_mods.test.ts` 수정.
  - `sync_txt`(14/14) → `verify_compile`(0 Errors) → `check_integrity`(87 paths, **32/32 PASS**) 및 전체 보고 총기·파츠 조합 라이브 브라우저 QA(콘솔 에러 0, 이미지 깨짐/오배치 0) 통과.

---

### [ECO-008] G36A1 1×(`6×7`) AR-15 탄창 실루엣 추출·전 호환 총기 적용 및 FDE/Green 위치 보정 (`v1.1.8`, Closed)
- **요청 배경**: `G36A1` 기본 탄창 크기·위치를 기준으로 `G36A1`의 FDE·Green·Black PMAG 위치 오차를 바로잡고, `M4A1`·`ADAR`·`SCAR-L` 등 AR-15 호환 총기 전체에 동일한 `G36A1` 탄창 레이어 형태 적용 요청.
- **조치 및 검증**: `public/sprites/mods_ar15_game/`에 `6×7` PNG 4종(`s_mod_ar15_magazine_30_game.png`, `pmag`, `30_2` FDE, `pmag_green`) 생성 → `sprite_catalog.ts` `BUILT_IN_INGAME_MOD_SPRITES` 연결 → `ArmoryWorkbench.tsx` Path B `g36` 탄창 마스크(`[0.50, 0.56, 0.20, 0.44]`) 및 좌표(`0.585 / 0.568`) 보정. `tests/workshop_mods.test.ts` 회귀 테스트 추가 후 3단 검증(`sync_txt` 14/14 → `verify_compile` 0 Errors → `check_integrity` **33/33 PASS**) 및 `G36A1`·`M4A1`·`ADAR`·`SCAR-L` 4종 라이브 브라우저 육안 QA 통과.

---

### [ECO-009] 인게임 `Portofolio` 스샷 기반 M4A1 호환 22종 1× `_game` 실측 추출 & 레일 `flipY` 미러링 (`v1.2.0`, Closed)
- **요청 배경**: 제공된 실제 ZERO Sievert 인게임 워크벤치 스샷(`Portofolio/*.jpg`)에서 기존 오버홀에 이미 존재하는 스톡·핸드가드·총열은 제외하고, 조립용 1× PNG가 없던 M4A1 호환 파츠만 추출해 원작과 동일한 외형/위치 구현 및 호환 총기 일괄 개선 요청.
- **조치 및 검증**:
  1. [extract_portofolio_sprites.ps1](file:///c:/Users/dufug/Desktop/ZeroWeb_Zakov/Tools/extract_portofolio_sprites.ps1): 2560×1440 스샷(`step = 32/3`) 리시버 템플릿 매칭(`meanRGBDiff 1.58~1.83`)으로 22종 순수 1× PNG(`public/sprites/mods_ingame_extracted/*.png`) 및 피벗 매니페스트(`Tools/extracted_m4a1_manifest.json`) 추출.
  2. [sprite_catalog.ts](file:///c:/Users/dufug/Desktop/ZeroWeb_Zakov/src/Data/generated/sprite_catalog.ts), [ArmoryWorkbench.tsx](file:///c:/Users/dufug/Desktop/ZeroWeb_Zakov/src/CoreEngine/ArmoryWorkbench.tsx): `BUILT_IN_INGAME_MOD_SPRITES` 22종 연결 및 원작 측면/하단 레일(`att_2`, `att_3`) 레이저·플래시라이트 수직 미러링(`flipY`) 구현.
  3. [workshop_mods.test.ts](file:///c:/Users/dufug/Desktop/ZeroWeb_Zakov/tests/workshop_mods.test.ts): 22종 실존 검증 추가 후 `sync_txt`(14/14) → `verify_compile`(0 Errors) → `check_integrity`(**33/33 PASS**) 및 5개 M4A1 스샷 재현 조합 + `G36A1`/`SCAR-L`/`AK-12` 브라우저 QA(콘솔 에러 0) 통과.
