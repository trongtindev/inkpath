import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Minimize2, Minus, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWindowState } from "@/hooks/use-window-state";
import { closeWindow, minimizeWindow, toggleMaximizeWindow } from "@/lib/tauri-window";
import { cn } from "@/lib/utils";

export function WindowControls() {
  const { t } = useTranslation();
  const { state, refresh } = useWindowState();
  const [pending, setPending] = useState<string | null>(null);

  const handleAction = async (action: string, fn: () => Promise<void>) => {
    if (pending) return;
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
        aria-label={t("windowControls.minimize")}
        disabled={pending !== null}
        onClick={() => handleAction("minimize", minimizeWindow)}
        className="h-full w-11 rounded-none"
      >
        <Minus className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={isMaximized ? t("windowControls.restore") : t("windowControls.maximize")}
        disabled={pending !== null}
        onClick={() => handleAction("maximize", toggleMaximizeWindow)}
        className="h-full w-11 rounded-none"
      >
        {isMaximized ? <Minimize2 className="size-4" /> : <Square className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("windowControls.close")}
        disabled={pending !== null}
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
