// ZERO WEB : ZAKOV - Root Application Component
// Seamless state transition between:
// 1. Bunker Hub (Inventory, Traders, 6-Slot Modding, Journal Modules, Shooting Range)
// 2. Raid Deployment in 2.5D Cel-shaded World (WorldRenderer25D) with live HUD

import { useState, Component, type ErrorInfo, type ReactNode } from 'react';
import { useGameStore } from './CoreEngine/GameStore';
import { useViewportMetrics } from './CoreEngine/ViewportAdapter';
import { WorldRenderer25D } from './CoreEngine/WorldRenderer25D';
import { BunkerAndUI } from './CoreEngine/BunkerAndUI';
import type { LootContainer } from './CoreEngine/MapGenerator';

// Defensive Error Boundary (Code-First Rule 1)
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ZERO WEB : ZAKOV] Uncaught error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0d0f0c] p-6 text-center text-[#e4e2d6]">
          <h1 className="zk-title text-3xl text-[var(--zk-red)] mb-2">시스템 이상 감지 (복구 모드)</h1>
          <p className="text-xs text-[#8e9282] max-w-md mb-4">
            런타임 예외가 발생했으나 프로필 데이터는 안전하게 보전되었습니다. 아래 버튼을 눌러 복구할 수 있습니다.
          </p>
          <pre className="p-3 bg-black/60 rounded text-[11px] text-red-300 max-w-lg overflow-auto mb-4">
            {this.state.error?.message}
          </pre>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              useGameStore.setState({ inRaid: false });
            }}
            className="zk-btn zk-btn-accent px-4 py-2 text-xs font-bold"
          >
            벙커로 긴급 복귀
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  useViewportMetrics();
  const inRaid = useGameStore((s) => s.inRaid);
  const [activeLoot, setActiveLoot] = useState<LootContainer | null>(null);

  return (
    <ErrorBoundary>
      <div
        className="relative w-full h-[100dvh] bg-[#0d0f0c] overflow-hidden select-none"
        style={{
          paddingTop: 'var(--zk-sat, 0px)',
          paddingBottom: 'var(--zk-sab, 0px)',
          paddingLeft: 'var(--zk-sal, 0px)',
          paddingRight: 'var(--zk-sar, 0px)',
        }}
      >
        {inRaid ? (
          <>
            <WorldRenderer25D onOpenLoot={(container) => setActiveLoot(container)} />
            <BunkerAndUI lootContainer={activeLoot} onCloseLoot={() => setActiveLoot(null)} />
          </>
        ) : (
          <BunkerAndUI lootContainer={null} onCloseLoot={() => {}} />
        )}
      </div>
    </ErrorBoundary>
  );
}
