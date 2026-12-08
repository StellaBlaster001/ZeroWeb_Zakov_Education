# 📦 보류 아카이브 — Unity 6 (GD_CodeFirstMD) 전용 워커 프롬프트 및 규칙

> **분류 사유**: 기존 `Readme_Worker.md`는 Unity 6 (6000.0.x) / HDRP / C# 프로젝트(`GD_CodeFirstMD`)용으로 작성되었습니다.  
> **ZERO WEB : ZAKOV** (WebGL 2.0 / Vite + React 19 + TypeScript + Three.js + GitHub Pages / PLM 관리 체계)에 맞지 않는 Unity 전용 규칙·경로·스크립트 명세는 본 보류 파일로 분리 보관하며, 본문 `Readme_Worker.md`에는 웹·WebGL·PLM 프로젝트에 유효한 핵심 원칙만 순도 높게 정제하여 남겼습니다.  
> **분류 일시**: 2026-12-08

---

## 1. 제거·보류된 Unity / HDRP / C# 전용 항목 목록

| 원래 섹션 | 보류된 내용 | 보류/대체 사유 |
| :--- | :--- | :--- |
| 메타 헤더 | `GD_CodeFirstMD`, `Unity 6 (6000.0.x)`, `HDRP`, `New Input System` | 본 프로젝트는 `Vite + React 19 + TypeScript + Three.js (WebGL 2.0)` 스택 |
| 골든 룰 #1 | Unity `Awake()` 런타임 복구, 인스펙터 드래그 앤 드롭 커플링 | TypeScript/Zustand 방어적 초기화 및 `loadSavedProfile()` 복구로 대체 |
| 골든 룰 #2 | `Assets/Scripts/CoreEngine/`(8종 `.cs`) 및 `Assets/Scripts/Editor/`(2종 `.cs`) | `src/CoreEngine/`(11종 `.ts/.tsx`) 1:1 `.txt` 미러링으로 대체 |
| 골든 룰 #4 | Roslyn C# 컴파일러, Unity `Editor.log`, `.meta` / 프리팹 검사 | `tsc --noEmit` + `vite build` + `check_integrity.ps1` + Vitest + 브라우저 QA로 대체 |
| 골든 룰 #5 | `07_SoundVFXManager.cs`, 씬 게임오브젝트 추가 금지 | 기존 `src/CoreEngine/*`, `src/Data/*`, `src/ExportReady/*` 최소 확장 원칙으로 대체 |
| 골든 룰 #6 | 단일 `namespace CoreEngine`, `00 -> 07` C# 계층, `Unity_3D_Code_First_Modular_Development_Specification.md`, `_HighTest/_SpecDetail/` | ES Module 단방향 의존성 계층 + `zero_web_zakov.md` + `docs/PLM/` 체계로 대체 |
| 골든 룰 #7 | `[Header(...)]`, `[Tooltip(...)]`, `[SerializeField]`, `[Range]` C# 인스펙터 어트리뷰트 | TypeScript `TUNING` 설정 객체 + JSDoc 변화 설명 + 기본값 보존으로 대체 |
| 루트 문서 명세 | `Enemy_Tag_And_Prefab_Setup_Guide.txt`, `GD_CodeFirstMD_20261125.txt`, `GD_CFMD_20261125.txt`, `Chronological_System_Log.md`, `Gameplay_Video_Production_Guide.md`, `_HighTest/_DevLog11W/` | `GD_CodeFirstMD` 전용 문서. 본 프로젝트는 `zero_web_zakov.md`, `LOG.md`, `docs/PLM/*`, `ZeroWeb Data/` 사용 |
| `Logs/` 명세 | `relay.txt`, `Packages-Update.log`, `AssetImportWorker*.log`, `shadercompiler-*.log`, `traces.jsonl` | Unity 6 에디터 백그라운드 전용 로그 |
| CoreEngine 8종 | `00_CoreArchitecture.cs` ~ `07_SoundVFXManager.cs` | 실제 `src/CoreEngine/` 11종 TypeScript/React 모듈 명세로 교체 |
| 트러블슈팅 수칙 | 도메인 리로드, `Y=0.0f` 휴머노이드/골렘 피벗, Standalone Build HDRP 핑크 깨짐 방어(`GraphicsSettings.asset`, `ShaderAndMaterialKeeper`) | WebGL / Three.js 리소스 관리, GitHub Pages 상대경로, GameMaker JSON 파싱 방어로 교체 |

---

## 2. 원본 `Readme_Worker.md` 전문 백업 (참조용)

```markdown
# 🛠️ GD_CodeFirstMD Worker & AI Agent Integration Manual
(원본 대상 파이프라인: Unity 6 / HDRP / New Input System / 2026-11-25)

- 프로젝트 루트 (개인 PC): c:\Users\dufug\Desktop\GD_CodeFirstMD\
- 프로젝트 루트 (학교 PC): d:/HSJ/GD_CodeFirstMD/

[원본 CoreEngine 8종]
1. 00_CoreArchitecture.cs — GameEvent, GameEventListener, FloatVariable, IntVariable
2. 01_DataModels.cs — CharacterStatsSO, WeaponDataSO, ConsumableItemDataSO
3. 02_PlayerMotor.cs — InputReader, PlayerMotor, CameraController, 4-상태 FSM
4. 03_CombatHealth.cs — IDamageable, HealthComponent, WeaponController
5. 04_EnemyAI.cs — EnemyRuntimeSet, EnemyController, GameObjectPool, EnemySpawner
6. 05_UI_GameManager.cs — StatBarUI, ItemQuickSlotUI, WorldPotionItem, PlayerInventory, GameManager
7. 06_TestBootstrapper.cs — 000.unity [RuntimeInitializeOnLoadMethod] 자동 생성 하네스
8. 07_SoundVFXManager.cs — 3-Stage 동적 BGM, 절차적 SFX 5종, 6종 VFX Graph, SoulProjectile

[원본 Unity 튜닝 예시]
[Header("=== Tuning Parameters (직접 조절) ===")]
[Tooltip("전투 종료 후 전투 BGM(2.mp3)이 탐험 BGM(1.mp3)으로 돌아가기까지 유지되는 시간(초)")]
[Min(0f)]
[SerializeField] private float combatCooldownDuration = 5.0f;

[원본 HDRP 핑크 깨짐 방어]
- ProjectSettings/GraphicsSettings.asset Always Included Shaders (HDRP/Lit, HDRP/Unlit)
- Assets/Resources/Materials/ HDRP_Default_Lit.mat, HDRP_Default_Unlit.mat
- MaterialUtility.ApplyColor(), ShaderAndMaterialKeeper
```
