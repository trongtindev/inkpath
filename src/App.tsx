import { AppShell } from "@/components/layout/AppShell";
import { BootGate } from "@/components/layout/BootGate";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { MachineSettingsDialog } from "@/components/editor/MachineSettingsDialog";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <AppShell>
      <BootGate>
        <EditorCanvas />
        <MachineSettingsDialog />
      </BootGate>
      <Toaster />
    </AppShell>
  );
}

export default App;
