# 02. System Architecture & BOM (Bill of Materials — 자재명세서)

| 항목 | 내용 |
| :--- | :--- |
| **문서 ID** | `PLM-02-BOM` |
| **버전 / 상태** | `v0.1.0` (Baseline) |
| **최종 갱신일** | 2026-12-08 |

---

## 1. 시스템 아키텍처 및 단방향 의존성 계층

```mermaid
flowchart TD
    UI["L5 Presentation & WebGL<br/>App.tsx · WorldRenderer25D.tsx · BunkerAndUI.tsx"]
    STORE["L4 State Store (Zustand + Defensive Recovery)<br/>GameStore.ts"]
    SIM["L3 World & Agents<br/>MapGenerator.ts · AIController.ts"]
    ENGINE["L2 Core Engines<br/>CollisionWorld.ts · BallisticsEngine.ts · FoVSystem.ts · AudioEngine.ts"]
    ASSETS["ExportReady Assets<br/>Prefabs.ts · Materials.ts · Sprites.ts · Shaders.ts"]
    DATA["L1 Pure Data & Utilities<br/>Rng.ts · src/Data/{items,factions,maps}.ts · generated/* (v0.2)"]
    TYPES["L0 Contracts<br/>Types.ts"]

    UI --> STORE
    UI --> SIM
    UI --> ENGINE
    UI --> ASSETS
    STORE --> DATA
    STORE --> ENGINE
    SIM --> ENGINE
    SIM --> DATA
    SIM --> ASSETS
    ENGINE --> DATA
    DATA --> TYPES
    ENGINE --> TYPES
    STORE --> TYPES
```

---

## 2. Software BOM (소프트웨어 구성품 자재명세서)

### 2.1 CoreEngine 모듈 BOM (`src/CoreEngine/` — 11종, 1:1 `.txt` 미러 연동)

| BOM ID | 파일명 | 계층 | 역할 | 비고 |
| :--- | :--- | :---: | :--- | :--- |
| `CE-01` | `Types.ts` | L0 | 전역 SOAP 데이터 계약 인터페이스 | 순수 타입 |
| `CE-02` | `Rng.ts` | L1 | 시드 기반 결정론적 난수/수학 유틸 | 절차적 생성 기반 |
| `CE-03` | `CollisionWorld.ts` | L2 | XZ 평면 공간 해시 충돌 및 레이캐스트 | 물리/탄도/FoV 공용 |
| `CE-04` | `BallisticsEngine.ts` | L2 | 총기 모딩 합산, 방어구 관통(1~6등급), 출혈 | Vitest 검증 대상 |
| `CE-05` | `FoVSystem.ts` | L2 | 360° 근접 + 원뿔 시야 + 그림자 전장 안개 | 동적 캔버스 텍스처 |
| `CE-06` | `AudioEngine.ts` | L2 | Web Audio API 3D 공간 절차적 사운드 | 외부 파일 불필요 |
| `CE-07` | `MapGenerator.ts` | L3 | 5개 지역 POI + 외곽 절차적 맵 생성 | 탈출 지점 포함 |
| `CE-08` | `AIController.ts` | L3 | 인간 팩션/보스/돌연변이 AI, 소음·시야 감지 | 팩션 상호 교전 |
| `CE-09` | `GameStore.ts` | L4 | Zustand 전역 상태, 인벤토리, 평판, 세이브 | Node 방어 코드 탑재 |
| `CE-10` | `WorldRenderer25D.tsx` | L5 | Three.js 2.5D 렌더러, 8방향 이동, 크로스헤어 | WebGL 2.0 |
| `CE-11` | `BunkerAndUI.tsx` | L5 | 벙커 허브, 그리드 인벤토리, 모딩, 상인, 저널 | React 19 UI |

### 2.2 ExportReady 에셋 BOM (`src/ExportReady/` — 5종)

| BOM ID | 파일명 | 역할 |
| :--- | :--- | :--- |
| `ER-01` | `manifest.ts` | 교체형 에셋 목록 매니페스트 (`check_integrity.ps1` 필수 검증) |
| `ER-02` | `Materials.ts` | 셀 셰이딩/로우폴리 Three.js 머티리얼 팩토리 |
| `ER-03` | `Prefabs.ts` | 건물·차량·나무·바위·탈출 비콘 3D 인스턴싱 프리팹 |
| `ER-04` | `Sprites.ts` | 캐릭터·적·아이템 2D 프로시저럴/아틀라스 스프라이트 공급자 |
| `ER-05` | `Shaders.ts` | 커스텀 GLSL 셰이더 (FoV 마스킹, 야간투시경 NVG, 방사능/이상현상) |

### 2.3 외부 패키지 의존성 BOM (`package.json`)

| 구분 | 패키지명 | 버전 범위 | 용도 |
| :--- | :--- | :--- | :--- |
| Runtime | `react` / `react-dom` | `^19.1.0` | UI 프레임워크 |
| Runtime | `three` | `^0.170.0` | WebGL 2.0 3D/2.5D 렌더링 엔진 |
| Runtime | `zustand` | `^5.0.2` | 경량 반응형 게임 상태 스토어 |
| Dev/Build | `vite` / `@vitejs/plugin-react` | `^6.0.5` / `^4.3.4` | 정적 번들러 (GitHub Pages `dist/` 생성) |
| Dev/Build | `typescript` | `~5.7.2` | 정적 타입 검사 (`tsc --noEmit`) |
| Dev/Build | `tailwindcss` / `@tailwindcss/vite` | `^4.0.0` | 유틸리티 CSS 스타일링 |
| Dev/QA | `vitest` | `^2.1.8` | 로직/데이터 단위 테스트 |
| Dev/QA | `puppeteer-core` | `^23.10.0` | 로컬 브라우저 자동 QA 스크립트 지원 |
| Portable | `Tools/node` (`node.exe` + `npm`) | `v24.22.2` / `npm 11.3.0` | 무설치 포터블 런타임 |

---

## 3. Data BOM — `ZeroWeb Data/` 46종 JSON & 8장 레퍼런스 매핑 계획

| 카테고리 | 원천 파일 (`ZeroWeb Data/`) | 통합 목표 단계 | 비고 / 리스크 |
| :--- | :--- | :---: | :--- |
| **무기 (본편)** | `weapon.json`, `weapon_types.json`, `weapon_glance_stat.json` | v0.2.0 / v0.3.0 | `aa12` ~ `vss` 본편 전종. 후행 쉼표 정규화 필요 (`NCR-002`) |
| **총기 부착물** | `w_mod.json`, `mod_positions.json`, `mod_types.json` | v0.2.0 / v0.3.0 | 8슬롯+ 확장 부착물 좌표/스탯 포함. 정규화 필요 |
| **탄약/구경** | `ammo.json` (45), `caliber.json` (16), `grenade.json` | v0.2.0 / v0.3.0 | 구경별 일반/PS/AP/슬러그/벅샷 전체 |
| **방어구/장비** | `armor.json`, `backpack.json` (24), `headset.json` (6), `repair_armor.json`, `repair_weapon.json` | v0.2.0 / v0.3.0 | 등급별 방어력·내구도·무게·슬롯 |
| **의약/소모품** | `medication.json` (11), `injector.json` (7), `consumable.json` (49) | v0.2.0 / v0.3.0 | 출혈/방사능/허기/갈증/버프 주사기 |
| **NPC/AI/상인** | `npc.json` (126), `npc_preset.json` (32), `ai_profiles.json` (17), `ai_barks.json`, `roaming.json`, `trader.json`, `trader_pages.json`, `loadout.json` | v0.2.0 / v0.3.0 | 팩션/보스/상인 품목 및 스폰 테이블 |
| **파밍/루팅/잡템** | `barter.json` (222), `chest.json`, `chest_sound.json`, `container.json` (50), `key.json` (18), `documents.json` (4), `book.json` (10), `book_r.json` (7) | v0.2.0 / v0.3.0 | 46종 전체 카탈로그화 및 상자 드랍 테이블 |
| **기지/스킬/시스템** | `upgrade_base_kit.json` (32), `base_storage_use.json`, `skills.json`, `skills_gun_passives.json`, `skills_hunter.json`, `skills_masteries.json`, `stat.json`, `item_category.json` (22), `cassette_radio.json` (20), `radio_music.json` (20), `speaker.json` (39), `languages.json`, `gamepad.json`, `_game/gamedata_order.json` | v0.2.0 / v0.3.0 | 벙커 업그레이드·스킬 트리·카테고리 메타 |
| **아이템 스크린샷** | `ZeroSievert_Ingame_ItemSprite/20261207175212_1.jpg` 외 7장 (총 8장) | v0.2.5 | `DEBUG [F1]` 그리드 화면. 본편 무기(`aa12`~`vss`) 파란 경계선 이전만 추출 (`NCR-003`) |
