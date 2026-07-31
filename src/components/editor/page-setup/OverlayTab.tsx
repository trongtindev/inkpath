import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMachineSettings } from "@/lib/machine/store";
import { useOverlayStore } from "@/lib/overlay/store";
import { readImageFile } from "@/generated/commands";
import { OVERLAY_DEFAULT_OPACITY, OVERLAY_FIT_RATIO } from "@/lib/editor/canvas-constants";
import type { OverlayImage } from "@/lib/overlay/types";
import { OverlayImageCard } from "./OverlayImageCard";

export function OverlayTab() {
  const { t } = useTranslation();
  const images = useOverlayStore((s) => s.images);
  const addImage = useOverlayStore((s) => s.addImage);
  const { bedWidthMm, bedHeightMm } = useMachineSettings();

  const [isLoadingImage, setIsLoadingImage] = useState(false);

  async function handleAddImage() {
    setIsLoadingImage(true);
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const selected = await open({
        filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "bmp", "webp", "svg"] }],
      });
      if (!selected || Array.isArray(selected)) return;

      const dataUrl = await readImageFile({ path: selected });

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = dataUrl;
      });

      const aspect = img.naturalWidth / img.naturalHeight || 1;
      const bedAspect = bedWidthMm / bedHeightMm;
      let widthMm: number;
      let heightMm: number;
      if (aspect > bedAspect) {
        widthMm = bedWidthMm * OVERLAY_FIT_RATIO;
        heightMm = widthMm / aspect;
      } else {
        heightMm = bedHeightMm * OVERLAY_FIT_RATIO;
        widthMm = heightMm * aspect;
      }

      const overlay: OverlayImage = {
        id: crypto.randomUUID(),
        xMm: (bedWidthMm - widthMm) / 2,
        yMm: (bedHeightMm - heightMm) / 2,
        widthMm,
        heightMm,
        opacity: OVERLAY_DEFAULT_OPACITY,
        srcUrl: dataUrl,
      };
      addImage(overlay);
    } catch (error) {
      console.error("Failed to add overlay image", error);
    } finally {
      setIsLoadingImage(false);
    }
  }

  return (
    <div className="grid gap-4 py-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => void handleAddImage()}
        disabled={isLoadingImage}
      >
        <ImagePlus className="size-4" />
        {t("pageSetup.overlay.addImage")}
      </Button>

      {images.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("pageSetup.overlay.empty")}
        </p>
      ) : (
        <div className="grid gap-4">
          {images.map((img, i) => (
            <OverlayImageCard key={img.id} image={img} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
