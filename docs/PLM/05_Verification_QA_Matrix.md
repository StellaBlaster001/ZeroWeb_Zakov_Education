# 05. Verification & QA Matrix (검증 및 품질 보증 매트릭스)

| 항목 | 내용 |
| :--- | :--- |
| **문서 ID** | `PLM-05-QA-MATRIX` |
| **버전 / 상태** | `v1.0.0` (Release Verified — ALL PASS) |
| **최종 검증 일시** | 2026-12-08 16:39 |

---

## 1. v0.1.0 베이스라인 3단 검증 게이트 실측 결과

| 검증 게이트 | 실행 명령 | 측정 결과 | 판정 |
| :--- | :--- | :--- | :---: |
| **Gate 1: TypeScript 타입 검사** | `Tools/verify_compile.ps1` (`tsc --noEmit`) | `tsc exit=0`, `errors=0` | **PASS** |
| **Gate 2: 프로덕션 번들 빌드** | `Tools/verify_compile.ps1` (`vite build`) | 53 modules, 1.57s (`index.js` 381.17 kB / `three.js` 526.76 kB) | **PASS** |
| **Gate 3: 1:1 `.txt` 미러 동기화** | `Tools/sync_txt.ps1` | `sources=11`, `unchanged=11`, `orphans=0` | **PASS** |
| **Gate 4: 무결성 & 단위 테스트** | `Tools/check_integrity.ps1` (`vitest run`) | 필수 경로 60개(PLM 반영 후) 일치, `tests/core.test.ts` **9/9 tests PASS** (23ms) | **PASS** |

---

## 2. 요구사항(REQ) ↔ 검증 항목(TC) 추적 매트릭스

| TC ID | 관련 REQ | 검증 대상 | 검증 방식 | 목표 버전 | 현재 결과 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| `TC-001` | `REQ-001~007` | 기존 코어 로직(탄도·관통·인벤토리·팩션·맵생성·세이브) | `tests/core.test.ts` (9 tests) | v0.1.0 | **PASS** |
| `TC-002` | `REQ-013` | TypeScript 정적 타입 검사 & Vite 프로덕션 번들 | `Tools/verify_compile.ps1` | v0.1.0 | **PASS** |
| `TC-003` | `REQ-013` | `src/CoreEngine` 11종 1:1 `.txt` 해시 일치 & 매니페스트 | `Tools/check_integrity.ps1` | v0.1.0 | **PASS** |
| `TC-004` | `REQ-014` | 포터블 `Tools/node` (`node v24.22.2` + `npm 11.3.0`) `npm install` | 실환경 복구 & `pack_project.ps1` 수정 | v0.1.0 | **PASS** |
| `TC-005` | `REQ-009`, `REQ-010` | `ZeroWeb Data` 47/47 JSON 무오류 컴파일 & `aa12`~`vintar_bc(VSS)` 66정·탄약 교차참조 검증 | `Tools/compile_gamedata.mjs` + `tests/gamedata.test.ts` (4/4 PASS) | v0.2.0 | **PASS** |
| `TC-006` | `REQ-011` | `DEBUG [F1]` 그리드 자동 크롭 PNG 468종(본편 무기 66/66) 및 `public/sprite_audit.html` 검증 | `Tools/crop_sprites.ps1` + `tests/gamedata.test.ts` (6/6 PASS) + PNG 육안 검수 | v0.2.5 | **PASS** |
| `TC-007` | `REQ-010`, `REQ-011` | 무기고 워크벤치 11슬롯, 251/251 개별 명명 부착물 PNG(`mods_named/<id>.png`, 이상치 0), 몸체 비훼손 레일 오버레이, `ATT→HG→BARREL` 잠금 | `tests/workbench.test.ts` (7/7 PASS) + `verify_compile` 0 Errors | v0.3.6 | **PASS** |
| `TC-008` | `REQ-012` | GitHub Pages 정적 빌드(`dist/`) 상대경로 로딩, `무기고 · 워크벤치` + `sprite_audit.html` E2E(콘솔 에러 0건) | `.github/workflows/deploy.yml` + `vite preview` 브라우저 E2E 검증 | v1.0.0 | **PASS** |
