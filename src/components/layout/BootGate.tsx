import { useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useAppSettingsStore, useBootStatus } from "@/lib/settings/store";

/**
 * Gates its children until app-wide settings/prefs have been loaded (Rust
 * `boot` + `get_settings` in Tauri, localStorage in the web build). Renders
 * a loading state in the meantime rather than letting features read
 * settings before they're resolved.
 */
export function BootGate({ children }: { children: ReactNode }) {
  const status = useBootStatus();
  const boot = useAppSettingsStore((state) => state.boot);

  useEffect(() => {
    void boot();
  }, [boot]);

  if (status !== "ready") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
