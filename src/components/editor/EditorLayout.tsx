import { EditorToolbar } from "./EditorToolbar";
import { ObjectListPanel } from "./ObjectListPanel";
import { ObjectPropertiesPanel } from "./ObjectPropertiesPanel";
import { EditorCanvas } from "./EditorCanvas";

export function EditorLayout() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <EditorToolbar />
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-64 shrink-0 flex-col overflow-y-auto border-r p-2">
          <ObjectListPanel />
          <div className="mt-2 border-t pt-2">
            <ObjectPropertiesPanel />
          </div>
        </aside>
        <EditorCanvas />
      </div>
    </div>
  );
}
