import { useEffect } from "react";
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
import { useDocumentStore } from "@/lib/document/store";

export function AppMenubar() {
  const { t } = useTranslation();
  const canUndo = useDocumentStore((s) => s.canUndo);
  const canRedo = useDocumentStore((s) => s.canRedo);
  const bailToMark = useDocumentStore((s) => s.bailToMark);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        void bailToMark();
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        runAction("document.undo");
      } else if ((e.key === "z" && e.shiftKey) || e.key === "y") {
        e.preventDefault();
        runAction("document.redo");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bailToMark]);

  return (
    <Menubar className="rounded-none border-x-0 border-t-0">
      <MenubarMenu>
        <MenubarTrigger>{t("menubar.file")}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>
            {t("menubar.importSvg")} <MenubarShortcut>⌘O</MenubarShortcut>
          </MenubarItem>
          <MenubarItem onSelect={() => runAction("document.exportGcode")}>
            {t("menubar.exportGcode")} <MenubarShortcut>⌘E</MenubarShortcut>
          </MenubarItem>
          <MenubarSeparator />
          <MenubarItem onSelect={() => runAction("pageSetup.open")}>
            {t("menubar.pageSetup")}
          </MenubarItem>
          <MenubarItem onSelect={() => runAction("preferences.open")}>
            {t("menubar.preferences")}
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>{t("menubar.edit")}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem
            disabled={!canUndo}
            onSelect={() => runAction("document.undo")}
          >
            {t("menubar.undo")} <MenubarShortcut>⌘Z</MenubarShortcut>
          </MenubarItem>
          <MenubarItem
            disabled={!canRedo}
            onSelect={() => runAction("document.redo")}
          >
            {t("menubar.redo")} <MenubarShortcut>⌘⇧Z</MenubarShortcut>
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
