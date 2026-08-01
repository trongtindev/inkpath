# Document objects

Document objects are the placeable items on the canvas — currently text only,
with path/image planned for the future.

## What it does

- **Session-only state**: document state lives in-memory on the Rust side
  (`Mutex<DocumentState>`), not persisted to `settings.json`. No project
  save/open exists yet.
- **Text objects**: rendered as `<path>` elements using glyph outline data
  from the Rust `get_text_outlines` command. The same outlines preview and
  export use.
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
hatch angle, and kind-specific fields. Text objects have: content, font
family, font size, and a `singleLine` toggle — when on, the text is
rendered using one of the bundled Hershey vector fonts (public domain,
4 variants: Sans, Serif, Script, Roman) instead of the system font, so
the pen traces single-stroke centerline paths instead of the
double-line outline. The font picker switches to Hershey variants
when `singleLine` is on.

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
