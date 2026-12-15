# ZERO WEB : ZAKOV — LOG.md (실시간 진행 상황 추적 일지)

> 작업자: 성준 & 안티그래비티 · 규칙: `CodeFirst_Rule.txt` · 기획: `zero_web_zakov.md`
> 검증 파이프라인: `Tools/verify_compile.ps1` (0 Errors) → `Tools/sync_txt.ps1` → `Tools/check_integrity.ps1`
> 실행 방법: `powershell -ExecutionPolicy Bypass -File Tools/<script>.ps1`

## 진행 현황 요약

| 단계 | 내용 | 상태 |
| :--- | :--- | :--- |
| Step 0 | 프로젝트 초기화 & 검증 툴체인 (Vite + React 19 + Three.js + Zustand + Vitest) | 완료 (PASS) |
| Step 1 | Phase 1 — 2.5D 코어 렌더러 / FoV / 이동·조준 / 사격·AI | 완료 (PASS) |
| Step 2 | Phase 2 — 그리드 인벤토리 / 5대 생존 지표 / 레이드 탈출 루프 | 완료 (PASS) |
| Step 3 | Phase 3 — 5개 맵·보스 / 팩션 평판 / 6~8슬롯 모딩 / 벙커 모듈 | 완료 (PASS) |
| Step 4 | Phase 4 — 이펙트·NVG / 공간 사운드 / 벙커 소셜 & 사격장 / 최종 검증 | 완료 (PASS) |
| Step 5 | CMD 실행 가이드, 원클릭 배치 파일 및 11개 에셋 카탈로그 .txt 파일 생성 | 완료 (PASS) |
| Step 6 | 자체 비주얼 QA 분석 및 시야/조작감/대미지 표기 전면 오버홀 | 완료 (PASS) |
| Step 7 | CMD 콘솔 빨간색 오류 추적 및 Node/PowerShell stderr 완전 해소 | 완료 (PASS) |
| Step 8 | 개발자용 무제한 루블 치트 (+1,000,000₽) 원클릭 버튼 탑재 | 완료 (PASS) |
| Step 9 | 학교 ↔ 집 멀티 디바이스 안티그래비티 연속 작업 가이드(.md) & 원클릭 압축/셋업 툴체인 탑재 | 완료 (PASS) |
| Step 10 | 환경 복구(`node_modules` & 포터블 `npm` NCR-001 해결) + `Readme_Worker.md` 정제 + PLM 6단계 베이스라인(`v0.1.0`) 구축 | 완료 (PASS) |
| Step 11 | `ZeroWeb Data` 46+1종 JSON 정규화 컴파일 파이프라인(`v0.2.0`) 구축 및 `NCR-002` 해결 (Vitest 13/13 PASS) | 완료 (PASS) |
| Step 12 | `DEBUG [F1]` 그리드 자동 크롭 파이프라인(`v0.2.5`) 구축 — 본편 무기 66/66 포함 468개 PNG & HTML 검수 시트 (`NCR-003` Closed) | 완료 (PASS) |
| Step 13 | 무기고 · 워크벤치 11슬롯 드래그 & 드롭 커스텀 모딩 시스템(`v0.3.0`) 구현 (`ECO-002` Closed, Vitest 19/19 PASS) | 완료 (PASS) |
| Step 13.5 | `NCR-004` 핫픽스(`v0.3.1`) — 66/66 무기 스프라이트 1:1 교정, 실총/실부품명 전환, 권총 배율·동서구권 호환성 보정 (Vitest 21/21 PASS) | 완료 (PASS) |
| Step 13.8 | `ECO-003`(`v0.3.5`) — 251종 부착물 PNG 적용, 모듈러 조립/분해 `<canvas>`, 분해 순서 잠금(`ATT→HG→BARREL`), 모드 파츠 보류 & `_BinVer/` 격리 | 완료 (PASS) |
| Step 13.9 | `NCR-005`(`v0.3.6`) — 본편 부착물 251/251 개별 분리·스크립트 ID 명명(`mods_named/<id>.png`, 이상치 0) & 스코프 몸체 파먹기 수정 (Vitest 22/22 PASS) | 완료 (PASS) |
| Step 14 | **`v1.0.0` 최종 릴리즈** — GitHub Pages 자동 배포(`.github/workflows/deploy.yml`), `README.md`, `NCR-006` 비례 정규화, 프로덕션 `dist/` E2E QA & PLM 마감 | 완료 (PASS) |
| Step 15 | **스팀 창작마당 4대 모드 통합 & 원작 동일 모듈러 워크벤치 (`v1.1.0`)** — 오버홀(`3498157079`)·ROF(`3586179887`)·VSS(`3787997812`)·HK G11(`3771153058`) 우선순위 연동, 1× 픽셀 착탈 렌더러 (`ECO-004`, Vitest 28/28 PASS) | 완료 (PASS) |
| Step 16 | **모바일 · PC 반응형 화면비율 어댑터 (`v1.1.5`)** — `ViewportAdapter.ts` 적응형 카메라/뷰포트, `100dvh`/Safe-Area, 반응형 벙커·워크벤치·터치 원탭 장착 (`ECO-005`, Vitest 31/31 PASS) | 완료 (PASS) |

---

## 작업 기록

### 2026-11-10 15:15 — Step 0: 프로젝트 환경 구축
- 시스템에 Node.js 미설치 확인 → 시스템 오염 없이 `Tools/node/`에 포터블 Node v24.22.2 배치 (`Tools/env.ps1` 이 PATH 자동 주입).
- PowerShell 실행 정책 호환을 위해 모든 스크립트는 `powershell -ExecutionPolicy Bypass -File ...` 형식으로 구성.
- `package.json` 패키지 설치 완료 및 기본 툴체인 작성.

### 2026-11-10 15:38 — Step 1 ~ Step 4: 전체 시스템 완결 구현 & 통합 검증
- SOAP 데이터 카탈로그(`items.ts`, `factions.ts`, `maps.ts`), ExportReady 에셋, CoreEngine 11개 모듈 구현 및 1:1 .txt 미러 동기화 완료.

### 2026-11-10 15:56 — Step 5: 실행 설명서 및 11개 에셋 카탈로그 .txt 생성
- [Server_Run_Guide.txt](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/Server_Run_Guide.txt), `게임실행.bat` 및 11종 카탈로그 문서([Weapons.txt](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/Weapons.txt) 등) 작성.
- 총기 모딩 슬롯에 `grip`, `handguard` 및 관련 인게임 아이템 데이터 신규 확장 탑재.

### 2026-11-10 16:14 — Step 6: 사용자 피드백 기반 자체 QA 및 UX/비주얼 전면 개편
- 자체 브라우저 스크린샷 5종 캡처 분석 완료.
- 마우스 추종 전술 크로스헤어, 스프라이트 좌우 반전, 화면 기준 8방향 WASD, 카메라 줌인(`d=9.2`), 월드 플로팅 대미지 텍스트, 적 머리 위 체력바, 플레이어 피격 충격 셰이크 탑재.

### 2026-11-10 16:18 — Step 7: CMD 콘솔 빨간색 오류 분석 및 완전 해결
- `GameStore.ts`의 `loadSavedProfile()` 브라우저 객체 방어 코드 탑재로 테스트/Node 환경 stderr 콜스택 완전 제거.
- `check_integrity.ps1`의 유닛 테스트 출력을 `--silent` 모드로 설정하여 클린한 녹색 결과만 표시되도록 최적화.

### 2026-11-10 16:22 — Step 8: 개발자용 무제한 루블 치트 (+1,000,000₽) 추가
- **Zustand 스토어 확장 ([GameStore.ts](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/src/CoreEngine/GameStore.ts))**:
  - `addCheatMoney(amount = 1000000)` 액션 구현: 호출 시 프로필 자산에 1,000,000 루블을 즉시 가산하고 localStorage에 영구 보전하며 피드 메시지 출력.
- **UI 원클릭 버튼 배치 ([BunkerAndUI.tsx](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/src/CoreEngine/BunkerAndUI.tsx))**:
  - 벙커 메인 네비게이션 상단 바의 루블 표시 바로 옆에 **`[+1,000,000₽ 치트]`** 골드 버튼 배치 (어느 탭에서나 원클릭 무제한 충전 가능).
  - '설정 & 저장' 탭에도 **`[💰 개발자 치트: +1,000,000 루블 무제한 지급]`** 버튼 추가 연동.
- **검증 완료**: `verify_compile.ps1` (0 Errors), `sync_txt.ps1` (11개 1:1 동기화), `check_integrity.ps1` (9개 유닛 테스트 100% 통과).

### 2026-11-10 16:40 — Step 9: 멀티 PC 안티그래비티 연속 작업 가이드 및 원클릭 압축/셋업 툴체인 구축
- **멀티 PC 작업 가이드 작성 ([MULTI_PC_WORK_GUIDE.md](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/MULTI_PC_WORK_GUIDE.md))**:
  - 학교 PC, 집 PC, 노트북 등 어떤 Windows PC에서도 추가 설치 없이 안티그래비티와 프로젝트를 구동할 수 있는 완벽 가이드 작성.
  - 압축 시 `node_modules`(190MB) 제외 원칙, USB/클라우드 이관 방법, 최초 압축 해제 후 셋업, 안티그래비티 연동 첫 프롬프트, 슬래시 커맨드 활용법, FAQ 수록.
- **원클릭 자동 압축 스크립트 구축 ([Tools/pack_project.ps1](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/Tools/pack_project.ps1) & `프로젝트_압축하기.bat`)**:
  - `node_modules`, `dist`, `qa_out`, 임시 `.zip` 등을 자동 제외하고 포터블 Node와 모든 소스/에셋을 단 33MB 크기의 zip으로 5초 만에 생성.
- **새 PC 원클릭 셋업 & 자동 복구 ([처음설치_셋업.bat](file:///e:/202136009%20%ED%97%88%EC%84%B1%EC%A4%80/ZeroWeb_Zakov/처음설치_셋업.bat) & `게임실행.bat` 확장)**:
  - 새 PC에서 `처음설치_셋업.bat` 더블 클릭 시 `npm install` 및 컴파일/무결성 검사를 자동 실행.
  - `게임실행.bat`에 `node_modules` 누락 시 자동 설치 후 서버를 기동하는 2중 안전장치 탑재.
- **검증 완료**: `verify_compile.ps1` (0 Errors), `sync_txt.ps1` (11개 1:1 동기화 유지), `check_integrity.ps1` (53개 필수 경로 일치 및 9개 유닛 테스트 PASS).

### 2026-12-08 14:55 — Step 10 [Log #10]: 환경 복구, `Readme_Worker.md` 정제 및 PLM 6단계 베이스라인(`v0.1.0`) 구축
- **한 일 (Completed)**:
  - **워커 매뉴얼 정제 (`ECO-001`)**: `Readme_Worker.md`를 Unity 6(`GD_CodeFirstMD`) 전용 내용에서 `ZERO WEB : ZAKOV` (WebGL 2.0 + GitHub Pages + PLM) 전용으로 100% 순도 정제하고, Unity 보류 항목은 `_Archive_Hold/Readme_Worker_Unity_Archive.md`로 분리 보관.
  - **포터블 `npm` 결함 원인 규명 및 복구 (`NCR-001` CAPA 완료)**:
    - 기존 `Tools/pack_project.ps1`가 경로 중간의 `node_modules`까지 모두 제외해 `Tools/node/node_modules/npm`이 누락되던 결함 발견.
    - 공식 npm 레지스트리에서 `npm@11.3.0` 복구 후 `node_modules`(325 packages) 정상 설치 완료.
    - `Tools/pack_project.ps1`을 루트 1차 디렉토리(`$parts[0]`) 제외 방식으로 근본 수정하여 향후 멀티 PC 압축 시 재발 방지.
  - **PLM 6단계 공식 문서 체계 구축 (`docs/PLM/`)**:
    - `01_PRD_Requirements.md`, `02_Architecture_BOM.md`, `03_Release_Roadmap.md`, `04_ECR_ECO_AI_Log.md`, `05_Verification_QA_Matrix.md`, `06_GitHub_Pages_Deploy_Guide.md` 작성 및 `Tools/integrity_manifest.txt` 등록.
  - **검증 완료**: `verify_compile.ps1` (tsc 0 Errors, vite build 1.57s PASS), `sync_txt.ps1` (11/11 동기화), `check_integrity.ps1` (60개 필수 경로 일치 및 Vitest 9/9 PASS).
- **남은 일 (Next Steps & Todo)**:
  - **Step 11 (`v0.2.0`)**: `ZeroWeb Data` 46종 JSON 후행 쉼표 정규화 컴파일러(`Tools/compile_gamedata.mjs`) 구축 및 본편 무기(`aa12`~`vss`) 전수 파싱 검증 (`NCR-002` 해결).
  - **Step 12 (`v0.2.5`)**: `DEBUG [F1]` 8장 스크린샷 그리드 자동 크롭 파이프라인 + HTML 검수 시트 생성 (`NCR-003` 해결).
  - **Step 13 (`v0.3.0`)**: 46종 데이터 + 크롭 스프라이트 인게임 실전 연동 (무삭제 확장).
  - **Step 14 (`v1.0.0`)**: GitHub Pages 자동 배포(`.github/workflows/deploy.yml`) 및 브라우저 E2E QA 최종 마감.

### 2026-12-08 14:58 — Step 11 [Log #11]: `ZeroWeb Data` 46+1종 JSON 정규화 컴파일 파이프라인(`v0.2.0`) 구축
- **한 일 (Completed)**:
  - **상태머신 JSON 컴파일러 구축 (`Tools/compile_gamedata.mjs`)**: 문자열 리터럴을 보존하면서 GameMaker 비표준 문법(**15개 파일**, **후행 쉼표 116건**, **주석 43건**)을 자동 정제하여 **47/47 파일(총 1,662 엔트리, 번들 830.0 KB)** 100% 무손실 컴파일 완료 (`NCR-002` Closed).
  - **타입 안전 카탈로그 산출물 생성 (`src/Data/generated/`)**:
    - `gamedata_all.json`, `compile_report.json`, `vanilla_catalog.ts` 생성 및 `package.json`에 `compile:gamedata` 스크립트 등록.
    - 본편 무기 **66정 (`aa12` ~ `vintar_bc(VSS)`)** 확정 및 더미 키 2건(`no_item`, `no_weapon`) 사전 필터링 완료.
    - 주요 카테고리 집계: 무기 66, 부착물 251, 탄약 45, 방어구 52, 가방 24, 소모품 49, 의약품 11, 주사기 7, 수류탄 7, 잡템(바터) 222, 열쇠 18, NPC 126, 상인 14, 기지 키트 32.
  - **단위 테스트 확장 (`tests/gamedata.test.ts`)**: 4개 무결성 테스트(47/47 파싱, 본편 66정 범위, 13개 카테고리 수량, 무기↔탄약 교차 참조) 추가 → 총 **13/13 tests PASS**.
  - **PLM 문서 & 매니페스트 갱신**: `01_PRD`, `03_Roadmap`, `04_ECR_ECO_AI_Log`, `05_QA_Matrix`, `Tools/integrity_manifest.txt`(65개 필수 경로) 업데이트 완료.
- **남은 일 (Next Steps & Todo)**:
  - **Step 12 (`v0.2.5`)**: `DEBUG [F1]` 8장 스크린샷 그리드 자동 크롭 파이프라인 + HTML 검수 시트 생성 (`NCR-003` 해결).
  - **Step 13 (`v0.3.0`)**: 컴파일된 46종 데이터 + 크롭 스프라이트 인게임 실전 연동 (기존 코드 무삭제 확장).
  - **Step 14 (`v1.0.0`)**: GitHub Pages 자동 배포(`.github/workflows/deploy.yml`) 및 브라우저 E2E QA 최종 마감.

### 2026-12-08 15:07 — Step 12 [Log #12]: `DEBUG [F1]` 그리드 자동 크롭 파이프라인 & HTML 검수 시트 (`v0.2.5`)
- **한 일 (Completed)**:
  - **2560×1440 격자 정밀 측정**: `22×15` 정사각형 셀(`85.3333px`), 배경 RGB `(88,88,88)` 식별.
  - **그리드 자동 크롭기 구축 (`Tools/crop_sprites.ps1`)**: `.NET System.Drawing` 기반 외곽 Flood-Fill 배경 제거(내부 회색 디테일 100% 보존) + 1차 오검출(프레임/커서/3px 틈새/모드총기 7건) 피드백 튜닝으로 **본편 무기 66/66정 (`aa12` ~ `vintar_bc`) + 탄약/수류탄 93개 + 부착물 309개 = 총 468개 투명 PNG** 추출 완료 (`NCR-003` Closed).
  - **타입 안전 로더 & 육안 검수 뷰어 생성**: `src/Data/generated/sprite_manifest.json`, `src/Data/generated/sprite_catalog.ts`, `Tools/build_sprite_audit.mjs`, `public/sprite_audit.html` (`http://localhost:5173/sprite_audit.html`에서 즉시 검수 가능).
  - **로컬 실행 개선**: `게임실행.bat`을 Vite 준비 완료 후 브라우저가 열리도록 `--open` 방식으로 수정.
  - **검증 및 PLM 문서 갱신**: `tests/gamedata.test.ts`에 `TC-006` 2개 테스트 추가(총 15/15 PASS), `01_PRD`, `03_Roadmap`, `04_ECR_ECO_AI_Log`, `05_QA_Matrix`, `integrity_manifest.txt`(70개 필수 경로) 갱신.
- **남은 일 (Next Steps & Todo)**:
  - **Step 13 (`v0.3.0`)**: 컴파일된 46종 데이터 + 크롭 스프라이트를 기존 게임 엔진/UI(`GameStore`, `BunkerAndUI`, `items.ts`, `Sprites.ts`)에 무삭제 확장 연동.
  - **Step 14 (`v1.0.0`)**: GitHub Pages 자동 배포(`.github/workflows/deploy.yml`) 및 브라우저 E2E QA 최종 마감.

### 2026-12-08 15:25 — Step 13 [Log #13]: 무기고 · 워크벤치 11슬롯 드래그 & 드롭 커스텀 모딩 시스템 (`v0.3.0`)
- **한 일 (Completed)**:
  - **11슬롯 모딩 엔진 구축 (`src/CoreEngine/WorkbenchEngine.ts`)**: `STOCK`, `GRIP`, `BARREL`, `HANDGUARD`, `MAGAZINE`, `MUZZLE(brake)`, `SCOPE`, `ATTACHMENT 1~4` 11슬롯 및 본편 66정·251종 부착물 연동.
    - 핸드가드 장착 시 `att_1`~`att_4` 동적 레일 자동 개방(미지원 빨간색 → 지원 흰색) 및 핸드가드 교체 시 고아 부착물 자동 정리.
    - 전방 손잡이(`foregrip`) `ATTACHMENT 1` 전용 장착 규칙 엄격 검증.
    - 실시간 5대 스탯(`DAMAGE`, `ACCURACY`, `RECOIL`, `ERGONOMICS`, `MAGAZINE`) 10칸 세그먼트 계산 및 `localStorage` 영구 저장.
  - **원작 워크벤치 드래그 & 드롭 UI 구현 (`src/CoreEngine/ArmoryWorkbench.tsx` + `BunkerAndUI.tsx` 무삭제 확장)**:
    - 벙커 상단에 `무기고 · 워크벤치` 탭 추가.
    - 좌측 11슬롯 · 중앙 크롭 픽셀아트 프리뷰 · 하단 호환 파츠 그리드(드래그 소스) ↔ 장착 드롭 존 + `REMOVE` 버튼 · 우측 10칸 세그먼트 스탯 바(호버 증감 미리보기 포함) 구현.
  - **단위 테스트 확장 (`tests/workbench.test.ts`)**: 4개 테스트 추가 → 총 **19/19 tests PASS**.
  - **PLM 문서 & 매니페스트 갱신**: `ECO-002` Closed, `TC-007` PASS, `integrity_manifest.txt`(73개 필수 경로) 및 CoreEngine 13개 1:1 `.txt` 미러 동기화 완료.
- **남은 일 (Next Steps & Todo)**:
  - **Step 14 (`v1.0.0`)**: GitHub Pages 영구 구동 파이프라인(`.github/workflows/deploy.yml`) 구축 + 실제 브라우저 E2E QA (워크벤치 드래그&드롭 포함) + 기말고사 제출용 최종 PLM 보고서 마감.

### 2026-12-08 15:39 — Step 13.5 [Log #14]: `NCR-004` 핫픽스 — 66/66 무기 스프라이트 1:1 교정 & 실총명/동서구권 호환성 보정 (`v0.3.1`)
- **한 일 (Completed)**:
  - **66정 무기 스프라이트 1:1 완벽 교정 (`Tools/weapon_verified_map.json`)**: 2D First-Fit Bin-Packing 역추적 + Contact Sheet 육안 대조 + 웹 서치 교차 검증으로 본편 66정(`aa12`~`vintar_bc`) 좌표→ID를 100% 교정(`Unique=66, Nulls=0`). `Glock 17`, `AK-74`, `M4A1`, `Barrett M82`, `VSS Vintorez` 등 전 종 아이콘 일치 확인 및 `sprite_audit.html` 재생성.
  - **실총/실부품명 전면 적용 (`WorkbenchEngine.ts`)**: 라이센스 회피 가명(`CC12`, `EC 74`, `Vlok 17`, `N4o1`, `TSU`, `Edatech` 등)을 스크립트 원본 기준 실총/실부품명(`AA-12`, `AK-74`, `Glock 17`, `M4A1`, `PSO-1`, `EOTech` 등)으로 전면 치환.
  - **호환성 & 원작 수치 보정**: 권총(`type === 'pistol'`) 배율 광학 스코프(`scope_optic: true`) 차단, 동구권 도브테일 스코프(`Kobra/PSO/PU`) 서구권 총기 차단, `weapon.json` 기반 `FIRE MODE / RPM / RELOAD / OPTIC VIEW` 및 `서구권/동구권/하이브리드` 진영 배지 표시.
  - **회귀 테스트 & PLM 갱신**: `tests/workbench.test.ts`에 `NCR-004` 검증 2건 추가(총 **21/21 PASS**), `04_ECR_ECO_AI_Log.md` (`NCR-004` Closed), `05_QA_Matrix.md`, `integrity_manifest.txt`(74개 경로) 갱신.
- **남은 일 (Next Steps & Todo)**:
  - **Step 14 (`v1.0.0`)**: GitHub Pages 영구 구동 파이프라인(`.github/workflows/deploy.yml`) 구축 + 실제 브라우저 E2E QA + 기말고사 최종 PLM 보고서 마감.

### 2026-12-08 15:59 — Step 13.8 [Log #15]: `ECO-003` — 251종 부착물 PNG · 모듈러 조립/분해 캔버스 · 분해 계층 잠금 & `_BinVer/` 격리 (`v0.3.5`)
- **한 일 (Completed)**:
  - **구버전 카탈로그 `.txt` 11종 `_BinVer/` 격리**: `Ammo.txt`, `Armor.txt`, `Attachment.txt`, `Barrel.txt`, `Consumable.txt`, `Grip.txt`, `HandGuard.txt`, `Magazine.txt`, `Muzzle.txt`, `Stock.txt`, `Weapons.txt`를 `_BinVer/`로 안전 이동 (`_BinVer/README.md` 추가, `Tools/integrity_manifest.txt` 경로 동기화).
  - **251종 본편 부착물 PNG 매핑 & 모드 파츠 더미 보류 (`Tools/map_vanilla_mods.mjs`)**: `w_mod.json` 251/251종을 P1+P2 크롭 PNG에 1:1 매핑 완료. 나머지 유저 커스텀 모드 파츠(58개 + 모드 스크린샷 2장)는 `_Archive_Hold/mod_parts_dummy_hold.json`에 보류 격리.
  - **현실적 분해/조립 의존성 계층 (`WorkbenchEngine.ts`)**: `ATTACHMENT → HANDGUARD → BARREL` 분해 순서 잠금, 총열 미장착 시 핸드가드/총구 장착 차단, 필수 부품(`needed: true`) 누락 경고 및 탄창 제거 시 `MAGAZINE = 0` 반영.
  - **실시간 모듈러 조립/분해 `<canvas>` & 파츠 PNG 버튼 (`ArmoryWorkbench.tsx`)**: 부품 제거 시 해당 부위를 실제 투명 마스킹하여 리시버 뼈대로 표현하고, 커스텀 파츠 장착 시 `weapon.json` 좌표에 크롭된 부착물 PNG를 실시간 레이어 합성. 파츠 그리드 및 장착 칸에 실제 부착물 PNG 적용.
  - **전수 감사 & 검증 완료**: `ASh-12` 원작 수치(`30/80/85/50/10`) 정확 일치, 66정×251종 참조 오류 0건, 3단 검증 게이트 & Vitest 21/21 PASS.
- **남은 일 (Next Steps & Todo)**:
  - **Step 14 (`v1.0.0`)**: GitHub Pages 영구 구동 파이프라인(`.github/workflows/deploy.yml`) 구축 + 실제 브라우저 E2E QA + 기말고사 제출용 PLM 최종 보고서 마감.

### 2026-12-08 16:40 — Step 14 [Log #17]: `v1.0.0` 최종 릴리즈 — GitHub Pages 영구 배포 파이프라인 & 프로덕션 E2E QA 마감
- **한 일 (Completed)**:
  - **전 66정 본체 비례 정규화 조립 엔진 리뉴얼 (`NCR-006` Closed)**: `ArmoryWorkbench.tsx`에 `computeNormalizedModSize`, `boreY` 축 정렬, `dynamicBarrelTipX`/`dynamicHgEndX` 동적 끝단 연동 적용 및 브라우저 실구동 검증 통과.
  - **GitHub Pages 영구 자동 배포 파이프라인 구축**:
    - `.github/workflows/deploy.yml`: `main`/`master` push 시 `npm ci` → `typecheck` → `test` → `build` → `actions/deploy-pages` 자동 배포.
    - 프로젝트 대문 `README.md` 및 [docs/PLM/06_GitHub_Pages_Deploy_Guide.md](docs/PLM/06_GitHub_Pages_Deploy_Guide.md) 배포 운영 매뉴얼 완성.
  - **PLM 6단계 최종 마감**: `01_PRD`, `03_Roadmap`, `04_ECR_ECO_AI_Log` (`ECO-001~003`, `NCR-001~006` 전수 기록), `05_QA_Matrix` (`TC-001~TC-008` ALL PASS), `Tools/integrity_manifest.txt` (81개 필수 경로) 마감.
  - **프로덕션 `dist/` 최종 검증**: `sync_txt` (13/13), `verify_compile` (0 Errors), `check_integrity` (81 paths & 22/22 tests PASS), `vite preview` 기반 프로덕션 정적 번들 브라우저 E2E 검증(콘솔 에러 0건) 통과.
- **남은 일 (Next Steps & Future v1.1 Backlog)**:
  - GitHub 저장소 생성 후 `git push` (또는 GitHub Desktop Publish) → Settings → Pages → Source: `GitHub Actions` 설정으로 영구 URL 활성화.
  - 향후 `v1.1` 확장: 원작 인게임 총기별 완성 모딩 스크린샷/개별 레이어 에셋 추가 확보 시 `public/sprites/` 교체로 비주얼 고도화.

### 2026-12-15 03:20 — Step 15 [Log #18]: `ECO-004` — 스팀 창작마당 4대 모드 통합 & 원작 동일 모듈러 조립/착탈 워크벤치 (`v1.1.0`)
- **한 일 (Completed)**:
  - **화이트리스트 4개 모드 우선순위 빌드 컴파일러 구축 (`Tools/sync_workshop_mods.mjs`, `package.json` `sync:mods`)**:
    - 1순위 바닐라 베이스(`ZeroWeb Data/` 66정·251파츠 및 `public/sprites/` 폴백 무손실 보존) → 2순위 `3498157079` 오버홀(55정 `_base_game` + 132개 `_game` + 78개 인벤 PNG 추출, `WeaponSetWeaponModData` 좌표·`SpriteLoad` 피벗·`ItemSetName` 실명 적용, `15newweapon*` 신규 6종 및 `Dummies.script` 제외) → 3순위 `3586179887` ROF(64정 연사력 + `aa12`/`saiga12` 사격모드 오버라이드) → 4순위 `3787997812` VSS 리밸런스(`as_val` 데미지 `20`, `vintar_bc` 에르고 `75`/ROF `3`/반동 `40`, `handguard` `(28,13)` + 옵션(B) `grip` `(17,17)` 해금, VAL 탄창 3종 및 AK/AR 그립 3종 호환·탄창 스탯 반영) → 5순위 `3771153058` HK G11 K2(`HK_G11` 5.7x28mm, `HK_G11_special` 12.7x55mm 2종 + 전용 파츠 14종 + PNG 33장 `public/sprites/mods_g11/` 반영, 3점사 `Burst_Fire.script` 제외).
  - **스프라이트 카탈로그 & 모딩/레이드 엔진 확장 (`sprite_catalog.ts`, `WorkbenchEngine.ts`, `Types.ts`, `items.ts`, `AudioEngine.ts`)**:
    - 기존 테스트 계약(`VANILLA_WEAPON_IDS` 66, `getVanillaWeaponSummaries()` 66, `getAllModRecords()` 251, `VSS Vintorez` 명칭)을 100% 보존하면서 `getWorkbenchWeaponSummaries()`(68정) 및 `getWorkbenchModRecords()`(265종) 확장.
    - `WORKBENCH_MODULAR_TUNING` 중앙화, `reload_speed` 부호 정규화(`-40` = 빠른 재장전), `HK_G11` 2종 단발/연사(`['semi', 'auto']`) 및 바닐라 `57x28`/`127x55` 탄종 연동.
  - **원작 동일 1× 픽셀 모듈러 조립/착탈 렌더러 구현 (`ArmoryWorkbench.tsx`)**:
    - 오버홀 55정 + G11 2정(57정)에 대해 가짜 사각형 마스킹(`destination-out`), 빨간 점선 박스, 가짜 회색 막대를 전면 제거하고 순수 리시버 `_base_game` + 장착 파츠 전체를 `(slot.x - xorig, slot.y - yorig)`로 정수 배율 합성(해제 시 해당 파츠만 즉시 소멸, 핸드가드 해제 시 실제 총열 노출, 총열 끝단 총구 추종 및 핸드가드 레일 오프셋 체인 연동). 미포함 11정 및 119개 파츠는 바닐라 폴백 경로로 안전 보호.
  - **검증 및 브라우저 QA 완료**:
    - `tests/workshop_mods.test.ts` 6개 테스트 추가 및 `Tools/integrity_manifest.txt`(85개 경로) 갱신.
    - 3단 검증 게이트: `Tools/sync_txt.ps1`(13/13 동기화) → `Tools/verify_compile.ps1`(`tsc` 0 Errors, `vite build` 2.95s PASS) → `Tools/check_integrity.ps1`(85 paths & Vitest **28/28 PASS**).
    - 로컬 Vite 브라우저 QA: M4A1·VSS(`vintar_bc`)·`HK_G11`·`HK_G11_special` 전수 점검 결과 이미지 누락 0건, 콘솔/페이지/네트워크 에러 0건 확인.
- **남은 일 (Next Steps & Todo)**:
  - 필요 시 `git add` / `git commit` / `git push`로 GitHub Pages 배포 반영(`v1.1.0`).
  - 추후 추가 모드 또는 사운드 에셋 연동 시 `Tools/sync_workshop_mods.mjs` 화이트리스트 파이프라인을 통해 동일 우선순위 방식으로 무삭제 확장 가능.

### 2026-12-15 03:26 — Step 16 [Log #19]: `ECO-005` — 모바일 · PC 웹 화면 비율 적응형 어댑터 & 반응형 UI 구축 (`v1.1.5`)
- **한 일 (Completed)**:
  - **중앙 뷰포트 · 화면비율 어댑터 구축 (`src/CoreEngine/ViewportAdapter.ts` + `.txt` 미러, `index.html`, `src/index.css`)**:
    - `VIEWPORT_TUNING` 상수 블록 중앙화(`mobileMaxWidth`, `tabletMaxWidth`, `baseOrthoHalfHeight`, `minHorizontalHalfExtent`, `maxCameraAspect`).
    - 기기 등급(`mobile`/`tablet`/`desktop`/`ultrawide`), 화면 방향(`portrait`/`landscape`), 터치 여부 감지 및 `--zk-vw`, `--zk-vh`, `--zk-ui-scale` CSS 변수 주입.
    - `index.html`에 `viewport-fit=cover`, `src/index.css`에 `100dvh`·Safe-Area 변수·`.zk-btn` `touch-action: manipulation` 적용.
  - **2.5D 렌더러 & 전 UI 반응형 전환 (`App.tsx`, `WorldRenderer25D.tsx`, `BunkerAndUI.tsx`, `ArmoryWorkbench.tsx`)**:
    - `WorldRenderer25D.tsx`: `computeAdaptiveOrthoFrustum` + `ResizeObserver` + `orientationchange` 연동으로 모바일 세로·태블릿·PC 16:9·울트라와이드 21:9 비율별 시야 자동 보정.
    - `BunkerAndUI.tsx`: 상단 바 모바일 래핑·가로 스크롤 탭, 벙커 3열/상인/저널/사격장(`max-w-[500px] aspect-[5/3]`)/모딩 모달/레이드 HUD 반응형 전환.
    - `ArmoryWorkbench.tsx`: 반응형 3열·하단 파츠/장착존(`grid-cols-1 md:grid-cols-12`), 비율 유지 캔버스(`aspect-[520/172]`), 터치 기기 원탭 장착 지원.
  - **검증 및 다중 해상도 브라우저 QA 완료**:
    - `tests/viewport.test.ts` 3개 테스트 추가 및 `Tools/integrity_manifest.txt`(87개 경로) 갱신.
    - 3단 검증 게이트: `sync_txt.ps1`(14/14 동기화) → `verify_compile.ps1`(0 Errors, `vite build` 2.40s) → `check_integrity.ps1`(87 paths & Vitest **31/31 PASS**).
    - 브라우저 QA: PC(`1440×900`) 및 모바일 세로(`390×844`) 모두 가로 넘침 0건, 콘솔/네트워크 에러 0건, 이미지 누락 0건 확인.
### 2026-12-15 03:34 — Step 16.5 [Log #20]: `NCR-007` 핫픽스 — AR-15·폴백 탄창 삽탄부 절단, 좌우 굴곡 반전(`flipX`) & 리시버 뒤 Z-Order 교정
- **한 일 (Completed)**:
  - **원인 규명**: `_game` PNG가 없는 폴백 탄창(`mod_ar15_magazine_30`, `30_2`, `pmag`, `pmag_green`, `60` 등)의 인벤토리 아이콘을 그대로 붙이면서 ① 상단 약 40% 급탄 립/삽탄부가 외부에 노출되어 탄창이 과도하게 길게 튀어나오고, ② AR-15 탄창 아이콘 자체가 개머리판 방향(왼쪽)으로 휘어 있어 총구 반대쪽으로 거꾸로 꺾이며, ③ 탄창이 `BASE_RECEIVER` 위 레이어에 그려지던 결함 수정.
  - **수정 (`WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`)**: `WORKBENCH_MODULAR_TUNING`에 `fallbackMagTopCropRatio: 0.40` 및 `fallbackMagFlipXIds` 추가, 하단 삽탄식 총기 탄창을 `BASE_RECEIVER` 뒤 레이어로 배치(상단 삽탄식 `HK_G11` 제외).
  - **검증**: `tests/workshop_mods.test.ts` 회귀 테스트 추가 → 3단 검증 게이트(`sync_txt` 14/14 → `verify_compile` 0 Errors → `check_integrity` **32/32 PASS**) 및 M4A1·SCAR-L·AK-74 라이브 브라우저 QA(콘솔/네트워크 에러 0, 이미지 누락 0) 완료.
### 2026-12-15 03:41 — Step 16.8 [Log #21]: `ECO-006` — 2560×1440(QHD) 워크벤치 무기 캔버스(`840×280`) · 파츠 아이콘 확대 & 강조 박스 제거
- **한 일 (Completed)**:
  - **원인 규명**: 오버홀 리시버(`64×32` 등)에 투명 여백이 크고 `520×172` 캔버스와 `max-h-9`/`max-h-12` 이미지 제약으로 인해 소형 `32×16` 파츠 아이콘과 총기가 QHD 화면에서 과도하게 작게 표시됨.
  - **수정 (`ArmoryWorkbench.tsx`)**:
    - `ModularWeaponCanvas`에서 초록색 강조 사각형(`#a3e635`)·빈 슬롯 `+` 마커 제거, `840×280` 캔버스(`aspect-[3/1]`) 및 `1×` 합성 결과의 알파 스캔 타이트 바운딩 박스 트리밍(`getImageData`)으로 정수 배율(11×~16×) 큼지막한 픽셀아트 렌더링 적용.
    - 호환 파츠 그리드(`h-16 xl:h-20`, `w-full h-full object-contain`) 및 장착 칸(`h-44 xl:h-52`, `w-full h-24 xl:h-28`) 픽셀아트 업스케일링 적용.
  - **검증**: `sync_txt` (14/14) → `verify_compile` (0 Errors, 2.32s) → `check_integrity` (87 paths, **32/32 PASS**) 및 `2560×1440` QHD 라이브 브라우저 QA(M4A1·`HK_G11` 큼지막한 렌더링, 콘솔 에러 0, 이미지 누락 0) 통과.
- **남은 일 (Next Steps & Todo)**:
  - 로컬 서버(`http://localhost:5173/`) 가동 유지 중. 필요 시 `git push`로 GitHub Pages 반영.

### 2026-12-08 16:14 — Step 13.9 [Log #16]: `NCR-005` — 본편 부착물 251/251 개별 분리·명명(`mods_named/<id>.png`) & 스코프 몸체 비훼손 수정 (`v0.3.6`)
- **한 일 (Completed)**:
  - **부착물 251종 전수 분리 & 1:1 스크립트 ID 명명 (`Tools/build_mod_verified_map.mjs` → `Tools/mod_verified_map.json`)**:
    - `Tools/crop_sprites.ps1`의 부착물 `dilate=1` 정밀 조정으로 인접 뭉침(`P2 r3c1`, `P1 r12c3`) 완전 해소.
    - 4장 대형 Contact Sheet 육안 전수 대조 + GameMaker ASCII 정렬 + 15개 Bin-Packing 점프 교정으로 **251/251 형상 이상치 0건** 달성.
    - 모든 본편 부착물 PNG를 스크립트 ID 그대로 **`public/sprites/mods_named/<mod_id>.png`** (예: `mod_ar15_barrel_1.png`, `mod_ar15_handguard_2.png`, `mod_foregrip_1.png`, `mod_scope_eotech_1.png`)로 개별 저장 완료.
  - **스코프/부착물 몸체 파먹기 버그 수정 (`ArmoryWorkbench.tsx`)**: 장착 시 `destination-out` 본체 마스킹 제거, 총기 바깥쪽 상단/하단/전방 레일 좌표에 부착물이 얹히도록 정밀 보정.
  - **검수 시트 & 테스트 강화**: `public/sprite_audit.html`에 251종 명명 ID 반영, `tests/workbench.test.ts`에 251/251 디스크 실존·형상 비율 검증 추가 → **22/22 tests PASS**.
- **남은 일 (Next Steps & Todo)**:
  - **Step 14 (`v1.0.0`)**: GitHub Pages 영구 구동 파이프라인(`.github/workflows/deploy.yml`) 구축 + 실제 브라우저 E2E QA + 기말고사 제출용 PLM 최종 보고서 마감.

### 2026-12-08 16:40 — Step 14 [Log #17]: `v1.0.0` 최종 릴리즈 — GitHub Pages 영구 배포 파이프라인 & 프로덕션 E2E QA 마감
- **한 일 (Completed)**:
  - **전 66정 본체 비례 정규화 조립 엔진 리뉴얼 (`NCR-006` Closed)**: `ArmoryWorkbench.tsx`에 `computeNormalizedModSize`, `boreY` 축 정렬, `dynamicBarrelTipX`/`dynamicHgEndX` 동적 끝단 연동 적용 및 브라우저 실구동 검증 통과.
  - **GitHub Pages 영구 자동 배포 파이프라인 구축**:
    - `.github/workflows/deploy.yml`: `main`/`master` push 시 `npm ci` → `typecheck` → `test` → `build` → `actions/deploy-pages` 자동 배포.
    - 프로젝트 대문 `README.md` 및 [docs/PLM/06_GitHub_Pages_Deploy_Guide.md](docs/PLM/06_GitHub_Pages_Deploy_Guide.md) 배포 운영 매뉴얼 완성.
  - **PLM 6단계 최종 마감**: `01_PRD`, `03_Roadmap`, `04_ECR_ECO_AI_Log` (`ECO-001~003`, `NCR-001~006` 전수 기록), `05_QA_Matrix` (`TC-001~TC-008` ALL PASS), `Tools/integrity_manifest.txt` (81개 필수 경로) 마감.
  - **프로덕션 `dist/` 최종 검증**: `sync_txt` (13/13), `verify_compile` (0 Errors), `check_integrity` (81 paths & 22/22 tests PASS), `vite preview` 기반 프로덕션 정적 번들 브라우저 E2E 검증(콘솔 에러 0건) 통과.
- **남은 일 (Next Steps & Future v1.1 Backlog)**:
  - GitHub 저장소 생성 후 `git push` (또는 GitHub Desktop Publish) → Settings → Pages → Source: `GitHub Actions` 설정으로 영구 URL 활성화.
  - 향후 `v1.1` 확장: 원작 인게임 총기별 완성 모딩 스크린샷/개별 레이어 에셋 추가 확보 시 `public/sprites/` 교체로 비주얼 고도화.

### 2026-12-15 03:20 — Step 15 [Log #18]: `ECO-004` — 스팀 창작마당 4대 모드 통합 & 원작 동일 모듈러 조립/착탈 워크벤치 (`v1.1.0`)
- **한 일 (Completed)**:
  - **화이트리스트 4개 모드 우선순위 빌드 컴파일러 구축 (`Tools/sync_workshop_mods.mjs`, `package.json` `sync:mods`)**:
    - 1순위 바닐라 베이스(`ZeroWeb Data/` 66정·251파츠 및 `public/sprites/` 폴백 무손실 보존) → 2순위 `3498157079` 오버홀(55정 `_base_game` + 132개 `_game` + 78개 인벤 PNG 추출, `WeaponSetWeaponModData` 좌표·`SpriteLoad` 피벗·`ItemSetName` 실명 적용, `15newweapon*` 신규 6종 및 `Dummies.script` 제외) → 3순위 `3586179887` ROF(64정 연사력 + `aa12`/`saiga12` 사격모드 오버라이드) → 4순위 `3787997812` VSS 리밸런스(`as_val` 데미지 `20`, `vintar_bc` 에르고 `75`/ROF `3`/반동 `40`, `handguard` `(28,13)` + 옵션(B) `grip` `(17,17)` 해금, VAL 탄창 3종 및 AK/AR 그립 3종 호환·탄창 스탯 반영) → 5순위 `3771153058` HK G11 K2(`HK_G11` 5.7x28mm, `HK_G11_special` 12.7x55mm 2종 + 전용 파츠 14종 + PNG 33장 `public/sprites/mods_g11/` 반영, 3점사 `Burst_Fire.script` 제외).
  - **스프라이트 카탈로그 & 모딩/레이드 엔진 확장 (`sprite_catalog.ts`, `WorkbenchEngine.ts`, `Types.ts`, `items.ts`, `AudioEngine.ts`)**:
    - 기존 테스트 계약(`VANILLA_WEAPON_IDS` 66, `getVanillaWeaponSummaries()` 66, `getAllModRecords()` 251, `VSS Vintorez` 명칭)을 100% 보존하면서 `getWorkbenchWeaponSummaries()`(68정) 및 `getWorkbenchModRecords()`(265종) 확장.
    - `WORKBENCH_MODULAR_TUNING` 중앙화, `reload_speed` 부호 정규화(`-40` = 빠른 재장전), `HK_G11` 2종 단발/연사(`['semi', 'auto']`) 및 바닐라 `57x28`/`127x55` 탄종 연동.
  - **원작 동일 1× 픽셀 모듈러 조립/착탈 렌더러 구현 (`ArmoryWorkbench.tsx`)**:
    - 오버홀 55정 + G11 2정(57정)에 대해 가짜 사각형 마스킹(`destination-out`), 빨간 점선 박스, 가짜 회색 막대를 전면 제거하고 순수 리시버 `_base_game` + 장착 파츠 전체를 `(slot.x - xorig, slot.y - yorig)`로 정수 배율 합성(해제 시 해당 파츠만 즉시 소멸, 핸드가드 해제 시 실제 총열 노출, 총열 끝단 총구 추종 및 핸드가드 레일 오프셋 체인 연동). 미포함 11정 및 119개 파츠는 바닐라 폴백 경로로 안전 보호.
  - **검증 및 브라우저 QA 완료**:
    - `tests/workshop_mods.test.ts` 6개 테스트 추가 및 `Tools/integrity_manifest.txt`(85개 경로) 갱신.
    - 3단 검증 게이트: `Tools/sync_txt.ps1`(13/13 동기화) → `Tools/verify_compile.ps1`(`tsc` 0 Errors, `vite build` 2.95s PASS) → `Tools/check_integrity.ps1`(85 paths & Vitest **28/28 PASS**).
    - 로컬 Vite 브라우저 QA: M4A1·VSS(`vintar_bc`)·`HK_G11`·`HK_G11_special` 전수 점검 결과 이미지 누락 0건, 콘솔/페이지/네트워크 에러 0건 확인.
- **남은 일 (Next Steps & Todo)**:
  - 필요 시 `git add` / `git commit` / `git push`로 GitHub Pages 배포 반영(`v1.1.0`).
  - 추후 추가 모드 또는 사운드 에셋 연동 시 `Tools/sync_workshop_mods.mjs` 화이트리스트 파이프라인을 통해 동일 우선순위 방식으로 무삭제 확장 가능.

### 2026-12-15 03:26 — Step 16 [Log #19]: `ECO-005` — 모바일 · PC 웹 화면 비율 적응형 어댑터 & 반응형 UI 구축 (`v1.1.5`)
- **한 일 (Completed)**:
  - **중앙 뷰포트 · 화면비율 어댑터 구축 (`src/CoreEngine/ViewportAdapter.ts` + `.txt` 미러, `index.html`, `src/index.css`)**:
    - `VIEWPORT_TUNING` 상수 블록 중앙화(`mobileMaxWidth`, `tabletMaxWidth`, `baseOrthoHalfHeight`, `minHorizontalHalfExtent`, `maxCameraAspect`).
    - 기기 등급(`mobile`/`tablet`/`desktop`/`ultrawide`), 화면 방향(`portrait`/`landscape`), 터치 여부 감지 및 `--zk-vw`, `--zk-vh`, `--zk-ui-scale` CSS 변수 주입.
    - `index.html`에 `viewport-fit=cover`, `src/index.css`에 `100dvh`·Safe-Area 변수·`.zk-btn` `touch-action: manipulation` 적용.
  - **2.5D 렌더러 & 전 UI 반응형 전환 (`App.tsx`, `WorldRenderer25D.tsx`, `BunkerAndUI.tsx`, `ArmoryWorkbench.tsx`)**:
    - `WorldRenderer25D.tsx`: `computeAdaptiveOrthoFrustum` + `ResizeObserver` + `orientationchange` 연동으로 모바일 세로·태블릿·PC 16:9·울트라와이드 21:9 비율별 시야 자동 보정.
    - `BunkerAndUI.tsx`: 상단 바 모바일 래핑·가로 스크롤 탭, 벙커 3열/상인/저널/사격장(`max-w-[500px] aspect-[5/3]`)/모딩 모달/레이드 HUD 반응형 전환.
    - `ArmoryWorkbench.tsx`: 반응형 3열·하단 파츠/장착존(`grid-cols-1 md:grid-cols-12`), 비율 유지 캔버스(`aspect-[520/172]`), 터치 기기 원탭 장착 지원.
  - **검증 및 다중 해상도 브라우저 QA 완료**:
    - `tests/viewport.test.ts` 3개 테스트 추가 및 `Tools/integrity_manifest.txt`(87개 경로) 갱신.
    - 3단 검증 게이트: `sync_txt.ps1`(14/14 동기화) → `verify_compile.ps1`(0 Errors, `vite build` 2.40s) → `check_integrity.ps1`(87 paths & Vitest **31/31 PASS**).
    - 브라우저 QA: PC(`1440×900`) 및 모바일 세로(`390×844`) 모두 가로 넘침 0건, 콘솔/네트워크 에러 0건, 이미지 누락 0건 확인.
### 2026-12-15 03:34 — Step 16.5 [Log #20]: `NCR-007` 핫픽스 — AR-15·폴백 탄창 삽탄부 절단, 좌우 굴곡 반전(`flipX`) & 리시버 뒤 Z-Order 교정
- **한 일 (Completed)**:
  - **원인 규명**: `_game` PNG가 없는 폴백 탄창(`mod_ar15_magazine_30`, `30_2`, `pmag`, `pmag_green`, `60` 등)의 인벤토리 아이콘을 그대로 붙이면서 ① 상단 약 40% 급탄 립/삽탄부가 외부에 노출되어 탄창이 과도하게 길게 튀어나오고, ② AR-15 탄창 아이콘 자체가 개머리판 방향(왼쪽)으로 휘어 있어 총구 반대쪽으로 거꾸로 꺾이며, ③ 탄창이 `BASE_RECEIVER` 위 레이어에 그려지던 결함 수정.
  - **수정 (`WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`)**: `WORKBENCH_MODULAR_TUNING`에 `fallbackMagTopCropRatio: 0.40` 및 `fallbackMagFlipXIds` 추가, 하단 삽탄식 총기 탄창을 `BASE_RECEIVER` 뒤 레이어로 배치(상단 삽탄식 `HK_G11` 제외).
  - **검증**: `tests/workshop_mods.test.ts` 회귀 테스트 추가 → 3단 검증 게이트(`sync_txt` 14/14 → `verify_compile` 0 Errors → `check_integrity` **32/32 PASS**) 및 M4A1·SCAR-L·AK-74 라이브 브라우저 QA(콘솔/네트워크 에러 0, 이미지 누락 0) 완료.
### 2026-12-15 03:41 — Step 16.8 [Log #21]: `ECO-006` — 2560×1440(QHD) 워크벤치 무기 캔버스(`840×280`) · 파츠 아이콘 확대 & 강조 박스 제거
- **한 일 (Completed)**:
  - **원인 규명**: 오버홀 리시버(`64×32` 등)에 투명 여백이 크고 `520×172` 캔버스와 `max-h-9`/`max-h-12` 이미지 제약으로 인해 소형 `32×16` 파츠 아이콘과 총기가 QHD 화면에서 과도하게 작게 표시됨.
  - **수정 (`ArmoryWorkbench.tsx`)**:
    - `ModularWeaponCanvas`에서 초록색 강조 사각형(`#a3e635`)·빈 슬롯 `+` 마커 제거, `840×280` 캔버스(`aspect-[3/1]`) 및 `1×` 합성 결과의 알파 스캔 타이트 바운딩 박스 트리밍(`getImageData`)으로 정수 배율(11×~16×) 큼지막한 픽셀아트 렌더링 적용.
    - 호환 파츠 그리드(`h-16 xl:h-20`, `w-full h-full object-contain`) 및 장착 칸(`h-44 xl:h-52`, `w-full h-24 xl:h-28`) 픽셀아트 업스케일링 적용.
  - **검증**: `sync_txt` (14/14) → `verify_compile` (0 Errors, 2.32s) → `check_integrity` (87 paths, **32/32 PASS**) 및 `2560×1440` QHD 라이브 브라우저 QA(M4A1·`HK_G11` 큼지막한 렌더링, 콘솔 에러 0, 이미지 누락 0) 통과.
### 2026-12-15 04:34 — Step 16.9 [Log #22]: `ECO-007` — Hi-Res 2-Pass 캔버스 합성, 핸드가드 레일 원점 교정, VSS 그립 슬롯 제거 및 14총기·부착물 고증 보정
- **한 일 (Completed)**:
  - **2-Pass Hi-Res 캔버스 합성 업그레이드 (`ArmoryWorkbench.tsx`)**: Pass 1(1× `scratch`)에서 알파 바운딩 박스와 정수 배율(`scale`)만 산출하고 Pass 2(`840×280` `hiOff`)에서 전체 레이어를 고해상도로 직접 합성하여 `mods_named/` 폴백 파츠(AK 그립·AK/AR 소염기·소음기·전방 손잡이·`mod_laser_verde`·`mod_val_handguard_1`·탄창·가늠쇠)가 4×4px로 뭉개지거나 색감이 흐려지는 결함 근본 해결.
  - **핸드가드 레일 원점(`hgPlaced.ax/ay`) 버그 수정 (`ArmoryWorkbench.tsx`)**: Daniel Defense RIS II 9.5(`BLACK`, `FDE`, `Green`) 및 SCAR·M1A·P90·AUG·MP5·HK G11 등 `yorig !== 0` 핸드가드 18종의 `att_1`~`att_4` 레일 좌표를 이미지 좌상단(`hgPlaced.x, y`) 대신 게임 슬롯 원점(`hgPlaced.ax, ay`) 기준으로 교정해 포어그립 총열 침범 및 상단 레이저 부유 현상 일괄 해소.
  - **VSS `grip` 슬롯 제거 & 재동기화 (`Tools/sync_workshop_mods.mjs`, `tests/workshop_mods.test.ts`)**: `vintar_bc`의 옵션(B) `grip` 슬롯을 제거(`3787997812` 호환 그립 데이터는 보존, 워크벤치 VSS `GRIP` 슬롯 `N/A` 비활성화)하고 `storageKey`를 `v4`로 갱신 및 `pruneInactiveSlotMods` 정화 적용.
  - **파츠 고증·비율·총열 중심선 정밀 보정 (`WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`)**:
    - `fallbackMagTopCropRatio: 0.24` · `magazine: 11.2` + `mod_ar15_magazine_60`(D-60 드럼) / `mod_rpk_magazine`(95발 드럼) / `mod_ak74_magazine_60` 전용 오버라이드로 탄창 삽입 깊이·볼륨 정상화.
    - `mod_ar15_iron_sight` / `mod_ak74_sight_1` 후방 리시버 밀착 오프셋(`offsetX: -3.2 / -3.5`, `offsetY: 1.05`) 적용.
    - 2px 총열 중심선(`ay + 1.0`), `PWS CQB`·`KAC QDSS NT4` 2종·`Yankee Hill Annihilator`·AK 소염기 두께 상한(`brake: 2.9`, `silencer: 3.5`), `mod_groza_barrel_1~3` 일체형 피벗, `mod_val_handguard_1`, `mod_laser_verde` 채도 필터 보정.
    - 바닐라 폴백 Path B(`famas`, `g36`, `rpk`, `santa_ak`) 전용 마스크·총구 끝단·`att_1` 오프셋(`PATH_B_WEAPON_PROFILES`) 및 `getOpaqueCropRect` 도입.
  - **검증**: 3단 검증 게이트(`sync_txt` 14/14 → `verify_compile` 0 Errors → `check_integrity` 87 paths, Vitest **32/32 PASS**) 및 M4A1(DD RIS II 3종·D-60·PWS·NT4·Annihilator·BCM/DD포어그립·녹색레이저)·SCAR-L·AK-74·AK-12·AKM·AK-101·AK-15·AK-308·VSS·Groza-1/4·FAMAS·G36A1·RPK-16·Santa AK-74 라이브 브라우저 QA 완료(콘솔/네트워크 에러 0건, 시각적 정렬 정상 확인).
### 2026-12-15 04:43 — Step 16.95 [Log #23]: `ECO-008` — G36A1 기본 탄창 1×(`6×7`) 실루엣 추출·전 호환 총기 적용 & FDE/Green/PMAG 위치 정렬
- **한 일 (Completed)**:
  - **1× `6×7` AR-15 30발 탄창 4종 생성 (`public/sprites/mods_ar15_game/`)**: `G36A1`(`wp1_024_r06c18_3x2.png`) 기본 탄창의 정확한 `6×7` 픽셀 실루엣과 색상을 추출해 `s_mod_ar15_magazine_30_game.png`(STANAG), `s_mod_ar15_magazine_pmag_game.png`(PMAG Black), `s_mod_ar15_magazine_30_2_game.png`(PMAG FDE), `s_mod_ar15_magazine_pmag_green_game.png`(PMAG Green) 생성.
  - **내장 `_game` 스프라이트 연동 & G36A1 좌표 정렬 (`sprite_catalog.ts`, `ArmoryWorkbench.tsx`)**: `BUILT_IN_INGAME_MOD_SPRITES` 추가 및 `G36A1` Path B `magazineX: 0.585`, `magazineY: 0.568`, 마스크 `[0.50, 0.56, 0.20, 0.44]` 정렬로 `G36A1`·`M4A1`·`ADAR`·`SCAR-L` 전종에서 동일한 1× 픽셀 탄창 비율/위치 통일.
  - **검증**: `tests/workshop_mods.test.ts` 회귀 테스트 추가 → 3단 검증 게이트(`sync_txt` 14/14 → `verify_compile` 0 Errors → `check_integrity` 87 paths, Vitest **33/33 PASS**) 및 `G36A1`·`M4A1`·`ADAR`·`SCAR-L` 전 탄창 라이브 브라우저 QA(콘솔/네트워크 에러 0) 완료.
### 2026-12-15 05:20 — Step 17 [Log #24]: `ECO-009` — 인게임 스샷(`Portofolio`) 기반 M4A1 호환 누락 파츠 22종 1× 스프라이트 실측 추출 & 레일 `flipY` 복원 (`v1.2.0`)
- **한 일 (Completed)**:
  - **1× GameMaker 실측 추출 파이프라인 (`Tools/extract_portofolio_sprites.ps1` → `Tools/extracted_m4a1_manifest.json`)**:
    - 2560×1440 인게임 워크벤치 스샷 12장(`Portofolio/*.jpg`)에서 `step = 32/3` (`10.6667px`) 그리드로 `s_mod_m4_base_game.png` 리시버를 정밀 템플릿 매칭(`meanRGBDiff 1.58~1.83`)하여, 기존 오버홀에 이미 있는 개머리판·핸드가드·총열은 건드리지 않고 누락된 M4A1 호환 파츠 22종(`mod_ar15_iron_sight`, `mod_ar15_grip_1/2/green`, `mod_ar15_magazine_30/30_2/pmag/pmag_green/60`, `mod_ar15_silencer_1/2`, `mod_foregrip_2/3/4/6/7/7_desert/7_green`, `mod_laser_verde/rosso`, `mod_torch_1/2`)의 순수 1× PNG를 `public/sprites/mods_ingame_extracted/`로 추출 완료.
  - **내장 `_game` 스프라이트 카탈로그 및 원작 레일 `flipY` 미러링 (`sprite_catalog.ts`, `ArmoryWorkbench.tsx`)**:
    - `BUILT_IN_INGAME_MOD_SPRITES` 22종 전체 교체 연동(더 이상 인벤토리 아이콘 억지 축소를 쓰지 않고 1× 실측 `_game` 레이어 사용 → M4A1뿐 아니라 `G36A1`, `ADAR`, `SCAR-L`, `AK-12`, `AK-74`, `VSS`, `HK G11` 등 호환 총기 전체에 자동 반영).
    - 인게임 스샷 대조로 확인된 원작 레일 클램프 규칙(`att_4` 정방향, `att_2`/`att_3` 레이저·플래시라이트 `flipY` 수직 반전 및 `y = ay`)을 `ModularWeaponCanvas`에 구현.
  - **검증**: `tests/workshop_mods.test.ts` 22종 실존 검증 → `sync_txt`(14/14) → `verify_compile`(0 Errors, 2.35s) → `check_integrity`(87 paths, Vitest **33/33 PASS**). 라이브 브라우저 QA로 인게임 스샷(`044613`, `045134`, `045255`, `045327~045340`, `045431`) 5개 M4A1 조합 + `G36A1`/`SCAR-L`/`AK-12` 1:1 시각 일치 및 콘솔 에러 0건 확인.
- **남은 일 (Next Steps & Todo)**:
  - 로컬 서버(`http://localhost:5173/`, `task-602`) 가동 유지 중. 추가 스샷 제공 시 동일 방식으로 타 총기 파츠도 1:1 추출 확장 가능.
### 2026-12-15 05:42 — Step 18 [Log #25]: `v1.2.0` 패치 노트 문서화 및 Google Drive · 학교 PC GitHub Desktop 이관 가이드 갱신
- **한 일 (Completed)**:
  - **패치 노트 신규 작성 (`docs/PATCH_NOTES_v1.2.0.md`)**: `v1.1.0` ~ `v1.2.0` (`ECO-004` ~ `ECO-009`, `NCR-007`) 전체 내역(창작마당 4종 통합, PC·모바일 반응형 UI, Hi-Res 2-Pass/레일 앵커/VSS·14종 소총 보정, 인게임 스샷 22종 1× 추출 및 `flipY` 미러링, 3단 검증 결과)을 별도 `.md` 문서로 정리.
  - **`.gitignore` 및 다중 PC 작업 가이드 업데이트 (`MULTI_PC_WORK_GUIDE.md`, `.gitignore`)**:
    - 현재 워크스페이스에 `.git` 폴더가 없고 기존 원격 저장소 `StellaBlaster001/ZeroWeb_Zakov_Education` (`main` + `.github/workflows/deploy.yml` Pages 자동 배포)가 존재함을 확인.
    - `.gitignore`에 `*.zip` 및 `기말과제(인간 파일 보관용)/` 추가 (Google Drive 백업용 폴더가 GitHub 공개 저장소에 실수로 푸시되지 않도록 차단).
    - `MULTI_PC_WORK_GUIDE.md` 8장에 `프로젝트_압축하기.bat` 기반 Google Drive 백업, 학교 PC GitHub Desktop Clone(`.git` 유지) 후 안전 교체/커밋/푸시 절차 및 주의사항·피드백 기록.
  - **검증**: 3단 검증 게이트(`sync_txt.ps1` → `verify_compile.ps1` → `check_integrity.ps1`) 재확인.
