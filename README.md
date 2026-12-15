# ZERO WEB : ZAKOV — WebGL 2.0 Extraction Shooter & 11-Slot Weapon Modding Workbench

> **교육용 기말고사 과제 프로젝트 (PLM · Product Lifecycle Management 실증)**  
> Steam 발매작 *ZERO Sievert*에서 영감을 받아, **Vite + React 19 + TypeScript + Three.js (WebGL 2.0) + Zustand**로 구축하고 **GitHub Pages에서 영구 무료 구동**되도록 설계한 웹 기반 탑다운 포스트아포칼립스 익스트랙션 슈터 및 11슬롯 커스텀 총기 모딩 워크벤치입니다.  
> *(비상업적 교육·연구 및 AI 협업 한계/수정 능력 검증 목적)*

---

## ✨ 핵심 구현 기능 (`v1.2.0`)

1. **무기고 · 워크벤치 11슬롯 드래그 & 드롭 커스텀 모딩 (`src/CoreEngine/WorkbenchEngine.ts`, `ArmoryWorkbench.tsx`)**
   - 원작 11개 슬롯 완전 구현: `STOCK`, `GRIP`, `BARREL`, `HANDGUARD`, `MAGAZINE`, `MUZZLE`, `SCOPE`, `ATTACHMENT 1~4`
   - **총 68종 무기 (`aa12` ~ `vintar_bc` + `HK_G11` 2종) · 265종 파츠** 및 **Steam 창작마당 화이트리스트 4종 통합** (`Weapon Sprite Overhaul`, `Realistic ROF`, `VSS Rebalance`, `HK G11 K2`)
   - **Hi-Res 2-Pass 모듈러 조립 & 실측 스프라이트**: 오버홀 132종(`public/sprites/overhaul/`), G11 33장(`public/sprites/mods_g11/`), 인게임 실측 추출 22종(`public/sprites/mods_ingame_extracted/`) 및 레일 `flipY` 미러링 적용
   - **동적 핸드가드 레일 개방 & 분해/조립 순서 잠금 (`🔒`)**: 레일 핸드가드 장착 시 `ATTACHMENT 1~4` 자동 활성화, `ATTACHMENT 1~4 → HANDGUARD → BARREL` 순서 강제
   - **고증 호환성 & 원작 스탯 공식**: 전방 손잡이(`foregrip`) `ATTACHMENT 1` 전용 제약, 권총 배율 광학 스코프 차단, 동구권/서구권 스코프 분리, 10칸 세그먼트 실시간 스탯 바(`DAMAGE / ACCURACY / RECOIL / ERGONOMICS / MAGAZINE`)
2. **2.5D 아이소메트릭 WebGL 레이드 · PC/모바일 반응형 UI (`WorldRenderer25D.tsx`, `BunkerAndUI.tsx`, `ViewportAdapter.ts`)**
   - Three.js 셀 셰이딩 3D 지형 + 2D 빌보드 스프라이트, 원뿔형 시야각(FoV) 및 전장 안개(Fog of War)
   - 모바일 세로(`390×844`)·PC(`1440×900`)·QHD(`2560×1440`) 적응형 뷰포트 어댑터 및 터치 원탭 모딩 지원
   - 5개 절차적 맵(숲·임시캠프·산업지대·쇼핑몰·자코프), 5대 팩션 평판, 벙커 모듈, Web Audio 3D 절차적 사운드
3. **46+1종 원본 게임 데이터 + 창작마당 오버레이 자동 컴파일 파이프라인 (`Tools/compile_gamedata.mjs`, `Tools/sync_workshop_mods.mjs`)**
   - GameMaker 비표준 JSON 15종(후행 쉼표 116건·주석 43건) 상태머신 무손실 정규화 → 1,662개 엔트리 타입 안전 번들 생성

---

## 🔄 문서 · 패치 노트 · PLM 공식 산출물 (`docs/`)

- **프로젝트 포트폴리오**: [docs/PORTFOLIO_ZERO_WEB_ZAKOV.md](docs/PORTFOLIO_ZERO_WEB_ZAKOV.md)
- **v1.2.0 패치 노트**: [docs/PATCH_NOTES_v1.2.0.md](docs/PATCH_NOTES_v1.2.0.md)

본 프로젝트는 기획부터 배포까지 전 수명주기를 추적 가능한 PLM 체계로 관리했습니다:

| 단계 | 문서 | 핵심 내용 |
| :---: | :--- | :--- |
| **01** | [docs/PLM/01_PRD_Requirements.md](docs/PLM/01_PRD_Requirements.md) | 요구사항 기준선 (`REQ-001` ~ `REQ-014`) |
| **02** | [docs/PLM/02_Architecture_BOM.md](docs/PLM/02_Architecture_BOM.md) | 단방향 계층 아키텍처 & 코드/에셋/데이터 BOM(자재명세서) |
| **03** | [docs/PLM/03_Release_Roadmap.md](docs/PLM/03_Release_Roadmap.md) | 버전 베이스라인 로드맵 (`v0.1.0` → `v1.0.0`) & 게이트 기준 |
| **04** | [docs/PLM/04_ECR_ECO_AI_Log.md](docs/PLM/04_ECR_ECO_AI_Log.md) | **ECR/ECO/NCR 변경관리 & AI 한계·수정 실증 기록 (`ECO-001~003`, `NCR-001~006`)** *(v1.1~v1.2 이력은 `LOG.md` · `PATCH_NOTES_v1.2.0.md` 참조)* |
| **05** | [docs/PLM/05_Verification_QA_Matrix.md](docs/PLM/05_Verification_QA_Matrix.md) | 요구사항↔테스트 추적 매트릭스 (`TC-001` ~ `TC-008`, v1.0.0 기준 · v1.2.0 현재 Vitest 33/33 PASS) |
| **06** | [docs/PLM/06_GitHub_Pages_Deploy_Guide.md](docs/PLM/06_GitHub_Pages_Deploy_Guide.md) | GitHub Actions 자동 배포 & 영구 호스팅 운영 가이드 |

- **작업자·AI 협업 규범**: [Readme_Worker.md](Readme_Worker.md) · **실시간 작업 일지**: [LOG.md](LOG.md)
- **스프라이트 1:1 검수 시트**: 배포 URL 뒤에 `/sprite_audit.html` 접속

---

## 🚀 로컬 실행 및 GitHub Pages 배포

### 로컬 실행 (Windows)
- `게임실행.bat` 더블 클릭 (자동으로 개발 서버 기동 후 브라우저 열림)
- 또는 터미널에서:
  ```bash
  npm install
  npm run dev
  ```

### 검증 명령어
```bash
npm run typecheck   # TypeScript 0 Errors
npm test            # Vitest 33/33 unit tests (5 suites)
npm run build       # dist/ 정적 프로덕션 번들 생성
```

### GitHub Pages 영구 배포
- `main` 브랜치에 push 하면 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)가 자동으로 **타입검사 → 단위테스트 → 프로덕션 빌드 → GitHub Pages 배포**를 수행합니다.
- 상세 절차는 [docs/PLM/06_GitHub_Pages_Deploy_Guide.md](docs/PLM/06_GitHub_Pages_Deploy_Guide.md)를 참고하세요.

---

## ⚖️ 저작권 고지 및 출처 안내 (Copyright, Attribution & Takedown Notice)

- **비상업적 교육·연구 목적 (Non-Commercial Educational Use Only)**  
  본 프로젝트(`ZeroWeb_Zakov_Education`)는 대학교 기말고사 과제(PLM 방법론 실증 및 AI 협업 한계·수정 능력 검증)를 위해 제작된 **비영리·비상업적 교육용 팬/모작 프로젝트**입니다. 본 저장소 및 배포 페이지에는 어떠한 수익화·광고·후원·유료 배포 기능도 포함되어 있지 않습니다.
- **원작 게임 및 에셋 권리 (Original Game)**  
  본 프로젝트에 사용된 원본 게임 구조, 데이터(`ZeroWeb Data/`) 및 일부 2D 스프라이트 리소스의 모든 저작권과 상표권은 원작 게임 ***ZERO Sievert*** 의 개발사 및 권리자(**CABO Studio / Modern Wolf**)에게 있습니다.
- **Steam 창작마당 모드 출처 (Steam Workshop Mods Attribution)**  
  본 프로젝트의 모딩 데이터 및 일부 스프라이트는 아래 Steam 창작마당 공개 모드를 비상업적 연구·구현 검증 목적으로 참조·통합했으며, 각 에셋과 아이디어의 원저작권은 해당 모드 제작자분들께 있습니다:
  - `3498157079` — *Weapon Sprite Overhaul* ([Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3498157079))
  - `3586179887` — *Realistic Weapon Rate of Fire* ([Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3586179887))
  - `3787997812` — *VSS Vintorez Rebalance* ([Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3787997812))
  - `3771153058` — *HK G11 K2 Modular Rifle* ([Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3771153058))
- **권리자 삭제/비공개 요청 안내 (Takedown Request)**  
  원저작권자 또는 창작마당 모드 제작자분께서 본 저장소 내 특정 에셋이나 프로젝트의 공개를 원하지 않으실 경우, [GitHub Issues](https://github.com/StellaBlaster001/ZeroWeb_Zakov_Education/issues)를 통해 알려주시면 확인 즉시 해당 에셋을 제거하거나 저장소를 비공개(`Private`)로 전환하겠습니다.  
  *If you are a rights holder or mod author and wish for any content or this repository to be removed or made private, please open an issue on [GitHub Issues](https://github.com/StellaBlaster001/ZeroWeb_Zakov_Education/issues) and it will be taken down promptly.*
