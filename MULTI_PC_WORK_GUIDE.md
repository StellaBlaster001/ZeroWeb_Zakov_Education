# ZERO WEB : ZAKOV — 멀티 디바이스(학교 PC ↔ 집 PC) 안티그래비티 연속 작업 가이드

> **프로젝트**: ZERO WEB : ZAKOV (웹 기반 아이소메트릭 2.5D PvE 탈출 슈터)  
> **핵심 원칙**: 무설치 포터블 구동 (Zero-Configuration) · `CodeFirst_Rule.txt` 준수 · `LOG.md` 연속성 보존  
> **문서 버전**: 2026-11-10

---

## 1. 개요 & 멀티 환경 작업의 핵심

본 프로젝트는 **학교 실습실 PC, 집 데스크탑, 노트북 등 어떤 기기에서든 추가 도구(Node.js 전역 설치, 파이썬 등)나 Windows 관리자 권한 없이** 구글 안티그래비티(Google Antigravity)를 통해 즉시 이어서 개발하고 테스트할 수 있도록 설계되었습니다.

- **포터블 Node.js 내장**: `Tools/node/`에 공식 LTS 포터블 런타임이 포함되어 있어 윈도우 시스템 환경을 일절 건드리지 않습니다.
- **원클릭 자동 압축 및 셋업**: `node_modules`(약 190MB, 수만 개 파일)를 제외하고 압축하여 전송 용량을 **단 33MB**로 경량화합니다.

---

## 2. 프로젝트 압축 방법 (학교 → 집 / 집 → 학교)

### 📌 압축 시 절대 규칙: `node_modules` 제외!
> [!CAUTION]
> `node_modules` 폴더는 1만 개 이상의 자잘한 캐시 파일로 구성되어 있어, 함께 압축하면 압축/해제에 수 분 이상 걸리고 USB 복사 및 클라우드 전송 중 파일 손상 원인이 됩니다. 반드시 제외하고 압축해야 합니다.

### 방법 A: 원클릭 자동 압축 (강력 추천)
1. 프로젝트 폴더 루트에 있는 **`프로젝트_압축하기.bat`** 파일을 더블 클릭합니다.
2. 백그라운드에서 `node_modules`, `dist`, `Tools/qa_out`, 임시 `.zip` 등을 자동으로 안전하게 제외합니다.
3. 압축이 끝나면 상위 폴더(한 단계 위 폴더)에 다음과 같은 이름으로 압축 파일이 생성됩니다:
   - 파일명 예시: `ZeroWeb_Zakov_Workspace_20261110_1637.zip`
   - 파일 용량: **약 33 MB** (5초 내 생성 완료)
4. 생성된 `.zip` 파일을 **USB 메모리, Google Drive, 카카오톡 나에게 보내기, 메일** 등에 저장하여 이동합니다.

### 방법 B: 수동 압축 (반디집, 알집, 7-Zip, 윈도우 탐색기)
1. `ZeroWeb_Zakov` 폴더 안으로 들어갑니다.
2. **`node_modules` 폴더만 제외**하고 나머지 모든 파일과 폴더를 선택합니다.
3. 마우스 우클릭 → `압축(ZIP)`을 선택하여 압축합니다.

---

## 3. 새로운 PC(집/학교)에서 처음 압축 풀고 실행하기

새로운 PC에 도착한 후 아래 절차를 진행합니다.

### Step 1. 압축 해제
- 원하는 드라이브나 폴더에 압축을 풉니다.
- 💡 **권장 경로**: 경로명에 한글이나 특수문자가 없는 영문 경로(예: `C:\Projects\ZeroWeb_Zakov` 또는 `D:\ZeroWeb_Zakov`)를 사용하면 도구 호환성이 더욱 높아집니다.

### Step 2. 초기 셋업 실행 (최초 1회만)
- 폴더 루트의 **`처음설치_셋업.bat`** 파일을 더블 클릭합니다.
  - 내장된 `Tools/node` 런타임이 동작하여 프로젝트 필수 라이브러리를 자동으로 복구합니다 (`npm install`, 약 10~20초 소요).
  - 설치 후 TypeScript 컴파일(`verify_compile.ps1`)과 프로젝트 무결성(`check_integrity.ps1`)을 자동 검증하여 녹색 `INTEGRITY: PASS`를 출력합니다.
- 💡 *만약 `처음설치_셋업.bat`을 깜빡하고 바로 `게임실행.bat`을 눌렀더라도, 스크립트가 `node_modules` 누락을 자동 감지하여 스스로 패키지를 설치한 뒤 게임을 켜줍니다.*

### Step 3. 게임 플레이 및 브라우저 테스트
- **`게임실행.bat`** 더블 클릭!
  - 로컬 개발 서버가 백그라운드에서 구동되며 기본 웹 브라우저(Edge/Chrome)로 `http://localhost:5173/` 창이 자동으로 열립니다.

---

## 4. 구글 안티그래비티(Google Antigravity)에서 프로젝트 열고 AI와 협업하기

어떤 PC에서 안티그래비티를 켜더라도 아래 단계를 거치면 이전 작업의 문맥을 100% 온전하게 이어받아 페어 프로그래밍을 진행할 수 있습니다.

### Step 1. 안티그래비티에서 폴더 열기
1. **Google Antigravity IDE**를 실행합니다.
2. 메뉴에서 **`File` > `Open Folder...`** 를 클릭하고, 압축을 푼 `ZeroWeb_Zakov` 폴더를 선택합니다.

### Step 2. 안티그래비티 AI 에이전트에 첫 프롬프트 전송
안티그래비티 대화창을 열고 다음 텍스트를 그대로 복사하여 전송합니다:

```text
CodeFirst_Rule.txt와 LOG.md, zero_web_zakov.md를 먼저 확인하고, 지난 작업 내역을 파악한 뒤 준비되었다고 알려줘.
```

### Step 3. 안티그래비티가 자동으로 인지하는 규칙
- **4대 골든 룰**:
  - 코드-퍼스트(Code-First) & 제로 인스펙터 커플링 방어 코드
  - 단일 스크립트-단일 미러 동기화 (`Tools/sync_txt.ps1`로 1:1 `.cs/.ts = .txt` 동기화)
  - 단일 작업 순차 진행 (Sequential Execution)
  - 피드백 루프 검증 (`verify_compile.ps1` 0 Errors & `check_integrity.ps1` 통과)
- **완료 알람 연동**: 작업 완료 시 `Tools/beep.ps1`을 통한 사운드 비프음 알람
- **이력 보존**: `LOG.md`에 `YYYY-MM-DD HH:MM` 형식으로 진행 내역 자동 갱신

### Step 4. 유용한 안티그래비티 슬래시 커맨드 추천
- **`/plan`**: 새로운 대형 시스템(예: 신규 레이드 맵 추가, 퀘스트 시스템, 신규 무기군 확장 등)을 시작하기 전 단계별 세부 계획을 수립할 때 권장.
- **`/grill-me`**: 기획이나 밸런스 등 주요 설계 결정을 내리기 전 AI와 심층 인터뷰 질의응답을 진행할 때 권장.
- **`/goal`**: 야간이나 장시간 동안 AI가 여러 단계를 스스로 검증하며 완결짓도록 지시할 때 권장.
- **`/compact`**: 대화가 매우 길어졌을 때 문맥을 깔끔하게 요약하여 토큰을 절약할 때 권장.

---

## 5. 인게임 조작 및 테스트 가이드

- **접속 주소**: [http://localhost:5173/](http://localhost:5173/)
- **조작 키 안내**:
  - **이동**: `W`, `A`, `S`, `D` (화면 기준 8방향 직관적 이동)
  - **조준 및 사격**: 마우스 커서 추종 전술 조준선 + `마우스 좌클릭`
  - **무기 교체**: `1` (주무기), `2` (보조무기)
  - **재장전**: `R`
  - **회피 구르기**: `Space` (스태미나 20 소모)
  - **야간투시경(NVG)**: `N` (토글 온/오프)
  - **인벤토리 / 가방 열기**: `TAB` 또는 `I`
  - **상호작용 / 탈출**: `F` (루트 상자 파밍, 탈출 구역 활성화)
  - **벙커 메뉴 / 일시정지**: `ESC`
- **💰 개발자 무제한 루블 치트**:
  - 벙커 상단 바 루블 표기 바로 옆 **`[+1,000,000₽ 치트]`** 버튼 클릭 (1회당 100만 루블 즉시 지급, 횟수 무제한).
  - 다른 PC로 이동하여 브라우저 저장소가 비어있더라도 치트 버튼 클릭 한 번으로 수억 루블 즉시 복구 가능.

---

## 6. 작업 종료 및 반대쪽 PC로 복귀할 때의 체크리스트 (5분 루틴)

작업을 마치고 학교/집으로 가져갈 때는 항상 다음 루틴을 지킵니다:

1. **[필수] 컴파일 및 무결성 검증**:
   - 안티그래비티 터미널 또는 PowerShell에서 실행:
     ```powershell
     powershell -ExecutionPolicy Bypass -File Tools/verify_compile.ps1
     powershell -ExecutionPolicy Bypass -File Tools/sync_txt.ps1
     powershell -ExecutionPolicy Bypass -File Tools/check_integrity.ps1
     ```
   - 0 Errors 및 `INTEGRITY: PASS` 확인.
2. **[필수] LOG.md 업데이트 확인**:
   - 오늘 작업한 내용과 시간이 `LOG.md`에 최신으로 기록되었는지 확인.
3. **[필수] 원클릭 압축 실행**:
   - 루트의 **`프로젝트_압축하기.bat`** 더블 클릭!
   - 새로 생성된 `ZeroWeb_Zakov_Workspace_YYYYMMDD_HHmm.zip`을 USB/클라우드에 저장 후 이동.

---

## 7. 자주 묻는 질문 & 트러블슈팅 (FAQ)

### Q1. `Port 5173 is in use` 메시지가 나오며 다른 포트로 실행돼요.
- 이전에 실행했던 CMD 창(Vite 서버)이 백그라운드에 남아있을 때 발생합니다.
- 기존 CMD 창을 닫거나, 브라우저 주소창에 콘솔에 표시된 포트(예: `http://localhost:5174/`)로 접속하시면 정상 플레이 가능합니다.

### Q2. 학교 PC 보안 때문에 PowerShell 스크립트 실행이 차단돼요 (`ExecutionPolicy` 오류).
- 프로젝트 내의 모든 `.bat` 파일(`게임실행.bat`, `처음설치_셋업.bat`, `프로젝트_압축하기.bat`)은 윈도우 기본 보안 정책을 우회하는 `-ExecutionPolicy Bypass` 플래그를 기본 장착하고 있습니다.
- 따라서 배치 파일을 더블 클릭하여 실행하시면 학교 PC의 스크립트 차단 정책과 무관하게 100% 정상 작동합니다.

### Q3. 다른 PC로 옮기면 저장해둔 무기나 루블이 사라지나요?
- 인게임 프로필 데이터는 브라우저 내부 `localStorage`에 저장됩니다. PC를 변경하면 브라우저 저장소가 새로워지므로 초기 프로필로 시작됩니다.
- 그러나 상단 네비게이션의 **`[+1,000,000₽ 치트]`** 버튼을 누르면 언제든지 수천만 루블을 채우고 무기 상점과 바텐더에게 모든 총기와 모딩 파츠를 즉시 재구매할 수 있으므로 테스트에 전혀 지장이 없습니다.

---

## 8. Google Drive 백업 & 학교 PC GitHub Desktop 업로드 가이드 (v1.2.0 반영)

현재 작업 폴더(`ZeroWeb_Zakov`)는 휴대용 압축/이동용으로 구성되어 **로컬 `.git` 폴더가 포함되어 있지 않습니다.** 집 PC에서 Google Drive로 옮긴 뒤 학교 PC의 GitHub Desktop으로 기존 저장소(`StellaBlaster001/ZeroWeb_Zakov_Education`)에 올릴 때는 아래 순서를 따르면 커밋 이력 충돌이나 누락 없이 안전하게 업로드할 수 있습니다.

### 8-1. 집 PC → Google Drive 백업 순서
1. 루트의 **`프로젝트_압축하기.bat`** (`Tools/pack_project.ps1`)을 실행합니다.
   - `node_modules/`, `dist/`, `qa_out/`, `.git/`, `.vscode/`, `.gemini/`, `*.zip`은 자동으로 제외됩니다.
   - `Tools/node/`(휴대용 Node.js)와 `기말과제(인간 파일 보관용)/` 폴더, `docs/PATCH_NOTES_v1.2.0.md`, 새로 추출된 스프라이트(`public/sprites/mods_ingame_extracted/`, `public/sprites/mods_g11/` 등)는 압축 파일에 모두 포함됩니다.
2. 상위 폴더에 생성된 `ZeroWeb_Zakov_Workspace_YYYYMMDD_HHmm.zip` 파일을 Google Drive에 업로드합니다.
   - 필요 시 `기말과제(인간 파일 보관용)/` 폴더도 Google Drive에 함께 백업 보관하세요(`.gitignore`에 등록해 두었으므로 GitHub 푸시에서는 자동 제외됩니다).

### 8-2. 학교 PC → GitHub Desktop 안전한 업로드 절차
> **주의**: 압축을 푼 폴더를 GitHub Desktop에서 바로 `Create a new repository`로 올리면 기존 `ZeroWeb_Zakov_Education` 커밋 이력(`main`)과 연결되지 않아 푸시가 거절되거나 덮어쓰기 위험이 생깁니다. **반드시 기존 저장소의 `.git` 폴더를 유지한 채 파일만 교체하세요.**

1. 학교 PC의 **GitHub Desktop**에서 `StellaBlaster001/ZeroWeb_Zakov_Education` 저장소를 열거나(`Fetch origin` / `Pull origin`으로 `main` 최신화), 없다면 새로 **Clone**합니다.
2. Clone된 로컬 저장소 폴더에서 **`.git` 폴더만 남기고** 나머지 기존 파일/폴더를 모두 삭제합니다.
   - 이유: `v1.2.0` 작업 중 구형 `public/sprites/mods_ar15_game/` 폴더가 제거되고 `mods_ingame_extracted/`로 대체되었으므로, 기존 폴더를 한 번 비우고 덮어야 삭제 이력까지 정확히 반영됩니다.
3. Google Drive에서 내려받은 `ZeroWeb_Zakov_Workspace_*.zip`의 압축을 풀고, 안의 파일들을 Clone 폴더(2번 위치)로 복사합니다.
4. GitHub Desktop으로 돌아가 왼쪽 **Changes** 목록을 확인합니다.
   - ✅ 포함되어야 할 핵심 항목: `docs/PATCH_NOTES_v1.2.0.md`, `src/`, `public/sprites/mods_ingame_extracted/` (22장), `public/sprites/mods_g11/` (33장), `public/sprites/mods_overhaul/`, `Tools/`, `tests/`, `LOG.md`, `.gitignore` 등
   - ❌ 절대 올라가면 안 되는 항목: `node_modules/`, `Tools/node/`, `dist/`, `*.zip`, `기말과제(인간 파일 보관용)/` (`.gitignore`가 자동 차단하지만 올라가기 전 1회 육안 확인 권장)
5. 커밋 메시지 작성 후 **Commit to main** → **Push origin**을 클릭합니다.
   - 권장 커밋 메시지 예시: `v1.2.0: Workshop 4-mod integration, responsive UI, workbench alignment & patch notes`

### 8-3. 이번 업로드 관련 핵심 조언 · 피드백
1. **GitHub Actions 자동 배포(`deploy.yml`) 연동 유의**:
   - `main` 브랜치에 푸시하면 `.github/workflows/deploy.yml`이 자동으로 `npm ci` → `npm run typecheck` → `npm test` → `npm run build`를 수행한 뒤 GitHub Pages에 배포합니다.
   - 집 PC에서 3단 검증(`sync_txt.ps1`, `verify_compile.ps1`, `check_integrity.ps1`)을 모두 통과한 상태 그대로 복사해야 CI 빌드가 한 번에 통과합니다.
2. **`.github/workflows/deploy.yml` vs `vite.config.ts`**:
   - 현재 `vite.config.ts`에 `base: './'`가 설정되어 있어 GitHub Pages 하위 경로에서도 정적 에셋 경로가 호환됩니다.
   - 참고: `package-lock.json`이 최신 의존성과 일치하므로 학교 PC에서 굳이 `npm install`로 `package-lock.json`을 다시 덮어쓰지 않는 편이 CI(`npm ci`) 안정성에 좋습니다.
3. **Steam 경로 의존 스크립트 주의**:
   - `Tools/sync_workshop_mods.mjs`와 `Tools/extract_portofolio_sprites.ps1`은 집 PC의 Steam 창작마당/스크린샷 경로(`C:\Program Files (x86)\Steam\...`)를 참조합니다.
   - 이미 추출된 JSON(`src/Data/generated/`)과 PNG(`public/sprites/`)가 함께 커밋되므로 **GitHub Actions(Linux) 및 학교 PC 실행에는 Steam 설치가 전혀 필요하지 않습니다.**
4. **다음 작업(총기 1정씩 인게임 스크린샷 대조) 권장 팁**:
   - 앞으로 총기 1정씩 모딩 보정을 진행할 때는 **작업 전/후 커밋 단위도 총기 1정 단위로 작게 쪼개어** GitHub Desktop에 기록해 두면, 문제가 생겼을 때 특정 총기 수정만 되돌리기 훨씬 수월합니다.

