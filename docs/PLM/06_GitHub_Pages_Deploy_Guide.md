# 06. GitHub Pages 영구 배포 및 운영 가이드 (Release & Operations)

| 항목 | 내용 |
| :--- | :--- |
| **문서 ID** | `PLM-06-RELEASE-OPS` |
| **버전 / 상태** | `v1.0.0` (Release Ready — Verified) |
| **자동 배포 워크플로우** | `.github/workflows/deploy.yml` |
| **영구 호스팅 URL 형식** | `https://<GitHub아이디>.github.io/<저장소이름>/` |
| **최종 갱신일** | 2026-12-08 |

---

## 1. 정적 호스팅 아키텍처 최종 점검 (`v1.0.0`)

| 점검 항목 | 요구 조건 | 최종 상태 |
| :--- | :--- | :---: |
| 상대 경로 빌드 (`base`) | `vite.config.ts`에 `base: './'` 설정 (서브경로 404 방지) | **PASS** |
| 백엔드 의존성 제거 | 100% 정적 JS/CSS/WebGL/PNG + `localStorage` 영구 세이브 | **PASS** |
| 대용량 로컬 런타임 제외 | `.gitignore`에 `Tools/node/` (93MB `node.exe`) 제외로 GitHub 100MB 제한 준수 | **PASS** |
| GitHub Actions CI/CD | `.github/workflows/deploy.yml` — `npm ci` → `typecheck` → `test` → `build` → `deploy-pages` | **PASS** |
| 스프라이트 검수 시트 포함 | `public/sprite_audit.html` + `public/sprites/` 정적 빌드(`dist/`) 자동 포함 | **PASS** |
| 프로덕션 `dist/` E2E 검증 | `vite preview` 기반 실제 브라우저 벙커·워크벤치·검수 시트 콘솔 에러 0건 | **PASS** |

---

## 2. GitHub Pages 영구 구동 설정 절차 (최초 1회 · 약 3분)

### 방법 A · GitHub Desktop 또는 Git CLI 사용 (추천)

1. GitHub 웹사이트([github.com](https://github.com))에서 **New repository** 클릭 → 저장소 이름 입력 (예: `ZeroWeb-Zakov`) → **Public** 선택 후 생성 *(무료 계정에서 GitHub Pages는 Public 저장소 필요)*.
2. PC에 Git이 설치되어 있다면 프로젝트 폴더에서 아래 5줄 실행:
   ```powershell
   git init
   git branch -M main
   git add .
   git commit -m "Release v1.0.0: ZERO WEB ZAKOV (PLM + 11-Slot Armory Workbench)"
   git remote add origin https://github.com/<본인GitHub아이디>/<저장소이름>.git
   git push -u origin main
   ```
   *(Git CLI가 설치되어 있지 않다면 [GitHub Desktop](https://desktop.github.com/) 설치 후 `Add Existing Repository` → `Publish repository` 클릭만으로 동일하게 완료됩니다!)*
3. GitHub 저장소 상단 메뉴 **Settings → Pages** 이동:
   - **Build and deployment → Source**를 **`GitHub Actions`**로 선택!
4. 상단 **Actions** 탭에서 `Deploy ZERO WEB : ZAKOV to GitHub Pages` 워크플로우가 녹색 체크(✓)로 완료되면 (약 1~2분 소요), 표시된 영구 URL로 평생 무료 접속 가능:
   - **메인 게임 & 무기고 워크벤치**: `https://<아이디>.github.io/<저장소이름>/`
   - **스프라이트 1:1 검수 시트**: `https://<아이디>.github.io/<저장소이름>/sprite_audit.html`

---

## 3. 향후 업데이트 방법 (예: 원작 완성형 모딩 사진 추가 시)

1. 로컬에서 수정 후 3단 검증 게이트 통과 확인:
   ```powershell
   powershell -ExecutionPolicy Bypass -File Tools/sync_txt.ps1
   powershell -ExecutionPolicy Bypass -File Tools/verify_compile.ps1
   powershell -ExecutionPolicy Bypass -File Tools/check_integrity.ps1
   ```
2. `git add .` → `git commit -m "..."` → `git push`만 하면 GitHub Actions가 자동으로 테스트·빌드 후 1분 내에 라이브 웹사이트를 갱신합니다.

---

## 4. 교육용 배포 고지

본 배포본은 **대학교 기말고사 과제(PLM 방법론 적용 및 AI 협업 한계/수정 실증)**를 위한 비상업적 교육용 프로젝트입니다.
