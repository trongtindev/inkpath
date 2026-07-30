import { useState } from "react";
import { Minimize2, Minus, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWindowState } from "@/hooks/use-window-state";
import { isTauri } from "@/lib/platform";
import { closeWindow, minimizeWindow, toggleMaximizeWindow } from "@/lib/tauri-window";
import { cn } from "@/lib/utils";

export function WindowControls() {
  const { state, refresh } = useWindowState();
  const [pending, setPending] = useState<string | null>(null);
  const runtime = isTauri();

  const handleAction = async (action: string, fn: () => Promise<void>) => {
    if (!runtime || pending) return;
    setPending(action);
    try {
      await fn();
      await refresh();
    } finally {
      setPending(null);
    }
  };

  const isMaximized = state.isMaximized || state.isFullscreen;

  return (
    <div className="flex h-full items-center" data-tauri-drag-region="false">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Minimize window"
        disabled={!runtime || pending !== null}
        onClick={() => handleAction("minimize", minimizeWindow)}
        className="h-full w-11 rounded-none"
      >
        <Minus className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={isMaximized ? "Restore window" : "Maximize window"}
        disabled={!runtime || pending !== null}
        onClick={() => handleAction("maximize", toggleMaximizeWindow)}
        className="h-full w-11 rounded-none"
      >
        {isMaximized ? <Minimize2 className="size-4" /> : <Square className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Close window"
        disabled={!runtime || pending !== null}
        onClick={() => handleAction("close", closeWindow)}
        className={cn(
          "h-full w-11 rounded-none hover:bg-destructive hover:text-destructive-foreground",
        )}
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
