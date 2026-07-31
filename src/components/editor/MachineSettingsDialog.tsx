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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { translateKey } from "@/lib/i18n";
import { setMachineSettings, useMachineSettings, useMachineSettingsUiStore } from "@/lib/machine/store";
import { getFirmwareLabel, getOriginCornerLabel, useMachineOptions } from "@/lib/machine/options";
import { GCODE_MACRO_HOOK_FIELDS, GCODE_PEN_COMMAND_FIELDS } from "@/lib/machine/gcodeMacroFields";
import type { Firmware, GcodeMacros, MachineSettings, OriginCorner } from "@/lib/machine/types";

export function MachineSettingsDialog() {
  const { t } = useTranslation();
  const isOpen = useMachineSettingsUiStore((state) => state.isSettingsDialogOpen);
  const closeDialog = useMachineSettingsUiStore((state) => state.closeSettingsDialog);
  const settings = useMachineSettings();
  const { originCorners, firmwares } = useMachineOptions();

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
