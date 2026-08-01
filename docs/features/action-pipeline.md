# Action pipeline

Nothing that triggers a feature's behavior — a menubar item, a toolbar
button, a keyboard shortcut, another feature — imports that feature's store
or calls its logic directly. Instead, a small pipeline decouples callers
from handlers.

## What it does

- `ActionId` (`types.ts`) declares the catalog of action ids.
- `registry.ts` exposes `registerAction(id, handler)` and `runAction(id)`.
- Every feature registers its own handler for its own action id(s) in a
  co-located `actions.ts`.
- `bootstrap.ts` is the single place that imports every feature's
  `actions.ts` for its registration side effect, imported once in
  `main.tsx` before the app renders.
- Callers (`AppMenubar`, `EditorToolbar`, keyboard handlers) only call
  `runAction("...")` — they don't import or know what handles it.

## Current action catalog

- `machine.openSettings` — opens machine settings dialog
- `preferences.open` — opens preferences dialog
- `pageSetup.open` — opens page setup dialog
- `tools.addText` — adds a text object at bed center
- `document.exportGcode` — opens save dialog + exports GCode
- `document.undo` / `document.redo` — undo/redo

## Carve-out

Delete and clone from the object list panel call the document store directly
(`useDocumentStore.getState().deleteObject()` / `cloneObject()`) rather than
going through `runAction`, because the panel is in the same feature area as
the store — the pipeline exists to keep *cross-feature* callers decoupled,
not to force a feature to route through an indirection layer to reach its
own store.

## Adding a new feature action

1. Add the id to `ActionId` in `src/lib/actions/types.ts`.
2. Register a handler in that feature's own `actions.ts`.
3. Add the import to `src/lib/actions/bootstrap.ts`.
4. Reference it by id from wherever it's triggered.

## Key files

- `src/lib/actions/types.ts` — `ActionId` catalog
- `src/lib/actions/registry.ts` — `registerAction` / `runAction`
- `src/lib/actions/bootstrap.ts` — imports all features' `actions.ts`
- `src/lib/<domain>/actions.ts` — per-feature handler registration
