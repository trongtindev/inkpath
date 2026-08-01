import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { translateKey } from "@/lib/i18n";
import { setMachineSettings, useMachineSettings, useMachineSettingsUiStore } from "@/lib/machine/store";
import { getFirmwareLabel, getOriginCornerLabel, getPenLiftLabel, useMachineOptions } from "@/lib/machine/options";
import { GCODE_MACRO_HOOK_FIELDS, GCODE_PEN_COMMAND_FIELDS } from "@/lib/machine/gcodeMacroFields";
import type { Firmware, GcodeMacros, MachineSettings, OriginCorner, PenLiftKind } from "@/lib/machine/types";

export function MachineSettingsDialog() {
  const { t } = useTranslation();
  const isOpen = useMachineSettingsUiStore((state) => state.isSettingsDialogOpen);
  const closeDialog = useMachineSettingsUiStore((state) => state.closeSettingsDialog);
  const settings = useMachineSettings();
  const { originCorners, firmwares, penLifts } = useMachineOptions();

  const [formState, setFormState] = useState<MachineSettings>(settings);

  useEffect(() => {
    if (isOpen) {
      setFormState(settings);
    }
  }, [isOpen, settings]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMachineSettings(formState);
    closeDialog();
  }

  function setMacro(key: keyof GcodeMacros, value: string) {
    setFormState((prev) => ({ ...prev, gcodeMacros: { ...prev.gcodeMacros, [key]: value } }));
  }

  const isCustomFirmware = formState.firmware === "custom";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>{t("machine.dialog.title")}</DialogTitle>
            <DialogDescription>{t("machine.dialog.description")}</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="general" className="flex min-h-0 flex-1 flex-col py-4">
            <TabsList>
              <TabsTrigger value="general">{t("machine.dialog.tabs.general")}</TabsTrigger>
              <TabsTrigger value="firmware">{t("machine.dialog.tabs.firmware")}</TabsTrigger>
              <TabsTrigger value="macros">{t("machine.dialog.tabs.macros")}</TabsTrigger>
              <TabsTrigger value="penLift">{t("machine.dialog.tabs.penLift")}</TabsTrigger>
              <TabsTrigger value="pen">{t("machine.dialog.tabs.pen")}</TabsTrigger>
              <TabsTrigger value="output">{t("machine.dialog.tabs.output")}</TabsTrigger>
            </TabsList>

            <div className="min-h-0 flex-1 overflow-y-auto px-1">
              <TabsContent value="general" className="grid grid-cols-2 gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="bed-width">{t("machine.dialog.bedWidth")}</Label>
                  <Input
                    id="bed-width"
                    type="number"
                    min={1}
                    value={formState.bedWidthMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, bedWidthMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="bed-height">{t("machine.dialog.bedHeight")}</Label>
                  <Input
                    id="bed-height"
                    type="number"
                    min={1}
                    value={formState.bedHeightMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, bedHeightMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="col-span-2 grid gap-2">
                  <Label htmlFor="origin-corner">{t("machine.dialog.originCorner")}</Label>
                  <Select
                    value={formState.originCorner}
                    onValueChange={(value) =>
                      setFormState((prev) => ({ ...prev, originCorner: value as OriginCorner }))
                    }
                  >
                    <SelectTrigger id="origin-corner" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {originCorners.map((value) => (
                        <SelectItem key={value} value={value}>
                          {getOriginCornerLabel(t, value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="col-span-2 text-sm text-muted-foreground">
                  {translateKey(t, `machine.dialog.originCornerHelp.${formState.originCorner}`)}
                </p>
                <div className="grid gap-2">
                  <Label htmlFor="origin-offset-x">{t("machine.dialog.originOffsetX")}</Label>
                  <Input
                    id="origin-offset-x"
                    type="number"
                    value={formState.originOffsetXMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, originOffsetXMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="origin-offset-y">{t("machine.dialog.originOffsetY")}</Label>
                  <Input
                    id="origin-offset-y"
                    type="number"
                    value={formState.originOffsetYMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, originOffsetYMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <p className="col-span-2 text-sm text-muted-foreground">{t("machine.dialog.originOffsetHelp")}</p>
                <div className="grid gap-2">
                  <Label htmlFor="travel-velocity">{t("machine.dialog.travelVelocity")}</Label>
                  <Input
                    id="travel-velocity"
                    type="number"
                    min={0}
                    value={formState.travelVelocityMmS}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, travelVelocityMmS: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="draw-velocity">{t("machine.dialog.drawVelocity")}</Label>
                  <Input
                    id="draw-velocity"
                    type="number"
                    min={0}
                    value={formState.drawVelocityMmS}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, drawVelocityMmS: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="col-span-2 grid gap-2">
                  <Label htmlFor="acceleration">{t("machine.dialog.acceleration")}</Label>
                  <Input
                    id="acceleration"
                    type="number"
                    min={0}
                    value={formState.accelerationMmS2}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, accelerationMmS2: Number(event.target.value) }))
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="firmware" className="grid gap-2 py-4">
                <Label htmlFor="firmware">{t("machine.dialog.firmware")}</Label>
                <Select
                  value={formState.firmware}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, firmware: value as Firmware }))}
                >
                  <SelectTrigger id="firmware" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {firmwares.map((value) => (
                      <SelectItem key={value} value={value}>
                        {getFirmwareLabel(t, value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TabsContent>

              <TabsContent value="macros" className="grid gap-4 py-4">
                {(
                  Object.entries(GCODE_PEN_COMMAND_FIELDS) as Array<
                    [keyof GcodeMacros, { label: string; description: string }]
                  >
                ).map(([key, { label, description }]) => (
                  <div key={key} className="grid gap-2">
                    <Label htmlFor={`macro-${key}`}>{translateKey(t, label)}</Label>
                    <p className="text-sm text-muted-foreground">{translateKey(t, description)}</p>
                    <Textarea
                      id={`macro-${key}`}
                      rows={2}
                      className="font-mono"
                      value={formState.gcodeMacros[key]}
                      onChange={(event) => setMacro(key, event.target.value)}
                    />
                    {isCustomFirmware && formState.gcodeMacros[key].trim() === "" && (
                      <p className="text-xs text-destructive">{t("machine.dialog.customFirmwareRequired")}</p>
                    )}
                  </div>
                ))}

                <Separator />

                {(
                  Object.entries(GCODE_MACRO_HOOK_FIELDS) as Array<
                    [keyof GcodeMacros, { label: string; description: string }]
                  >
                ).map(([key, { label, description }]) => (
                  <div key={key} className="grid gap-2">
                    <Label htmlFor={`macro-${key}`}>{translateKey(t, label)}</Label>
                    <p className="text-sm text-muted-foreground">{translateKey(t, description)}</p>
                    <Textarea
                      id={`macro-${key}`}
                      rows={3}
                      className="font-mono"
                      value={formState.gcodeMacros[key]}
                      onChange={(event) => setMacro(key, event.target.value)}
                    />
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="penLift" className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="pen-lift-kind">{t("machine.dialog.penLift.kind")}</Label>
                  <Select
                    value={formState.penLift.kind}
                    onValueChange={(value) =>
                      setFormState((prev) => ({
                        ...prev,
                        penLift: { ...prev.penLift, kind: value as PenLiftKind },
                      }))
                    }
                  >
                    <SelectTrigger id="pen-lift-kind" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {penLifts.map((value) => (
                        <SelectItem key={value} value={value}>
                          {getPenLiftLabel(t, value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {formState.penLift.kind === "z-axis" && (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="z-down">{t("machine.dialog.penLift.zDown")}</Label>
                      <Input
                        id="z-down"
                        type="number"
                        value={formState.penLift.zDownMm}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            penLift: { ...prev.penLift, zDownMm: Number(event.target.value) },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="z-up">{t("machine.dialog.penLift.zUp")}</Label>
                      <Input
                        id="z-up"
                        type="number"
                        value={formState.penLift.zUpMm}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            penLift: { ...prev.penLift, zUpMm: Number(event.target.value) },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="z-offset">{t("machine.dialog.penLift.zOffset")}</Label>
                      <Input
                        id="z-offset"
                        type="number"
                        value={formState.penLift.zOffsetMm}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            penLift: { ...prev.penLift, zOffsetMm: Number(event.target.value) },
                          }))
                        }
                      />
                    </div>
                  </>
                )}

                {formState.penLift.kind === "servo" && (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="servo-pin">{t("machine.dialog.penLift.servoPin")}</Label>
                      <Input
                        id="servo-pin"
                        type="number"
                        value={formState.penLift.servoPin}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            penLift: { ...prev.penLift, servoPin: Number(event.target.value) },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="servo-down-angle">{t("machine.dialog.penLift.servoDownAngle")}</Label>
                      <Input
                        id="servo-down-angle"
                        type="number"
                        value={formState.penLift.servoDownAngle}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            penLift: { ...prev.penLift, servoDownAngle: Number(event.target.value) },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="servo-up-angle">{t("machine.dialog.penLift.servoUpAngle")}</Label>
                      <Input
                        id="servo-up-angle"
                        type="number"
                        value={formState.penLift.servoUpAngle}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            penLift: { ...prev.penLift, servoUpAngle: Number(event.target.value) },
                          }))
                        }
                      />
                    </div>
                  </>
                )}

                {formState.penLift.kind === "custom" && (
                  <p className="text-sm text-muted-foreground">
                    {t("machine.dialog.penLift.customNote")}
                  </p>
                )}
              </TabsContent>

              <TabsContent value="pen" className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="nib-size">{t("machine.dialog.pen.nibSize")}</Label>
                  <Input
                    id="nib-size"
                    type="number"
                    min={0}
                    step={0.1}
                    value={formState.pen.nibSizeMm}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        pen: { ...prev.pen, nibSizeMm: Number(event.target.value) },
                      }))
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="output" className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="flatten-tolerance">{t("machine.dialog.output.flattenTolerance")}</Label>
                  <Input
                    id="flatten-tolerance"
                    type="number"
                    min={0}
                    step={0.01}
                    value={formState.flattenToleranceMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, flattenToleranceMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="gcode-precision">{t("machine.dialog.output.gcodeCoordPrecision")}</Label>
                  <Input
                    id="gcode-precision"
                    type="number"
                    min={0}
                    value={formState.gcodeCoordPrecision}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, gcodeCoordPrecision: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="default-text">{t("machine.dialog.output.defaultText")}</Label>
                  <Input
                    id="default-text"
                    value={formState.defaultText}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, defaultText: event.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="default-font-size">{t("machine.dialog.output.defaultFontSizeMm")}</Label>
                  <Input
                    id="default-font-size"
                    type="number"
                    min={1}
                    value={formState.defaultFontSizeMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, defaultFontSizeMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="clone-offset">{t("machine.dialog.output.cloneOffsetMm")}</Label>
                  <Input
                    id="clone-offset"
                    type="number"
                    min={0}
                    step={0.1}
                    value={formState.cloneOffsetMm}
                    onChange={(event) =>
                      setFormState((prev) => ({ ...prev, cloneOffsetMm: Number(event.target.value) }))
                    }
                  />
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <Switch
                    id="embed-thumbnail"
                    checked={formState.embedThumbnail}
                    onCheckedChange={(checked) =>
                      setFormState((prev) => ({ ...prev, embedThumbnail: checked }))
                    }
                  />
                  <Label htmlFor="embed-thumbnail">{t("machine.dialog.output.embedThumbnail")}</Label>
                </div>
                <p className="text-sm text-muted-foreground">{t("machine.dialog.output.thumbnailHelp")}</p>
                {formState.embedThumbnail && (
                  <div className="grid gap-2">
                    <Label htmlFor="thumbnail-size">{t("machine.dialog.output.thumbnailSizePx")}</Label>
                    <Input
                      id="thumbnail-size"
                      type="number"
                      min={16}
                      max={1024}
                      value={formState.thumbnailSizePx}
                      onChange={(event) =>
                        setFormState((prev) => ({ ...prev, thumbnailSizePx: Number(event.target.value) }))
                      }
                    />
                  </div>
                )}
              </TabsContent>
            </div>
          </Tabs>
          <DialogFooter>
            <Button type="submit">{t("common.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
