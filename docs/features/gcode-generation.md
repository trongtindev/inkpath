# GCode generation

The GCode pipeline lives in `src-tauri/src/gcode/` and is hardcoded and
kind-agnostic: it owns the structure (job start → pen down → draw → pen up →
... → job end) and never branches on `ObjectKind` or `PenLiftKind`.

## Pipeline

1. **Vectorize** (`vectorize.rs`): `object_to_outlines` converts each
   `DocumentObject` to flattened outlines. Text uses `rustybuzz` (Harfbuzz
   shaping) + `ttf-parser` (outline extraction) + `kurbo` (bezier flattening).
2. **Fill** (`fill.rs`): if `object.fill` is true, `hatch_fill` generates
   scan-line hatch paths. Spacing driven by `PenConfig.nib_size_mm`.
3. **Coordinate transform** (`coords.rs`): transforms bed-space paths to
   GCode output coordinates by mirroring axes based on origin corner (bed
   corner = 0; page offset does not enter GCode). Done before the header
   so bounding boxes are available for exclude-object metadata.
4. **Header**: app info, date, firmware, object list, `EXCLUDE_OBJECT_DEFINE`
   metadata (Klipper), embedded thumbnail (if enabled).
5. **Emission loop**: per-object — toolchange macro between pen groups,
   exclude-object start marker, pen down → `G1` draws → pen up, exclude-object
   end marker.
6. **Footer**: job-end macro.

## Firmware profiles

`FirmwareGcodeProfile` trait (`firmware.rs`) owns firmware syntax: accel
setup strings, feed-rate format, servo command syntax, exclude-object
markers (`exclude_object_start`/`end`/`define`). One impl per `Firmware`
value, registered via factory match.

- **Grbl**: standard GCode.
- **Klipper**: `EXCLUDE_OBJECT_DEFINE NAME=... CENTER=... POLYGON=[[...]]`
  in header for exclude-object UI + `BED_MESH_CALIBRATE ADAPTIVE=1` support.
  InkPath emits metadata only — user adds the mesh command in their start
  macro.
- **Marlin**: `M486` exclude-object markers (no polygon define).
- **Custom**: user supplies everything via macros.

## Thumbnail

`thumb.rs` renders the document's flattened paths (bed-space, pre-coords-
transform) to a PNG via the `image` crate, base64-encodes it, and wraps it
in the `; thumbnail begin`/`; thumbnail end` block that Moonraker/Mainsail/
Fluidd read for their job-list preview. Format: lowercase markers, three
integers on the begin line (width, height, base64 data length), `; ` prefix
on every line, 78-char base64 line width. Failure is non-fatal (logged +
skipped). Gated by `embed_thumbnail`; size by `thumbnail_size_px`.

## Coordinate convention

Axes-point-inward: all coordinates are positive within the bed, regardless
of `OriginCorner`. Precision controlled by `gcode_coord_precision`.

## Key files

- `src-tauri/src/gcode/mod.rs` — pipeline orchestration, `export_gcode`
  command, `compute_bbox` helper
- `src-tauri/src/gcode/firmware.rs` — `FirmwareGcodeProfile` trait + impls
- `src-tauri/src/gcode/vectorize.rs` — text → outlines, single-line Hershey dispatch
- `src-tauri/src/gcode/hershey.rs` — single-line text via Hershey vector fonts
  (4 bundled .jhf files, `list_hershey_fonts` command)
- `src-tauri/src/gcode/fill.rs` — hatch fill
- `src-tauri/src/gcode/coords.rs` — coordinate transform
- `src-tauri/src/gcode/format.rs` — `format_coord` helper
- `src-tauri/src/gcode/font.rs` — font loading (`fontdb`), `list_fonts`,
  `get_text_outlines`
- `src-tauri/src/gcode/thumb.rs` — thumbnail render + encode
- `src/lib/gcode/exportUiStore.ts` — export UI state
- `src/lib/gcode/fontListStore.ts` — system font picker data
- `src/lib/gcode/hersheyFontListStore.ts` — Hershey font picker data
- `src/lib/gcode/textOutlines.ts` — canvas outline fetching
- `src/lib/document/actions.ts` — `document.exportGcode` action

## Toolchange future-proofing

`DocumentObject.pen_id` (default 0) exists; the pipeline groups objects by
`pen_id` and emits the `toolChange` macro between groups. No multi-pen UI
exists yet — palette UI + per-pen macros deferred.
