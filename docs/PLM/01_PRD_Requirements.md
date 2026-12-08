# 01. Product Requirements Document (PRD) — 요구사항 기준선

| 항목 | 내용 |
| :--- | :--- |
| **문서 ID** | `PLM-01-PRD` |
| **버전 / 상태** | `v1.0.0` (Release Complete — All Requirements Met) |
| **제품명** | **ZERO WEB : ZAKOV** (WebGL 2.0 Top-Down Extraction Shooter) |
| **프로젝트 목적** | ① 교육용 기말고사 과제 (PLM 전 주기 관리 실증) ② AI 협업 구현 한계 및 인간 개입 수정 가능성 검증 ③ GitHub Pages 영구 무료 웹 구동 |
| **원본 기획서** | [zero_web_zakov.md](../../zero_web_zakov.md) |
| **작성 / 갱신일** | 2026-12-08 |

---

## 1. 제품 비전 및 범위 (Product Scope)

- **핵심 가치**: 스팀 발매작 *ZERO Sievert*의 하드코어 탑다운 포스트아포칼립스 익스트랙션 슈터 게임 루프(벙커 정비 ↔ 레이드 출격 ↔ 교전·파밍 ↔ 탈출·정산)를 별도 설치 없이 데스크톱 웹 브라우저(WebGL 2.0)에서 60FPS로 영구 구동.
- **콘텐츠 범위 확정**:
  - **데이터 계층**: `ZeroWeb Data/` 46종 JSON 전체를 정규화·카탈로그화하여 통합 (`v0.2.0`).
  - **무기 범위**: 원작 본편(Vanilla) 총기 **`aa12` ~ `vss`** 까지만 구현 (모드 총기 제외).
  - **스프라이트**: `ZeroWeb Data/ZeroSievert_Ingame_ItemSprite/` 8장 `DEBUG [F1]` 그리드 스크린샷에서 본편 아이템 격자 자동 크롭 + 검수 보정 파이프라인 구축 (`v0.2.5`).

---

## 2. 요구사항 명세표 (Requirements Baseline)

| REQ ID | 영역 | 요구사항 설명 | 우선순위 | 목표 버전 | 현재 상태 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `REQ-001` | 렌더링/WebGL | Three.js 기반 아이소메트릭 2.5D 하이브리드 렌더링(셀 셰이딩 3D 지형 + 2D 스프라이트 빌보드) | Must | v0.1.0 | 구현 완료 (PASS) |
| `REQ-002` | 시야/전술 | 360° 근접 감지 + 마우스 원뿔형 시야(Cone FoV) + 엄폐물 뒤 전장 안개(Fog of War) 레이캐스트 | Must | v0.1.0 | 구현 완료 (PASS) |
| `REQ-003` | 조작/카메라 | 화면 기준 8방향 WASD, Shift 질주(소음·스태미나), 우클릭 ADS 카메라 패닝 및 탄착군 수렴 | Must | v0.1.0 | 구현 완료 (PASS) |
| `REQ-004` | 전투/탄도 | 탄종(FMJ/PS/AP) 및 방어구 등급(1~6) 관통 공식, 출혈, 부위 모딩 스탯 합산 | Must | v0.1.0 | 구현 완료 (PASS) |
| `REQ-005` | 생존/인벤토리 | 5대 생존 지표(HP·방사능·허기·갈증·스태미나), 그리드 기반 창고/가방 인벤토리, 탈출 타이머 | Must | v0.1.0 | 구현 완료 (PASS) |
| `REQ-006` | 월드/AI/팩션 | 5개 절차적 맵(숲·임시캠프·산업·쇼핑몰·자코프), 보스, 5대 팩션 평판 및 상호 교전 AI | Must | v0.1.0 | 구현 완료 (PASS) |
| `REQ-007` | 벙커/오디오 | 벙커 모듈 건설(저널 `J`), 3D 공간 Web Audio 절차적 사운드, 야간 NVG 포스트 이펙트 | Should | v0.1.0 | 구현 완료 (PASS) |
| `REQ-008` | PLM/거버넌스 | PLM 6단계 문서 체계 구축 및 AI 한계/수정 과정(ECR/ECO/NCR) 공식 추적 관리 | Must | v0.1.0 | 완료 (Step 10) |
| `REQ-009` | 데이터 파이프라인 | `ZeroWeb Data` 46종 JSON의 비표준 구문(후행 쉼표 등) 정규화 컴파일러 및 타입 안전 번들 생성 | Must | v0.2.0 | 완료 (Step 11) |
| `REQ-010` | 본편 무기 범위 | 본편(Vanilla) 총기 `aa12` ~ `vss` 66정 및 11슬롯 무기고 워크벤치 드래그&드롭 커스텀 모딩 통합 | Must | v0.3.0 | 완료 (Step 13) |
| `REQ-011` | 스프라이트 크롭 | `DEBUG [F1]` 그리드 스크린샷 자동 분할(칸 수 `w×h` 판별 + 배경 제거) 및 HTML 검수 시트 생성 | Must | v0.2.5 | 완료 (Step 12) |
| `REQ-012` | 영구 웹 배포 | GitHub Pages 정적 호스팅 호환 빌드(`base: './'`) + GitHub Actions 자동 배포(`.github/workflows/deploy.yml`) | Must | v1.0.0 | 완료 (Step 14) |
| `REQ-013` | 품질 게이트 | `verify_compile.ps1` 0 Errors, `sync_txt.ps1` 1:1 미러, `check_integrity.ps1` + Vitest 100% PASS | Must | All | 상시 게이트 |
| `REQ-014` | 멀티 PC 호환 | 포터블 Node(`Tools/node`) 및 `pack_project.ps1`로 학교↔집 PC 무설치 연속 작업 보장 | Should | v0.1.0 | 복구 완료 (NCR-001) |

---

## 3. 비기능 요구사항 (Non-Functional Requirements)

- **성능**: 일반 데스크톱 브라우저(Chrome/Edge) WebGL 2.0 환경에서 안정적 60FPS 목표.
- **이식성**: 백엔드 서버 의존성 **0** (100% 클라이언트 정적 파일 + `localStorage` 영구 세이브/JSON 내보내기).
- **유지보수성**: `Readme_Worker.md` 7대 골든 룰 준수 — 단방향 의존성 계층, 1:1 `.txt` 미러, 튜닝 파라미터 상수 분리.
