# Machine settings

Machine configuration is backend state persisted as the `machine` field on
`AppSettings`. The frontend holds a read-through copy.

## What it does

- **Bed**: width/height in mm.
- **Origin corner**: back-left / back-right / front-left / front-right.
  Determines which corner of the SVG rect the origin marker is drawn at.
- **Origin offset**: X/Y mm from the origin corner, inward along each axis,
  to the plotter's actual physical zero. For machines whose travel area is
  larger than the bed, this lets the origin sit away from (including outside)
  the bed rect.
- **Firmware**: Grbl / Klipper / Marlin / Custom. Drives GCode syntax
  (feed-rate format, servo commands, accel setup, exclude-object markers).
- **Pen-lift mechanism**: Z-axis (`G0 Z{down}`/`G0 Z{up}`) / Servo
  (firmware-specific servo commands) / Custom (user-supplied macros).
  Separate from firmware dialect — a Klipper 3D printer with a pen on Z uses
  the same `G0 Z` commands as a Grbl DIY plotter.
- **Pen config**: nib size in mm, drives hatch-fill line spacing.
- **Motion/velocity**: travel velocity, draw velocity, acceleration.
- **Output/editor defaults**: flatten tolerance, GCode coord precision,
  default text, default font size, clone offset, thumbnail embed/size.
- **GCode macros**: 7 hooks (jobStart/jobEnd/beforePenDown/afterPenDown/
  afterPenUp/toolChange/layerChange) + penDownCommand/penUpCommand overrides.

## Key files

- `src-tauri/src/machine.rs` — `MachineSettings`, `OriginCorner`,
  `Firmware`, `PenLiftKind`, `PenLiftConfig`, `PenConfig`, `machine_options`
  command
- `src/lib/machine/store.ts` — read/write view over `AppSettings.machine`
  + non-persisted UI store for dialog open/closed
- `src/lib/machine/types.ts` — re-exports generated types
- `src/lib/machine/options.ts` — value lists + translated label maps
  (compiler-checked `Record<Union, string>`)
- `src/lib/machine/gcodeMacroFields.ts` — macro field definitions
- `src/components/editor/MachineSettingsDialog.tsx` — settings dialog

## Adding a new variant

Adding a firmware/pen-lift/origin-corner variant: add it to the enum in
`machine.rs` with `#[serde(rename = "...")]`, add it to the `::ALL` array,
rebuild once to regenerate the frontend type. The compiler-checked label
maps in `options.ts` won't compile if a variant is missing.
