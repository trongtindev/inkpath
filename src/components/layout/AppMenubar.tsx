import { useTranslation } from "react-i18next";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { runAction } from "@/lib/actions/registry";

export function AppMenubar() {
  const { t } = useTranslation();

  return (
    <Menubar className="rounded-none border-x-0 border-t-0">
      <MenubarMenu>
        <MenubarTrigger>{t("menubar.file")}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>
            {t("menubar.importSvg")} <MenubarShortcut>⌘O</MenubarShortcut>
          </MenubarItem>
          <MenubarItem>
            {t("menubar.exportGcode")} <MenubarShortcut>⌘E</MenubarShortcut>
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>{t("menubar.path")}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{t("menubar.pathSettings")}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>{t("menubar.machine")}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onSelect={() => runAction("machine.openSettings")}>
            {t("menubar.machineSettings")}
          </MenubarItem>
          <MenubarSeparator />
          <MenubarItem>{t("menubar.connectPlotter")}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
