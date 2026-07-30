import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { useMachineSettingsUiStore } from "@/lib/machine/store";

export function AppMenubar() {
  const openMachineSettings = useMachineSettingsUiStore((state) => state.openSettingsDialog);

  return (
    <Menubar className="rounded-none border-x-0 border-t-0">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>
            Import SVG <MenubarShortcut>⌘O</MenubarShortcut>
          </MenubarItem>
          <MenubarItem>
            Export GCode <MenubarShortcut>⌘E</MenubarShortcut>
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Path</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Path settings</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Machine</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onSelect={openMachineSettings}>Machine settings</MenubarItem>
          <MenubarSeparator />
          <MenubarItem>Connect plotter</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
