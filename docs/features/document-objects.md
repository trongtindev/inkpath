# Document objects

Document objects are the placeable items on the canvas — currently text only,
with path/image planned for the future.

## What it does

- **Session-only state**: document state lives in-memory on the Rust side
  (`Mutex<DocumentState>`), not persisted to `settings.json`. No project
  save/open exists yet.
- **Text objects**: rendered as `<path>` elements using glyph outline data
  from the Rust `get_text_outlines` command — no browser font rendering,
  no `<text>`, no `@font-face`. The same outlines preview and export use.
- **Undo/redo**: Arc-snapshot stack. `mark_history()` takes an `Arc::clone`
  of the current objects vector (O(1)), the stack caps at 100 entries, and
  undo/redo swaps the `Arc` pointer rather than cloning the data. Selection
  is ephemeral and excluded from history entries.
- **Soft delete**: `is_deleted: bool` flag on `DocumentObject`, not a vector
  splice. Undo resurrects by unflagging.
- **Clone**: duplicates an object with a small offset.
- **Selection**: ephemeral, not part of history. Optimistic fire-and-forget
  IPC — never blocks the UI.

## Object properties

Each object has: position (X/Y mm), rotation (degrees), pen ID, fill toggle,
hatch angle, and kind-specific fields (text: content, font family, font size).

## Key files

- `src-tauri/src/document.rs` — `DocumentState`, `DocumentObject`,
  `ObjectKind`, undo/redo stack, all CRUD commands
- `src/lib/document/store.ts` — frontend read-through view (Zustand)
- `src/lib/document/types.ts` — re-exports generated types
- `src/lib/document/actions.ts` — registers `document.exportGcode` /
  `document.undo` / `document.redo` actions
- `src/components/editor/ObjectListPanel.tsx` — object list sidebar
- `src/components/editor/ObjectPropertiesPanel.tsx` — properties sidebar

## Sync contract

Per-operation-type tuning:
- **Pessimistic `await`** for mutations that must confirm (add/delete/clone).
- **Optimistic fire-and-forget** for ephemeral state (selection,
  `markHistory`).
- **Local `useState` during drag** (0 IPC per tick, commit on "end").
- **Per-keystroke text edits**: pessimistic `await`, but outline
  regeneration debounced 300ms.
