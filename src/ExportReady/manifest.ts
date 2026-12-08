// ZERO WEB : ZAKOV - ExportReady asset override manifest
// ---------------------------------------------------------------------------
// Every visual in the game is generated procedurally in code (Code-First), so the
// prototype runs with ZERO external files. To upgrade visuals later, drop final
// art into /public/ExportReady/... and register it here. Nothing else changes.
//
//  sprites : character billboard PNGs (transparent, feet at bottom-centre, ~2:3 ratio)
//            key = sprite id (see SPRITE_IDS in Sprites.ts)
//  prefabs : low-poly GLB models replacing procedural prefabs. Materials are
//            auto-converted to MeshToonMaterial (keeps base colour + texture map),
//            so PBR / unlit exports from Blender, Unity URP/HDRP or Unreal never
//            render black or pink after the swap.
//            key = prefab id (see PREFAB_IDS in Prefabs.ts)
// ---------------------------------------------------------------------------

export interface AssetOverrides {
  sprites: Record<string, string>;
  prefabs: Record<string, string>;
}

export const ASSET_OVERRIDES: AssetOverrides = {
  sprites: {
    // e.g. player: './ExportReady/sprites/player.png',
  },
  prefabs: {
    // e.g. tree_pine: './ExportReady/models/tree_pine.glb',
  },
};
