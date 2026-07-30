import { useEffect, useState, type FormEvent } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setMachineSettings, useMachineSettings, useMachineSettingsUiStore } from "@/lib/machine/store";
import type { Firmware, OriginCorner } from "@/lib/machine/types";

const ORIGIN_CORNER_OPTIONS: { value: OriginCorner; label: string }[] = [
  { value: "back-left", label: "Back-left" },
  { value: "back-right", label: "Back-right" },
  { value: "front-left", label: "Front-left" },
  { value: "front-right", label: "Front-right" },
];

const FIRMWARE_OPTIONS: { value: Firmware; label: string }[] = [
  { value: "grbl", label: "Grbl" },
  { value: "klipper", label: "Klipper" },
  { value: "marlin", label: "Marlin" },
  { value: "custom", label: "Custom" },
];

export function MachineSettingsDialog() {
  const isOpen = useMachineSettingsUiStore((state) => state.isSettingsDialogOpen);
  const closeDialog = useMachineSettingsUiStore((state) => state.closeSettingsDialog);
  const settings = useMachineSettings();

  const [bedWidthMm, setBedWidthMm] = useState(settings.bedWidthMm);
  const [bedHeightMm, setBedHeightMm] = useState(settings.bedHeightMm);
  const [originCorner, setOriginCorner] = useState<OriginCorner>(settings.originCorner);
  const [originOffsetXMm, setOriginOffsetXMm] = useState(settings.originOffsetXMm);
  const [originOffsetYMm, setOriginOffsetYMm] = useState(settings.originOffsetYMm);
  const [firmware, setFirmware] = useState<Firmware>(settings.firmware);

  useEffect(() => {
    if (isOpen) {
      setBedWidthMm(settings.bedWidthMm);
      setBedHeightMm(settings.bedHeightMm);
      setOriginCorner(settings.originCorner);
      setOriginOffsetXMm(settings.originOffsetXMm);
      setOriginOffsetYMm(settings.originOffsetYMm);
      setFirmware(settings.firmware);
    }
  }, [
    isOpen,
    settings.bedWidthMm,
    settings.bedHeightMm,
    settings.originCorner,
    settings.originOffsetXMm,
    settings.originOffsetYMm,
    settings.firmware,
  ]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMachineSettings({ bedWidthMm, bedHeightMm, originCorner, originOffsetXMm, originOffsetYMm, firmware });
    closeDialog();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Machine settings</DialogTitle>
            <DialogDescription>Set the plotter's physical bed size in millimeters.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="bed-width">Bed width (mm)</Label>
              <Input
                id="bed-width"
                type="number"
                min={1}
                value={bedWidthMm}
                onChange={(event) => setBedWidthMm(Number(event.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bed-height">Bed height (mm)</Label>
              <Input
                id="bed-height"
                type="number"
                min={1}
                value={bedHeightMm}
                onChange={(event) => setBedHeightMm(Number(event.target.value))}
              />
            </div>
            <div className="col-span-2 grid gap-2">
              <Label htmlFor="origin-corner">Origin corner</Label>
              <Select value={originCorner} onValueChange={(value) => setOriginCorner(value as OriginCorner)}>
                <SelectTrigger id="origin-corner" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ORIGIN_CORNER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="origin-offset-x">Origin offset X (mm)</Label>
              <Input
                id="origin-offset-x"
                type="number"
                value={originOffsetXMm}
                onChange={(event) => setOriginOffsetXMm(Number(event.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="origin-offset-y">Origin offset Y (mm)</Label>
              <Input
                id="origin-offset-y"
                type="number"
                value={originOffsetYMm}
                onChange={(event) => setOriginOffsetYMm(Number(event.target.value))}
              />
            </div>
            <p className="col-span-2 text-sm text-muted-foreground">
              Distance from the origin corner to the plotter's actual zero position, inward along
              each axis. Use a negative value (or one past the bed edge) if the plotter's zero
              sits outside the bed within a larger travel area.
            </p>
            <div className="col-span-2 grid gap-2">
              <Label htmlFor="firmware">Firmware</Label>
              <Select value={firmware} onValueChange={(value) => setFirmware(value as Firmware)}>
                <SelectTrigger id="firmware" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIRMWARE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
