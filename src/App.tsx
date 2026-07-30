import { AppShell } from "@/components/layout/AppShell";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { MachineSettingsDialog } from "@/components/editor/MachineSettingsDialog";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <AppShell>
      <EditorCanvas />
      <MachineSettingsDialog />
      <Toaster />
    </AppShell>
  );
}

export default App;
