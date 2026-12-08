# 03. Release Roadmap & PLM Baseline Plan

| 항목 | 내용 |
| :--- | :--- |
| **문서 ID** | `PLM-03-ROADMAP` |
| **버전 / 상태** | `v1.0.0` (Release Complete) |
| **최종 갱신일** | 2026-12-08 |

---

## 1. PLM 릴리즈 베이스라인 계획 (`v0.1.0` → `v1.0.0`)

| 버전 베이스라인 | 개발 단계 | 핵심 목표 (Deliverables) | 통과 게이트 (Exit Criteria) | 상태 |
| :--- | :--- | :--- | :--- | :---: |
| **`v0.1.0`** | Step 0 ~ Step 10 | 기존 2.5D 프로토타입 복구 + 포터블 Node/npm 환경 복원 + `Readme_Worker.md` 정제 + **PLM 6단계 문서 베이스라인 구축** | `npm install` 완료, `verify_compile` 0 Errors, `check_integrity` PASS | **완료 (PASS)** |
| **`v0.2.0`** | Step 11 | `ZeroWeb Data` **46종 JSON 전체 정규화 & 컴파일 파이프라인** (`Tools/compile_gamedata.mjs` → `src/Data/generated/`) | 46/46 JSON 파싱 성공 0 Error, 본편 무기(`aa12`~`vss`) 전수 검증 테스트 통과 | **완료 (PASS)** |
| **`v0.2.5`** | Step 12 | `DEBUG [F1]` 8장 스크린샷 **그리드 자동 크롭 파이프라인** + 투명 PNG 추출 + JSON ID 1:1 매핑 + HTML 검수 시트 | 본편 무기 66/66·탄약/수류탄 93·부착물 309 크롭 및 검수 시트 생성 + Vitest PASS | **완료 (PASS)** |
| **`v0.3.0`** | Step 13 | **무기고 · 워크벤치 11슬롯 드래그 & 드롭 커스텀 모딩 시스템**(`WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`) + 본편 66정·251종 부착물 실전 연동 | 11슬롯 동적 핸드가드 레일·포어그립 `att_1` 제한·실시간 10칸 스탯 바 + Vitest 19/19 PASS | **완료 (PASS)** |
| **`v1.0.0`** | Step 14 | **GitHub Pages 영구 구동 파이프라인**(`.github/workflows/deploy.yml`, `README.md`), 프로덕션 `dist/` 브라우저 E2E QA, 최종 PLM 보고서 마감 | `vite preview` 프로덕션 E2E 콘솔 에러 0건, 3단 게이트 & Vitest 22/22 PASS | **완료 (PASS)** |

---

## 2. Gate Review 운영 기준 (단계 전환 규칙)

각 버전 베이스라인은 다음 4개 조건을 모두 만족해야 다음 단계로 이관(Promote)됩니다:
1. **Build Gate**: `Tools/verify_compile.ps1` → TypeScript 0 Errors & `vite build` 성공.
2. **Mirror & Integrity Gate**: `Tools/sync_txt.ps1` 동기화 후 `Tools/check_integrity.ps1` → 모든 필수 파일/해시/Vitest 테스트 PASS.
3. **Traceability Gate**: [LOG.md](../../LOG.md) 및 [04_ECR_ECO_AI_Log.md](./04_ECR_ECO_AI_Log.md)에 변경 내역·막힘/해결 기록 업데이트.
4. **Director Approval Gate**: 다음 단계 진입 전 인간 디렉터의 검토 및 **`"go"`** 승인 획득.
