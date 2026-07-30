import { PenTool } from "lucide-react";
import { isTauri } from "@/lib/platform";
import { WindowControls } from "./WindowControls";

export function AppTitleBar() {
  return (
    <header className="flex h-9 shrink-0 select-none items-center border-b bg-background">
      <div data-tauri-drag-region className="flex h-full flex-1 items-center gap-2 pl-3">
        <PenTool className="size-4 shrink-0 text-muted-foreground" />
        <span className="text-xs font-semibold tracking-tight">InkPath</span>
      </div>
      {isTauri() && <WindowControls />}
    </header>
  );
}
