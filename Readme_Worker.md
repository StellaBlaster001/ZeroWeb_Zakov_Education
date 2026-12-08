# 🛠️ ZERO WEB : ZAKOV — Worker & AI Agent Integration Manual (PLM Edition)

**문서 식별자**: `Readme_Worker.md`  
**프로젝트명**: ZERO WEB : ZAKOV (WebGL 2.0 Top-Down Post-Apocalyptic Extraction Shooter)  
**대상 파이프라인**: Vite 6 / React 19 / TypeScript 5.7 / Three.js (WebGL 2.0) / Zustand / Tailwind CSS 4 / Vitest  
**배포 목표**: GitHub Pages 영구 정적 호스팅 (무설치 브라우저 구동)  
**관리 방법론**: **PLM (Product Lifecycle Management)** — 기획·BOM·구현·변경관리(ECR/ECO/NCR)·검증·배포 전 주기 추적  
**최종 갱신일**: 2026-12-08 (Unity 전용 항목 분리 보류 및 ZERO WEB : ZAKOV + PLM 순도 정제 완료)

> 📦 기존 Unity 6 / HDRP / C# (`GD_CodeFirstMD`) 전용 프롬프트 및 규칙은 `_Archive_Hold/Readme_Worker_Unity_Archive.md`에 보류 보관되어 있습니다.

---

## 1. 📌 문서 개요 및 작업자 7대 골든 룰 (Golden Rules)

본 문서는 **ZERO WEB : ZAKOV** 프로젝트에 참여하는 인간 디렉터(성준)와 AI 에이전트(Antigravity)가 일관된 규칙으로 소통하고, **PLM 방식**으로 제품을 설계·구현·검증·배포하며, **"AI로 어디까지 구현되고 어디서 막혔을 때 어떻게 수정할 수 있는지"**를 투명하게 기록·실험하기 위한 **작업자 전용 실무 가이드라인**입니다.

### 🌟 작업자 7대 골든 룰 (WebGL + PLM 적용)

1. **코드-퍼스트 (Code-First) & 방어적 자가 치유 (Zero Missing Asset Crash)**:
   - 외부 서버나 미등록 에셋 의존으로 인한 런타임 크래시를 원천 차단합니다.
   - 모든 상태 저장소(`GameStore.ts`)와 렌더러/오디오/에셋 로더는 브라우저/Node 테스트 환경 차이를 스스로 방어(`typeof window !== 'undefined'`, 기본값 폴백, 손상 세이브 자동 복구)하는 방어 코드를 필수 탑재합니다.
2. **단일 스크립트-단일 미러 동기화 (`1 .ts/.tsx = 1 .txt`)**:
   - `src/CoreEngine/` 내의 모든 `.ts`/`.tsx` 파일(현재 11종)은 동일한 이름의 `.txt` 파일을 1:1로 가집니다.
   - 코어 스크립트를 수정하면 즉시 `Tools/sync_txt.ps1`을 실행하여 `.txt` 미러를 100% 바이트 단위로 동기화합니다.
3. **단일 작업 순차 진행 (Sequential Execution)**:
   - 여러 이슈나 마일스톤을 한꺼번에 병렬로 뒤섞어 작업하지 않습니다.
   - 한 번에 하나의 단계(Step / ECO)를 구현 → 검증 → 기록 완료한 뒤 다음 단계로 넘어갑니다.
4. **피드백 루프 검증 (Feedback Loop Gate)**:
   - 모든 코드 변경 후 반드시 3단 검증 게이트를 통과해야 완료로 인정합니다:
     1. `Tools/verify_compile.ps1` (`tsc --noEmit` + `vite build` **0 Errors**)
     2. `Tools/sync_txt.ps1` (1:1 `.txt` 미러 동기화)
     3. `Tools/check_integrity.ps1` (필수 파일 매니페스트 + 미러 해시 + Vitest 유닛 테스트 PASS)
   - UI/렌더링/게임플레이 변경 시 실제 브라우저 구동 및 콘솔 에러 0건 확인까지 완료합니다.
5. **최소 모듈 확장 철칙 (기존 코드 무삭제 확장)**:
   - 기존에 정상 작동하는 프로토타입 동작(기본 폴백 스프라이트, 기존 테스트 케이스, 기존 아이템 ID 호환성 등)을 함부로 삭제하거나 퇴화시키지 않습니다.
   - 불필요하게 새 파일을 난립시키지 않고, 기존 모듈(`src/CoreEngine/*`, `src/Data/*`, `src/ExportReady/*`)을 최소한으로 깔끔하게 확장합니다.
6. **철칙 순도 유지 & 의존성 계층 무결성**:
   - **문서 역할 분리**: 행동 철칙(`Readme_Worker.md`), 기본 기획서(`zero_web_zakov.md`), PLM 관리 문서(`docs/PLM/*`), 실시간 작업 일지(`LOG.md`)를 섞지 않고 분리 유지합니다.
   - **단방향 의존성 계층 엄수** (순환 참조 금지):
     `Types.ts` → `Rng.ts` / `src/Data/*` → `CollisionWorld` / `BallisticsEngine` / `FoVSystem` / `AudioEngine` / `MapGenerator` / `AIController` → `GameStore.ts` → `WorldRenderer25D.tsx` / `BunkerAndUI.tsx` → `App.tsx`
7. **튜닝 파라미터 중앙화 & 토큰 절약 원칙**:
   - 이동속도, 반동, 데미지 배율, 시야각(FoV), 적 감지 반경, 스폰 수량, 탈출 타이머, 카메라 줌 등 밸런싱 수치는 코드 내부 매직 넘버로 숨기지 않습니다.
   - 모듈 상단 `export const TUNING = { ... } as const;` (또는 전용 튜닝 설정)으로 구획화하고, **수치를 올리거나 내릴 때 게임 내 어떤 동작이 변하는지** 한글 주석과 검증된 기본값을 함께 명시해 인간 개발자가 AI 토큰을 쓰지 않고도 직접 수정·실험할 수 있게 합니다.

---

## 2. 🤝 Antigravity 협업 & 소통 프로토콜 (4대 운영 원칙)

### 1) 사전 기획 및 승인제 (**Wait for `"go"`**)
- 사용자가 새로운 요구사항이나 프롬프트를 입력하면 바로 코드를 수정하거나 실행하지 않습니다.
- 먼저 현재 프로젝트와 데이터를 분석하고, 구체적인 구현 계획(변경 대상 파일, 단계별 로드맵, 트레이드오프/선택지)을 제안합니다.
- 사용자가 검토 후 **`"go"`**라고 명시적인 승인 신호를 보낼 때 구현 작업을 시작합니다. *(단, 단순 문서 정리·분석 요청 등 사용자가 즉시 실행을 명시한 경우는 해당 범위만 수행)*

### 2) 자율 완결형 실행 및 피드백 루프 검증 (Autonomous Feedback Loop)
- 사용자가 `"go"`를 승인하면, 중간에 불필요하게 멈추거나 되묻지 않고 합의된 단계를 끝까지 완성합니다.
- 코드 수정 직후 TypeScript 타입 정합성, 중괄호/임포트 오류, 순환 참조, 브라우저 런타임 에러를 스스로 검증하고 **3단 검증 게이트(`verify_compile` → `sync_txt` → `check_integrity`)** 통과를 확인한 뒤 종료합니다.

### 3) 작업 완료 시 오디오 알람 송출 (Completion Alarm)
- 구현 및 검증이 모두 완료되면 사용자가 즉시 인지할 수 있도록 완료 알람을 울립니다.
- 실행 명령: `powershell -ExecutionPolicy Bypass -File Tools/beep.ps1`

### 4) 실시간 로그 누적 & 회차 기반 연속성 관리 (`LOG.md`)
- 매 작업 완료 시 `LOG.md` 하단에 타임스탬프(`YYYY-MM-DD HH:MM`)와 단계/회차 번호(`Step N` / `[Log #N]`)를 누적 기록합니다.
- 채팅 세션이 바뀌거나 학교 ↔ 집 PC를 이동해도 *"Readme_Worker.md와 LOG.md 최신 기록 읽고 이어서 진행하자"* 한 마디로 복구될 수 있도록 반드시 아래 두 항목을 명시합니다:
  - **한 일 (Completed)**: 변경 파일, 기술적 원인 분석 및 검증 결과
  - **남은 일 (Next Steps & Todo)**: 다음 마일스톤 및 미해결 과제

---

## 3. 🔄 PLM (Product Lifecycle Management) 6단계 관리 체계

본 프로젝트는 단순 코딩 과제가 아니라 **제품 수명주기 관리(PLM)** 방식과 **AI 협업 한계/수정 능력 검증(교육·기말고사 평가)**을 동시에 달성하기 위해 `docs/PLM/` 폴더 아래 6단계 산출물을 관리합니다.

```mermaid
flowchart LR
    P1["1. Concept & PRD<br/>(요구사항 기준선)"] --> P2["2. Design & BOM<br/>(설계·데이터/에셋 BOM)"]
    P2 --> P3["3. Baseline & Build<br/>(버전별 순차 구현)"]
    P3 --> P4["4. Change Mgmt<br/>(ECR/ECO/NCR · AI 한계 로그)"]
    P4 --> P5["5. V&V / QA<br/>(컴파일·유닛·브라우저 검증)"]
    P5 --> P6["6. Release & Ops<br/>(GitHub Pages 영구 배포)"]
    P6 -.->|"피드백 / 개선 요청"| P4
```

| PLM 단계 | 관리 파일 (`docs/PLM/`) | 핵심 관리 내용 |
| :--- | :--- | :--- |
| **1. Concept & PRD** | `01_PRD_Requirements.md` | 요구사항 ID(`REQ-001`~) 정의 및 [zero_web_zakov.md](file:///c:/202136009HSJ/ZeroWeb_Zakov_Workspace/zero_web_zakov.md) 기준선 고정 |
| **2. Design & BOM** | `02_Architecture_BOM.md` | 시스템 아키텍처, 소스·에셋·데이터 **BOM(자재명세서)**, `ZeroWeb Data` 46종 스키마 매핑표 |
| **3. Baseline & Build** | `03_Release_Roadmap.md` | 버전 베이스라인 관리 (`v0.1` 기존 프로토타입 → `v0.2` 실데이터 연동 → `v0.3` 비주얼 고도화 → `v1.0` GitHub Pages 릴리즈) |
| **4. Change Mgmt (핵심)** | `04_ECR_ECO_AI_Log.md` | **ECR(변경요청) / ECO(설계변경지시) / NCR(부적합·막힘 보고서)** — *AI 자동 구현 성공 범위 vs 막힌 지점 vs 수동/협업 수정 내역*을 객관적 증적으로 기록 |
| **5. V&V / QA** | `05_Verification_QA_Matrix.md` | 요구사항별 테스트 매트릭스, 컴파일/무결성/Vitest/브라우저 E2E 통과 증적 |
| **6. Release & Ops** | `06_GitHub_Pages_Deploy_Guide.md` | GitHub Actions(`.github/workflows/deploy.yml`) 자동 배포 파이프라인 및 영구 구동 운영 매뉴얼 |

### 📋 AI 협업 실험(NCR / ECO) 필수 기록 항목
작업 중 AI가 막히거나 오류를 낸 지점, 또는 인간 디렉터가 개입해 방향을 수정한 지점은 반드시 `04_ECR_ECO_AI_Log.md`에 아래 형식으로 기록합니다:
- **ID**: `NCR-001` / `ECO-001`
- **발생 단계 & 증상**: 무엇을 시도했고 어디서 막혔는가? (예: `ZeroWeb Data` GameMaker JSON 후행 쉼표 파싱 실패, JPG 그리드 스크린샷 처리 한계 등)
- **원인 분석**: AI 한계 / 데이터 포맷 불일치 / 환경 제약 중 무엇인가?
- **해결 조치 & 검증**: 어떻게 수정했고 어떤 테스트로 통과 확인했는가?

---

## 4. 📂 프로젝트 디렉토리 및 주요 문서 명세

- **현재 워크스페이스 루트**: `c:\202136009HSJ\ZeroWeb_Zakov_Workspace\`
- **멀티 PC 호환**: 포터블 Node(`Tools/node/`) 내장으로 학교/집 어떤 Windows PC에서도 `처음설치_셋업.bat` 실행만으로 동일 환경 복구 가능 ([MULTI_PC_WORK_GUIDE.md](file:///c:/202136009HSJ/ZeroWeb_Zakov_Workspace/MULTI_PC_WORK_GUIDE.md) 참조).

| 경로 | 역할 | 비고 |
| :--- | :--- | :--- |
| `Readme_Worker.md` | 작업자·AI 협업 철칙 & PLM 운영 매뉴얼 (본 문서) | 철칙 순도 유지 |
| `zero_web_zakov.md` | 기본 게임 기획서(GDD) — 세계관, 2.5D 비주얼, 팩션·맵·전투 명세 | 요구사항 원본 |
| `LOG.md` | 실시간 진행 일지 (Step/회차별 완료 내역 및 잔여 과제) | 매 작업 후 Append |
| `docs/PLM/` | PLM 6단계 공식 산출물 (PRD, BOM, Roadmap, ECR/ECO/NCR, QA, Deploy) | 기말고사 핵심 산출물 |
| `ZeroWeb Data/` | 인게임 원본 데이터 JSON 46종 + `DEBUG [F1]` 아이템 스크린샷 8장 | 원본 읽기 전용 보존 |
| `src/CoreEngine/` | 핵심 게임 엔진 11종 (`.ts`/`.tsx`) + 1:1 `.txt` 미러 | `sync_txt.ps1` 대상 |
| `src/Data/` | SOAP 스타일 정적 데이터 카탈로그 (`items.ts`, `factions.ts`, `maps.ts`, 컴파일 데이터) | 순수 데이터 계층 |
| `src/ExportReady/` | 교체형 비주얼 에셋(`Materials`, `Prefabs`, `Sprites`, `Shaders`, `manifest`) | 비주얼 교체 모듈 |
| `tests/core.test.ts` | Vitest 기반 핵심 로직/데이터 단위 테스트 | 무결성 게이트 연동 |
| `Tools/` | 자동화 검증·동기화·압축·알람 스크립트 및 포터블 Node | PowerShell Bypass 실행 |
| `CodeFirst_Rule.txt` | 초기 호환 규칙 파일 (`integrity_manifest.txt` 등록 항목) | 삭제 금지 보존 |
| `_Archive_Hold/` | Unity 6(`GD_CodeFirstMD`) 보류 아카이브 보관 폴더 | 참조용 격리 |

---

## 5. 🧩 `src/CoreEngine/` 11종 모듈 가이드라인

모든 코어 모듈은 단방향 의존성 계층을 유지하며, 수정 시 반드시 대응하는 `.txt` 미러를 동기화합니다.

| 계층 | 모듈 (`src/CoreEngine/`) | 핵심 역할 | 작업자 방어 지침 |
| :---: | :--- | :--- | :--- |
| L0 | `Types.ts` | 전역 타입 계약(SOAP 인터페이스: 무기, 탄약, 파츠, 팩션, 맵, 상태) | 순수 타입만 정의. 런타임 모듈 import 절대 금지 |
| L1 | `Rng.ts` | 시드 기반 결정론적 난수 생성기 및 수학 유틸 | `Math.random()` 대신 절차적 맵/루팅에 일관 사용 |
| L2 | `CollisionWorld.ts` | XZ 평면 경량 AABB/Circle 공간 해시 충돌 및 탄환/시선 레이캐스트 | 이동·탄도·FoV가 공유하므로 좌표계(`XZ`) 일관성 엄수 |
| L2 | `BallisticsEngine.ts` | 총기+파츠 합산 스탯, 탄종별 장갑 등급(1~6) 관통, 출혈·도탄 계산 | 순수 함수 유지(Vitest 단위 테스트 직접 검증 대상) |
| L2 | `FoVSystem.ts` | 360° 근접 감지 + 마우스 원뿔형 시야각 + 장애물 그림자 전장 안개 | 매 프레임 할당(GC) 최소화, Canvas 텍스처 재사용 |
| L2 | `AudioEngine.ts` | Web Audio API 기반 3D 공간 절차적 사운드(총성, 발소리, 가이거 등) | 외부 오디오 파일 없이 동작. 사용자 첫 클릭 시 `AudioContext.resume()` 방어 |
| L3 | `MapGenerator.ts` | 5개 지역(숲·임시캠프·산업·쇼핑몰·자코프) POI + 외곽 절차적 맵 생성 | 고정 랜드마크 + 충돌체 + 탈출 지점 정합성 유지 |
| L3 | `AIController.ts` | 인간 팩션/보스/돌연변이 AI, 시야·소음 감지, 팩션 간 상호 교전 | 팩션 적대 테이블 대칭성 및 보스 패턴 유지 |
| L4 | `GameStore.ts` | Zustand 전역 상태(인벤토리 그리드, 장착, 평판, 벙커, 5대 생존 지표, 세이브) | `loadSavedProfile()`의 Node/SSR 환경 방어 코드 절대 훼손 금지 |
| L5 | `WorldRenderer25D.tsx` | Three.js 2.5D 아이소메트릭 렌더러, 화면 기준 8방향 WASD, 조준 패닝, 크로스헤어 | 언마운트 시 Three.js 지오메트리/머티리얼/렌더러 `dispose()` 필수 |
| L5 | `BunkerAndUI.tsx` | 벙커 허브, 그리드 인벤토리, 총기 모딩 모달, 상인, 저널(`J`), 레이드 출격 UI | 게임 루프 상태 변경은 `GameStore` 액션 경유(직접 상태 변이 금지) |

---

## 6. 🚀 실행 워크플로우 & `/Tools/` 검증 파이프라인

```mermaid
flowchart TD
    A[요청 분석 & PLM 영향도 평가] --> B[구현 계획 제안 및 'go' 승인 대기]
    B --> C[단일 Step/ECO 순차 구현]
    C --> D[Tools/sync_txt.ps1 — CoreEngine 1:1 .txt 동기화]
    D --> E[Tools/verify_compile.ps1 — tsc + vite build 0 Errors]
    E --> F[Tools/check_integrity.ps1 — 매니페스트·해시·Vitest PASS]
    F --> G[브라우저 실구동 QA — 콘솔 에러 0건 확인]
    G --> H[LOG.md + docs/PLM/04_ECR_ECO_AI_Log.md 기록]
    H --> I[Tools/beep.ps1 — 작업 완료 알람 송출]
```

### 전용 자동화 도구 (`/Tools/`)
모든 스크립트는 PowerShell 실행 정책 호환을 위해 `powershell -ExecutionPolicy Bypass -File Tools/<script>.ps1`로 실행합니다.
1. **`Tools/env.ps1`**: 포터블 Node(`Tools/node`) PATH 자동 주입.
2. **`Tools/verify_compile.ps1`**: TypeScript 타입 검사(`tsc --noEmit`) + 프로덕션 번들(`vite build`) **0 Errors** 게이트.
3. **`Tools/sync_txt.ps1`**: `src/CoreEngine/*.ts(x)` → `*.txt` 1:1 바이트 동일 동기화.
4. **`Tools/check_integrity.ps1`**: `Tools/integrity_manifest.txt` 필수 경로 검사 + 미러 해시 일치 + `ExportReady/manifest.ts` 확인 + `vitest run --silent` 통과 검증.
5. **`Tools/beep.ps1`**: 작업 완료 오디오 알람.
6. **`Tools/pack_project.ps1`**: `node_modules`/`dist` 제외 경량 멀티 PC 이관용 `.zip` 생성.

---

## 7. 🛡️ WebGL & GitHub Pages 핵심 방어 수칙

1. **GitHub Pages 상대 경로 엄수**:
   - `vite.config.ts`의 `base: './'` 설정을 유지하며, 정적 에셋 참조 시 루트 절대경로(`/assets/...`) 대신 상대경로 또는 `import.meta.env.BASE_URL`을 사용해 `https://<user>.github.io/<repo>/` 서브경로 404를 방지합니다.
2. **`ZeroWeb Data` 비표준 JSON 방어**:
   - 원작 GameMaker JSON 파일에는 후행 쉼표(trailing comma) 등이 존재하므로 런타임에 생 JSON을 직접 `JSON.parse()`하지 않고, 빌드 타임 데이터 컴파일러(`Tools/compile_gamedata.mjs`)로 정규화·타입 검증된 산출물만 번들링합니다.
3. **Node/Vitest 환경 브라우저 API 방어**:
   - `localStorage`, `window`, `document`, `AudioContext` 접근 시 반드시 환경 가드를 두어 `vitest` (Node 환경)에서 stderr 에러가 발생하지 않도록 유지합니다.
4. **WebGL 메모리 누수 및 성능 방어**:
   - 벙커 ↔ 레이드 전환 시 `WorldRenderer25D.tsx` cleanup에서 `WebGLRenderer`, 텍스처, 지오메트리, 이벤트 리스너를 정확히 해제합니다.
5. **교육용 공개 배포(GitHub Pages) 저작권 수칙**:
   - 공개 웹 호스팅 시 원작 상용 게임의 저작물(이미지/사운드 등) 무단 재배포를 피하고, 비주얼은 `src/ExportReady/` 자체 생성 스프라이트·셰이더를 우선 사용하며 교육·비상업적 학습 프로젝트임을 명시합니다.

---

## 8. 🎛️ 튜닝 파라미터 표준 작성 가이드 (토큰 절약 원칙)

밸런싱 수치 수정 시 AI 토큰을 낭비하지 않도록, 튜닝 대상 수치는 각 모듈 상단에 아래와 같은 표준 블록으로 정리합니다.

```ts
// === Tuning Parameters (인간 개발자 직접 조절 영역) ===
export const COMBAT_TUNING = {
  /** 정밀 조준(ADS) 시 카메라 패닝 배율. 올리면 시야가 더 멀리 밀림 (기본: 1.0, 권장: 0.5~1.8) */
  adsCameraPanScale: 1.0,
  /** 질주(Sprint) 시 발소리 감지 반경(m). 올리면 적이 더 멀리서 반응 (기본: 18) */
  sprintNoiseRadius: 18,
  /** 출혈 초당 HP 감소량. 올리면 지혈 긴박감 증가 (기본: 1.8) */
  bleedDamagePerSec: 1.8,
} as const;
```

---
**문서 끝 — 본 `Readme_Worker.md`를 최우선 작업 규범으로 삼아 PLM 전 주기에 걸쳐 견고한 `ZERO WEB : ZAKOV`를 구축합니다.**
