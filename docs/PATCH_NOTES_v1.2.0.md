# ZERO WEB : ZAKOV — Patch Notes v1.2.0

- **Release Date**: 2026-12-15
- **Scope**: `v1.1.0` ~ `v1.2.0` (`ECO-004` ~ `ECO-009`, `NCR-007` / Step 15 ~ Step 17)
- **Previous Baseline**: `ZeroWeb Data` 바닐라 무기/모딩 시스템

---

## 1. Steam Workshop 화이트리스트 4종 모드 통합 (`v1.1.0` / `ECO-004`)

바닐라 무기 66종 + HK G11 2종 = **총 68종 무기**, **파츠 265종** 체계를 구축했으며, 오버홀에 없는 항목은 기존 `public/sprites/` 바닐라 폴백을 보존해 누락 크래시를 방지했습니다.

1. **Weapon Sprite Overhaul (`3498157079`)**
   - 오버홀 총기 베이스(`_base_game`) 55종, 파츠 조립용(`_game`) 132종, 인벤토리 PNG 78종 반영 (`15newweapon*`, `Dummies.script` 제외)
   - `scripts/*.script`의 파츠 부착 좌표(offset) 및 피벗을 웹 모딩 렌더러에 반영
   - `ItemSetName` 기반 실제 총기·파츠 명칭 적용 (내부 아이템 ID `weapon_*`, `mod_*` 및 기존 호환성 불변 유지)
2. **Realistic Weapon Rate of Fire (`3586179887`)**
   - 64종 무기 연사력(ROF) 수치 오버라이드 및 `aa12`, `saiga12` 연사 사격 지원
3. **VSS Vintorez rebalance (`3787997812`)** — ROF 모드보다 후순위 덮어쓰기 적용
   - `as_val` 데미지 `20`, `vintar_bc` 에르고 `75` / ROF `3` / 반동 `40` 적용
   - 바닐라 VSS(`vintar_bc`)에 `handguard` 슬롯(`28, 13`, `mod_val_handguard_1`) 해금
   - VAL 탄창 3종(`mod_val_magazine_1~3`) 호환 추가 및 스탯 조정 반영
4. **HK G11 K2 Modular Rifle (`3771153058`)**
   - `HK_G11` (`5.7x28mm`), `HK_G11_special` (`12.7x55mm`) 무기 2종 추가
   - 전용 파츠 14종 및 스프라이트 PNG 33장(`public/sprites/mods_g11/`) 반영
   - 기존 단발/연사 사격 체계 연동 (`Burst_Fire` 3점사 로직 제외)
5. **워크벤치 네이티브 1× 모듈러 조립/해제 연동**
   - `ArmoryWorkbench.tsx`, `WorkbenchEngine.ts`에서 파츠 장착/해제 시 실제 총기 스프라이트 레이어가 즉시 반영되도록 구현

---

## 2. PC · 모바일 반응형 뷰포트 및 워크벤치 UI 개선 (`v1.1.5` ~ `v1.1.6` / `ECO-005`, `NCR-007`, `ECO-006`)

- `src/CoreEngine/ViewportAdapter.ts` (`VIEWPORT_TUNING`) 추가 및 `100dvh`, `viewport-fit=cover` 적용
- `WorldRenderer25D.tsx`, `BunkerAndUI.tsx`, `ArmoryWorkbench.tsx` 반응형 레이아웃 대응 (`tests/viewport.test.ts` 추가)
- 워크벤치 캔버스 크기를 `840×280`으로 확대하고 알파 트림(`getOpaqueCropRect`) 기반 정수 배율 업스케일 적용
- 시인성을 떨어뜨리던 초록색 강조 하이라이트 박스 제거 및 파츠 카드 PNG 업스케일 적용

---

## 3. 무기 · 파츠 모딩 좌표 및 렌더링 정합성 개선 (`v1.1.7` / `ECO-007`)

- **Path A 2-Pass Hi-Res 합성 파이프라인**: 오프스크린 Hi-Res 캔버스(`hiOff`) 합성으로 선명도 및 부착 정밀도 개선
- **핸드가드 레일 원점 앵커(`hgPlaced.ax/ay`) 보정**: 다니엘 디펜스 RIS II 9.5 (BLACK / FDE / GREEN) 포함 18종 핸드가드 및 SCAR, M1A, P90, AUG, MP5, G11 레일 부착물(포어그립·레이저·라이트) 위치 정상화
- **VSS 사양 정정**: `Tools/sync_workshop_mods.mjs`에서 `vintar_bc`의 임시 `grip` 슬롯을 제거해 바닐라 사양에 맞춤 (`vintar_bc.weapon.mods.grip === undefined`)
- **프로필 및 폴백 보정**:
  - `PATH_B_WEAPON_PROFILES` (`famas`, `g36`, `rpk`, `santa_ak`) 추가 및 14종 소총(AK/AR-15/VSS/FAMAS/G36/Groza/RPK 등) 모딩 크래시·좌표 오류 수정
  - `WorkbenchEngine.ts` 저장소 키를 `zeroweb_zakov_workbench_builds_v4`로 갱신하고 `sanitize` / `pruneInactiveSlotMods`로 구버전 비활성 슬롯 데이터 정리
  - `WORKBENCH_MODULAR_TUNING` (`fallbackMagTopCropRatio: 0.24`, `fallbackMaxHeightByType`, `fallbackModOverrides`) 정비

---

## 4. 인게임 스크린샷 기반 1× 스프라이트 추출 및 레일 반전 보정 (`v1.1.8` ~ `v1.2.0` / `ECO-008`, `ECO-009`)

- `Tools/extract_portofolio_sprites.ps1` 및 `Tools/extracted_m4a1_manifest.json`으로 `2560×1440` 인게임 워크벤치 스크린샷에서 M4A1 호환 1× RGBA `_game.png` 스프라이트 **22종** 추출 (`public/sprites/mods_ingame_extracted/*.png`)
- `src/Data/generated/sprite_catalog.ts`의 `BUILT_IN_INGAME_MOD_SPRITES`에 22종 전량 연동하고 구형 `public/sprites/mods_ar15_game/` 정리
- `ArmoryWorkbench.tsx`에 `att_2`, `att_3` 전술 레이저·라이트 상하 반전(`flipY`) 클램프 미러링 적용

---

## 5. 검증 및 무결성 결과

| 검증 항목 | 결과 | 세부 내역 |
| --- | --- | --- |
| 1:1 `.txt` 미러 동기화 (`Tools/sync_txt.ps1`) | PASS | 14/14 파일 동기화 완료 |
| TypeScript & Vite 빌드 (`Tools/verify_compile.ps1`) | PASS | `tsc --noEmit` + `vite build` 0 Errors |
| 무결성 & 유닛 테스트 (`Tools/check_integrity.ps1`) | PASS | 매니페스트 87개 경로 검증, Vitest 5/5 파일 · 33/33 테스트 통과 |
| 로컬 웹 라이브 QA (`http://localhost:5173/`) | PASS | 콘솔 에러 및 네트워크 누락 0건 |

---

## 관련 문서
- [README.md](../README.md)
- [LOG.md](../LOG.md)
- [04_ECR_ECO_AI_Log.md](./PLM/04_ECR_ECO_AI_Log.md)
