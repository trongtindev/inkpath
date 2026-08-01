import { useEffect } from "react";
import { EditorLayout } from "@/components/editor/EditorLayout";
import { MachineSettingsDialog } from "@/components/editor/MachineSettingsDialog";
import { PageSetupDialog } from "@/components/editor/PageSetupDialog";
import { PreferencesDialog } from "@/components/editor/PreferencesDialog";
import { AppShell } from "@/components/layout/AppShell";
import { BootGate } from "@/components/layout/BootGate";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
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
