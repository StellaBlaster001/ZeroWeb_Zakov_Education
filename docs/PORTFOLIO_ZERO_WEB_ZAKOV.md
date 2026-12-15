# 🎯 프로젝트 포트폴리오 — ZERO WEB : ZAKOV

> **부제**: WebGL 2.0 기반 탑다운 익스트랙션 슈터 & 11슬롯 커스텀 총기 모딩 워크벤치  
> **버전**: `v1.2.0` (2026-12-15 최신화 · GitHub Pages 영구 배포 대응)  
> **목적**: 기말고사 과제 (PLM 전 주기 관리 실증 · AI 협업 한계 분석 및 해결 · 웹 서비스 배포)  
> *(※ 본 문서는 추후 별도 졸업작품 포트폴리오와 병합하기 쉽도록 독립 섹션 형태로 구성되었습니다.)*

---

## 1. 🔗 라이브 데모 및 저장소 링크

| 구분 | URL / 경로 | 비고 |
| :--- | :--- | :--- |
| **라이브 게임 (AI 배포 서비스)** | https://stellablaster001.github.io/ZeroWeb_Zakov_Education/ | 무설치 브라우저 즉시 실행 (`HTTP 200` 확인) |
| **스프라이트 1:1 검수 시트** | https://stellablaster001.github.io/ZeroWeb_Zakov_Education/sprite_audit.html | 무기 66정 · 부착물 251종 매핑 검수용 |
| **GitHub 소스 & PLM 저장소** | https://github.com/StellaBlaster001/ZeroWeb_Zakov_Education | 전체 소스 코드, `docs/PLM/` 6단계 문서, CI/CD |
| **v1.2.0 상세 패치 노트** | [PATCH_NOTES_v1.2.0.md](./PATCH_NOTES_v1.2.0.md) | `v1.1.0 ~ v1.2.0` (`ECO-004 ~ 009`, `NCR-007`) 변경 내역 |

---

## 2. 📌 프로젝트 개요 & 기술 스택

Steam 발매작 *ZERO Sievert*에서 영감을 받아, 별도 클라이언트 설치 없이 웹 브라우저에서 즉시 구동되는 **탑다운 포스트아포칼립스 익스트랙션 슈터**와 **11슬롯 총기 모딩 워크벤치**를 구현했습니다.  
특히 단순 바이브 코딩에 그치지 않고, **PLM(Product Lifecycle Management)** 6단계 프로세스와 **단방향 의존성 아키텍처**, **자동 무결성 검증 게이트**를 적용하여 AI 협업 시 발생하는 한계를 객관적으로 기록하고 해결했습니다.

- **Frontend / Engine**: Vite 6, React 19, TypeScript 5.7, Three.js (WebGL 2.0), Tailwind CSS 4
- **State / Audio / Responsive**: Zustand (`localStorage` 영구 저장 + Node 환경 방어), Web Audio API (절차적 3D 사운드), `ViewportAdapter` (모바일·PC·QHD 반응형 어댑터)
- **QA / CI·CD**: Vitest (**33개 단위 테스트, 5개 스위트**), PowerShell 3단 검증 파이프라인, GitHub Actions → GitHub Pages

---

## 3. ✨ 핵심 구현 기능

### ① 11슬롯 드래그 & 드롭 총기 모딩 워크벤치 (`WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`)
- **총 68종 무기 & 265종 파츠 실데이터 연동**: 바닐라 66정 + HK G11 2종(`HK_G11`, `HK_G11_special`)의 실총 모델명(`AA-12`, `Glock 17`, `AK-74`, `M4A1`, `VSS Vintorez`, `HK G11 K2` 등)과 바닐라 251종(`mods_named/`) + G11 14종(`mods_g11/`) + 오버홀 파츠 조립 PNG 132종(`overhaul/`) + 인게임 1× 실측 추출 PNG 22종(`mods_ingame_extracted/`)을 매핑했습니다.
- **Steam 창작마당 화이트리스트 4대 모드 통합 (`Tools/sync_workshop_mods.mjs`)**: Weapon Sprite Overhaul(`3498157079`), Realistic Weapon Rate of Fire(`3586179887`), VSS Vintorez Rebalance(`3787997812`), HK G11 K2 Modular Rifle(`3771153058`) 데이터를 우선순위 오버레이(`workshop_overlay.json`)로 컴파일해 연동했습니다.
- **Hi-Res 2-Pass 모듈러 조립 & 레일 `flipY` 미러링**: Pass 1(1× 알파 바운딩 박스·정수 배율 산출) → Pass 2(`840×280` 오프스크린 고해상도 직접 합성)로 픽셀 뭉개짐을 제거하고, 핸드가드 레일 원점(`hgPlaced.ax/ay`) 및 상·하단 전술 레일 반전(`att_2`/`att_3` `flipY`)까지 원작과 동일하게 구현했습니다.
- **11슬롯 모딩 & 동적 레일 개방**: `STOCK`, `GRIP`, `BARREL`, `HANDGUARD`, `MAGAZINE`, `MUZZLE`, `SCOPE`, `ATTACHMENT 1~4` 슬롯을 지원하며, 레일 핸드가드 장착 시 `ATTACHMENT 1~4`가 동적으로 활성화됩니다.
- **현실적 분해/조립 순서 잠금 (`🔒`) & 고증 호환성**: `ATTACHMENT 1~4 → HANDGUARD → BARREL` 순서로만 분해 가능하도록 제약하고, `foregrip`의 `ATTACHMENT 1` 전용 규칙, 권총 배율 광학 스코프 차단, 동구권/서구권 스코프 분리 및 10칸 세그먼트 실시간 스탯 바(`DAMAGE / ACCURACY / RECOIL / ERGONOMICS / MAGAZINE`)를 제공합니다.

### ② 2.5D WebGL 레이드 & PC·모바일 반응형 UI (`WorldRenderer25D.tsx`, `BunkerAndUI.tsx`, `ViewportAdapter.ts`)
- **2.5D 아이소메트릭 렌더링**: Three.js 기반 지형 및 2D 빌보드 스프라이트, 마우스 추종 전술 크로스헤어, 원뿔형 시야각(FoV) 및 장애물 그림자 전장 안개(Fog of War)를 구현했습니다.
- **익스트랙션 게임 루프**: 5개 절차적 맵(숲·임시캠프·산업지대·쇼핑몰·자코프), 5대 팩션 평판/상인, 그리드 인벤토리·창고, 벙커 허브 및 사격장 모듈을 갖추고 있습니다.
- **멀티 디바이스 적응형 뷰포트**: `ViewportAdapter.ts`와 `100dvh`/`viewport-fit=cover` 적용으로 모바일 세로(`390×844`)·태블릿·PC(`1440×900`)·QHD(`2560×1440`)·울트라와이드 비율을 자동 보정하며, 터치 원탭 파츠 장착을 지원합니다.

### ③ 비표준 원본 데이터 컴파일 파이프라인 (`Tools/compile_gamedata.mjs`)
- GameMaker 원본 JSON 46+1종 중 후행 쉼표(116건) 및 주석(43건)이 포함된 비표준 파일 15종을 2-pass 상태머신 파서로 무손실 정규화하여 **1,662개 엔트리**의 타입 안전 번들을 생성합니다.

---

## 4. 🔄 아키텍처 & PLM 6단계 관리 체계

### 단방향 의존성 계층 (순환 참조 금지)
`Types.ts (L0)` → `Rng.ts / src/Data/* (L1)` → `ViewportAdapter / CollisionWorld / BallisticsEngine / FoVSystem / AudioEngine / MapGenerator / AIController / WorkbenchEngine (L2~L3)` → `GameStore.ts (L4)` → `WorldRenderer25D.tsx / BunkerAndUI.tsx / ArmoryWorkbench.tsx (L5)` → `App.tsx`

### PLM 6단계 산출물 (`docs/PLM/`) & 3단 검증 게이트
- **산출물**: `01_PRD_Requirements.md` → `02_Architecture_BOM.md` → `03_Release_Roadmap.md` → `04_ECR_ECO_AI_Log.md` → `05_Verification_QA_Matrix.md` → `06_GitHub_Pages_Deploy_Guide.md`
- **3단 검증 게이트**: 코드 수정 시마다 `sync_txt.ps1` (`CoreEngine` **14종** 1:1 `.txt` 미러 동기화) → `verify_compile.ps1` (`tsc --noEmit` + `vite build` 0 Errors) → `check_integrity.ps1` (**87개** 필수 경로 + Vitest **33/33 PASS**)을 통과하도록 강제했습니다.

---

## 5. 🧠 AI 협업 한계 극복 & 트러블슈팅 실증 (`NCR` · `ECO` 사례)

단순 자동 생성에서 멈추지 않고, AI가 실패하거나 잘못 추론한 지점을 인간 디렉터의 검수와 함께 규명·수정했습니다.

| ID | 발생 문제 (AI 한계) | 원인 분석 | 해결 조치 및 검증 |
| :--- | :--- | :--- | :--- |
| **NCR-001** | 포터블 `Tools/node/node_modules/npm` 누락 | `pack_project.ps1`이 경로 중간의 `node_modules`까지 전부 제외 | 루트 1차 디렉토리만 제외하도록 필터 수정, `npm@11.3.0` 복구 |
| **NCR-002** | 원본 JSON 15종 `JSON.parse()` 실패 | GameMaker 데이터의 후행 쉼표(116건)·주석(43건) 미처리 | 문자열 리터럴을 보존하는 2-pass 상태머신 컴파일러 구현 (47/47 파일 파싱 성공) |
| **NCR-003 ~ 005** | 무기 66정·부착물 251종 스프라이트 1~5칸씩 밀림 | 원작 `DEBUG [F1]` 화면의 2D Bin-Packing 배치(소형 파츠 우선 채움)를 AI가 단순 행 우선으로 오인 | Contact Sheet 육안 대조 + `dilate=1` 분리 + 점프 교정으로 **66/66 무기 · 251/251 부착물 1:1 교정** (이상치 0건) |
| **NCR-006** | 스코프 장착 시 총기 본체 파먹힘 및 배율 불균형 | `destination-out` 본체 마스킹 및 총기별 크기 편차 미반영 | 본체 침범 마스킹 제거 + `computeNormalizedModSize` 비례 정규화 적용 |
| **NCR-007** | AR-15·폴백 탄창 꺾임 방향 반대 & 삽탄부 과다 노출 | 인벤토리 아이콘의 방향/급탄 립 및 리시버 Z-Order 미보정 | `fallbackMagTopCropRatio` · `fallbackMagFlipXIds` 적용 및 하단 탄창 리시버 뒤 레이어 배치 |
| **ECO-007 ~ 009** | QHD 축소 흐림·레일 좌표 이탈·누락 `_game` 파츠 존재 | 1× 캔버스 스케일링 블러, `yorig !== 0` 핸드가드 원점 오차, 오버홀 미포함 파츠 22종 | **Hi-Res 2-Pass 합성** + `hgPlaced.ax/ay` 보정 + 인게임 스샷(`2560×1440`) 템플릿 매칭으로 **22종 1× 스프라이트 실측 추출** 및 `flipY` 미러링 적용 |
| **Deploy** | GitHub Actions 1차 빌드 실패 | 워크플로우 `name:` 값의 콜론(`:`)을 따옴표 없이 작성 | `name: "Deploy ZERO WEB : ZAKOV to GitHub Pages"`로 수정 후 배포 성공 |

---

## 6. 🚀 향후 고도화 계획 (`v1.3+ Backlog`)

- **잔여 총기군 인게임 1:1 스프라이트 확장 추출**: `v1.2.0`에서 M4A1·G36A1·SCAR-L·AK-12 호환 22종 1× 추출을 완료한 방식(`extract_portofolio_sprites.ps1`)을 바탕으로, 추가 인게임 스샷 확보 시 타 총기 전용 파츠도 순차 1:1 추출 확장
- **졸업작품 포트폴리오 병합**: 별도 제작한 졸업작품 포트폴리오와 본 문서를 단일 포트폴리오로 통합 구성
