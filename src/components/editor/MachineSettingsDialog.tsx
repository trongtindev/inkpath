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
import { setMachineSettings, useMachineSettingsStore } from "@/lib/machine/store";
import type { OriginCorner } from "@/lib/machine/types";

const ORIGIN_CORNER_OPTIONS: { value: OriginCorner; label: string }[] = [
  { value: "back-left", label: "Back-left" },
  { value: "back-right", label: "Back-right" },
  { value: "front-left", label: "Front-left" },
  { value: "front-right", label: "Front-right" },
];

export function MachineSettingsDialog() {
  const isOpen = useMachineSettingsStore((state) => state.isSettingsDialogOpen);
  const closeDialog = useMachineSettingsStore((state) => state.closeSettingsDialog);
  const settings = useMachineSettingsStore((state) => state.settings);

  const [bedWidthMm, setBedWidthMm] = useState(settings.bedWidthMm);
  const [bedHeightMm, setBedHeightMm] = useState(settings.bedHeightMm);
  const [originCorner, setOriginCorner] = useState<OriginCorner>(settings.originCorner);

  useEffect(() => {
    if (isOpen) {
      setBedWidthMm(settings.bedWidthMm);
      setBedHeightMm(settings.bedHeightMm);
      setOriginCorner(settings.originCorner);
    }
  }, [isOpen, settings.bedWidthMm, settings.bedHeightMm, settings.originCorner]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMachineSettings({ bedWidthMm, bedHeightMm, originCorner });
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
          </div>
          <DialogFooter>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
