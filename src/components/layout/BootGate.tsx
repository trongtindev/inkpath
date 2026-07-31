import { useEffect, type ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppSettingsStore, useBootStatus } from "@/lib/settings/store";
import { useMachineOptionsStore, useMachineOptionsStatus } from "@/lib/machine/options";

/**
 * Gates its children until app-wide settings/prefs (Rust `boot` +
 * `get_settings`) and machine option labels (Rust `machine_options`) have
 * both loaded. Renders a loading state in the meantime rather than letting
 * features read either before they're resolved, and a retryable error
 * state if either load fails - failure is never papered over with default
 * settings/labels the user never chose (see `boot()` in
 * `src/lib/settings/store.ts` and `load()` in `src/lib/machine/options.ts`).
 */
export function BootGate({ children }: { children: ReactNode }) {
  const settingsStatus = useBootStatus();
  const bootSettings = useAppSettingsStore((state) => state.boot);
  const optionsStatus = useMachineOptionsStatus();
  const loadOptions = useMachineOptionsStore((state) => state.load);

  useEffect(() => {
    void bootSettings();
    void loadOptions();
  }, [bootSettings, loadOptions]);

  if (settingsStatus === "error" || optionsStatus === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="size-6 text-destructive" />
        <p className="text-sm text-muted-foreground">Failed to load settings.</p>
        <Button
          variant="outline"
          onClick={() => {
            void bootSettings();
            void loadOptions();
          }}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (settingsStatus !== "ready" || optionsStatus !== "ready") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
