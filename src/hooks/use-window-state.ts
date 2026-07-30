import { useCallback, useEffect, useRef, useState } from "react";
import { isTauri } from "@/lib/platform";
import { type AppWindowState, getAppWindowState, onAppWindowChanged } from "@/lib/tauri-window";

export function useWindowState() {
  const [state, setState] = useState<AppWindowState>({
    isMaximized: false,
    isFullscreen: false,
  });
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    if (!isTauri()) return;
    try {
      const next = await getAppWindowState();
      if (mountedRef.current) setState(next);
    } catch {
      // window may not be available yet
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    void refresh();
    void onAppWindowChanged(() => void refresh()).then((fn) => {
      if (cancelled) {
        fn();
        return;
      }
      unlisten = fn;
    });

    return () => {
      mountedRef.current = false;
      cancelled = true;
      unlisten?.();
    };
  }, [refresh]);

  return { state, refresh };
}
