import { useTranslation } from "react-i18next";
import { Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDocumentStore } from "@/lib/document/store";
import { getObjectIcon, getObjectLabel } from "@/lib/document/objectKindDisplay";
import { useEditorPreferences, usePreferencesUiStore } from "@/lib/preferences/store";

export function ObjectListPanel() {
  const { t } = useTranslation();
  const objects = useDocumentStore((s) => s.objects);
  const selectedId = useDocumentStore((s) => s.selectedId);
  const setSelection = useDocumentStore((s) => s.setSelection);
  const cloneObject = useDocumentStore((s) => s.cloneObject);
  const deleteObject = useDocumentStore((s) => s.deleteObject);
  const { autoCenterOnSelect } = useEditorPreferences();
  const requestCenterOnSelection = usePreferencesUiStore((s) => s.requestCenterOnSelection);

  function handleSelect(id: string) {
    setSelection(id);
    if (autoCenterOnSelect) requestCenterOnSelection();
  }

  return (
    <div className="flex flex-col gap-1">
      <h2 className="px-2 py-1 text-sm font-semibold text-muted-foreground">
        {t("editor.panel.objectList")}
      </h2>
      {objects.length === 0 ? (
        <p className="px-2 py-4 text-sm text-muted-foreground">
          {t("editor.panel.emptyState")}
        </p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {objects.map((obj) => {
            const Icon = getObjectIcon(obj.kind);
            const isSelected = obj.id === selectedId;
            return (
              <div
                key={obj.id}
                className={`flex items-center gap-2 rounded px-2 py-1.5 cursor-pointer ${
                  isSelected ? "bg-muted" : "hover:bg-muted/50"
                }`}
                onClick={() => handleSelect(obj.id)}
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate text-sm">
                  {getObjectLabel(t, obj.kind)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    void cloneObject(obj.id);
                  }}
                >
                  <Copy />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    void deleteObject(obj.id);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
