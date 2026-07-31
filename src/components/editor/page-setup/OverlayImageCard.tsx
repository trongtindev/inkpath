import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useOverlayStore } from "@/lib/overlay/store";
import type { OverlayImage } from "@/lib/overlay/types";

interface OverlayImageCardProps {
  image: OverlayImage;
  index: number;
}

export function OverlayImageCard({ image, index }: OverlayImageCardProps) {
  const { t } = useTranslation();
  const updateImage = useOverlayStore((s) => s.updateImage);
  const deleteImage = useOverlayStore((s) => s.deleteImage);

  return (
    <div className="grid gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">
          {t("pageSetup.overlay.imageLabel", { index: index + 1 })}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => deleteImage(image.id)}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`overlay-w-${image.id}`} className="text-xs text-muted-foreground">
            {t("pageSetup.overlay.width")}
          </Label>
          <Input
            id={`overlay-w-${image.id}`}
            type="number"
            min={1}
            value={Math.round(image.widthMm * 100) / 100}
            onChange={(e) =>
              updateImage(image.id, { widthMm: Number(e.target.value) })
            }
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`overlay-h-${image.id}`} className="text-xs text-muted-foreground">
            {t("pageSetup.overlay.height")}
          </Label>
          <Input
            id={`overlay-h-${image.id}`}
            type="number"
            min={1}
            value={Math.round(image.heightMm * 100) / 100}
            onChange={(e) =>
              updateImage(image.id, { heightMm: Number(e.target.value) })
            }
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor={`overlay-opacity-${image.id}`} className="text-xs text-muted-foreground shrink-0">
          {t("pageSetup.overlay.opacity")}
        </Label>
        <Slider
          id={`overlay-opacity-${image.id}`}
          min={0}
          max={1}
          step={0.05}
          value={[image.opacity]}
          onValueChange={([v]) => updateImage(image.id, { opacity: v })}
          className="flex-1"
        />
        <span className="text-xs text-muted-foreground w-8 text-right">
          {Math.round(image.opacity * 100)}%
        </span>
      </div>
    </div>
  );
}
