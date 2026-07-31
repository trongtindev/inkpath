import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ImagePlus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMachineSettings } from "@/lib/machine/store";
import { useOverlayStore, usePageSetupUiStore } from "@/lib/overlay/store";
import { readImageFile } from "@/generated/commands";
import type { OverlayImage } from "@/lib/overlay/types";

export function PageSetupDialog() {
  const { t } = useTranslation();
  const isOpen = usePageSetupUiStore((s) => s.isPageSetupDialogOpen);
  const closeDialog = usePageSetupUiStore((s) => s.closePageSetupDialog);
  const images = useOverlayStore((s) => s.images);
  const addImage = useOverlayStore((s) => s.addImage);
  const updateImage = useOverlayStore((s) => s.updateImage);
  const deleteImage = useOverlayStore((s) => s.deleteImage);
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
        widthMm = bedWidthMm * 0.8;
        heightMm = widthMm / aspect;
      } else {
        heightMm = bedHeightMm * 0.8;
        widthMm = heightMm * aspect;
      }

      const overlay: OverlayImage = {
        id: crypto.randomUUID(),
        xMm: (bedWidthMm - widthMm) / 2,
        yMm: (bedHeightMm - heightMm) / 2,
        widthMm,
        heightMm,
        opacity: 0.5,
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
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("pageSetup.dialog.title")}</DialogTitle>
          <DialogDescription>{t("pageSetup.dialog.description")}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="overlay">
          <TabsList>
            <TabsTrigger value="overlay">{t("pageSetup.dialog.tabs.overlay")}</TabsTrigger>
          </TabsList>

          <TabsContent value="overlay" className="grid gap-4 py-4">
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
                  <div key={img.id} className="grid gap-2 rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {t("pageSetup.overlay.imageLabel", { index: i + 1 })}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => deleteImage(img.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`overlay-w-${img.id}`} className="text-xs text-muted-foreground">
                          {t("pageSetup.overlay.width")}
                        </Label>
                        <Input
                          id={`overlay-w-${img.id}`}
                          type="number"
                          min={1}
                          value={Math.round(img.widthMm * 100) / 100}
                          onChange={(e) =>
                            updateImage(img.id, { widthMm: Number(e.target.value) })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`overlay-h-${img.id}`} className="text-xs text-muted-foreground">
                          {t("pageSetup.overlay.height")}
                        </Label>
                        <Input
                          id={`overlay-h-${img.id}`}
                          type="number"
                          min={1}
                          value={Math.round(img.heightMm * 100) / 100}
                          onChange={(e) =>
                            updateImage(img.id, { heightMm: Number(e.target.value) })
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Label htmlFor={`overlay-opacity-${img.id}`} className="text-xs text-muted-foreground shrink-0">
                        {t("pageSetup.overlay.opacity")}
                      </Label>
                      <Slider
                        id={`overlay-opacity-${img.id}`}
                        min={0}
                        max={1}
                        step={0.05}
                        value={[img.opacity]}
                        onValueChange={([v]) => updateImage(img.id, { opacity: v })}
                        className="flex-1"
                      />
                      <span className="text-xs text-muted-foreground w-8 text-right">
                        {Math.round(img.opacity * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
