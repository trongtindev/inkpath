import { useTranslation } from "react-i18next";
import { Type, Undo2, Redo2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { runAction } from "@/lib/actions/registry";
import { useDocumentStore } from "@/lib/document/store";
import { useGcodeExportUiStore } from "@/lib/gcode/exportUiStore";

export function EditorToolbar() {
  const { t } = useTranslation();
  const canUndo = useDocumentStore((s) => s.canUndo);
  const canRedo = useDocumentStore((s) => s.canRedo);
  const isExporting = useGcodeExportUiStore((s) => s.isExporting);

  return (
    <div className="flex items-center gap-1 border-b px-2 py-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runAction("tools.addText")}
          >
            <Type />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("editor.toolbar.addText")}</TooltipContent>
      </Tooltip>

      <div className="mx-1 h-5 w-px bg-border" />

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={!canUndo}
            onClick={() => runAction("document.undo")}
          >
            <Undo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("editor.toolbar.undo")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={!canRedo}
            onClick={() => runAction("document.redo")}
          >
            <Redo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("editor.toolbar.redo")}</TooltipContent>
      </Tooltip>

      <div className="ml-auto">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="default"
              size="sm"
              disabled={isExporting}
              onClick={() => runAction("document.exportGcode")}
            >
              <Download />
              {t("editor.toolbar.export")}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("editor.toolbar.export")}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
