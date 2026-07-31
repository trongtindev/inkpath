import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppSettingsErrorMessage, useAppSettingsStore, useBootStatus } from "@/lib/settings/store";
import {
  useMachineOptionsErrorMessage,
  useMachineOptionsStatus,
  useMachineOptionsStore,
} from "@/lib/machine/options";
import {
  usePageOptionsErrorMessage,
  usePageOptionsStatus,
  usePageOptionsStore,
} from "@/lib/page/options";

/**
 * Gates its children until app-wide settings/prefs (Rust `boot` +
 * `get_settings`) and machine options (Rust `machine_options`) have both
 * loaded. Renders a loading state in the meantime rather than letting
 * features read either before they're resolved, and a retryable error
 * state if either load fails - failure is never papered over with default
 * settings/options the user never chose (see `boot()` in
 * `src/lib/settings/store.ts` and `load()` in `src/lib/machine/options.ts`).
 */
export function BootGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const settingsStatus = useBootStatus();
  const settingsErrorMessage = useAppSettingsErrorMessage();
  const bootSettings = useAppSettingsStore((state) => state.boot);
  const optionsStatus = useMachineOptionsStatus();
  const optionsErrorMessage = useMachineOptionsErrorMessage();
  const loadOptions = useMachineOptionsStore((state) => state.load);
  const pageStatus = usePageOptionsStatus();
  const pageErrorMessage = usePageOptionsErrorMessage();
  const loadPageOptions = usePageOptionsStore((state) => state.load);

  useEffect(() => {
    void bootSettings();
    void loadOptions();
    void loadPageOptions();
  }, [bootSettings, loadOptions, loadPageOptions]);

  if (settingsStatus === "error" || optionsStatus === "error" || pageStatus === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="size-6 text-destructive" />
        <p className="text-sm text-muted-foreground">
          {settingsErrorMessage ?? optionsErrorMessage ?? pageErrorMessage ?? t("errors.unknown")}
        </p>
        <Button
          variant="outline"
          onClick={() => {
            void bootSettings();
            void loadOptions();
            void loadPageOptions();
          }}
        >
          {t("common.retry")}
        </Button>
      </div>
    );
  }

  if (settingsStatus !== "ready" || optionsStatus !== "ready" || pageStatus !== "ready") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
