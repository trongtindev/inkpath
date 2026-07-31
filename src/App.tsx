import { useEffect } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/layout/AppShell";
import { BootGate } from "@/components/layout/BootGate";
import { EditorLayout } from "@/components/editor/EditorLayout";
import { MachineSettingsDialog } from "@/components/editor/MachineSettingsDialog";
import { PreferencesDialog } from "@/components/editor/PreferencesDialog";
import { PageSetupDialog } from "@/components/editor/PageSetupDialog";
import { Toaster } from "@/components/ui/sonner";
import { useDocumentStore } from "@/lib/document/store";
import { useFontListStore } from "@/lib/gcode/fontListStore";

function App() {
  useEffect(() => {
    void useDocumentStore.getState().load();
    void useFontListStore.getState().load();
  }, []);

  return (
    <AppShell>
      <TooltipProvider>
        <BootGate>
          <EditorLayout />
          <MachineSettingsDialog />
          <PreferencesDialog />
          <PageSetupDialog />
        </BootGate>
      </TooltipProvider>
      <Toaster />
    </AppShell>
  );
}

export default App;
