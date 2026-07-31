import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePageSetupUiStore } from "@/lib/overlay/store";
import { PageTab } from "./page-setup/PageTab";
import { OverlayTab } from "./page-setup/OverlayTab";

export function PageSetupDialog() {
  const { t } = useTranslation();
  const isOpen = usePageSetupUiStore((s) => s.isPageSetupDialogOpen);
  const closeDialog = usePageSetupUiStore((s) => s.closePageSetupDialog);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("pageSetup.dialog.title")}</DialogTitle>
          <DialogDescription>{t("pageSetup.dialog.description")}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="page">
          <TabsList>
            <TabsTrigger value="page">{t("pageSetup.dialog.tabs.page")}</TabsTrigger>
            <TabsTrigger value="overlay">{t("pageSetup.dialog.tabs.overlay")}</TabsTrigger>
          </TabsList>

          <TabsContent value="page">
            <PageTab />
          </TabsContent>
          <TabsContent value="overlay">
            <OverlayTab />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
