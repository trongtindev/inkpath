import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePageSetup, setPageSetup } from "@/lib/page/store";
import { usePageOptions, getPageSizeLabel } from "@/lib/page/options";
import type { PageSize } from "@/lib/page/types";

export function PageTab() {
  const { t } = useTranslation();
  const pageSetup = usePageSetup();
  const pageOptions = usePageOptions();

  return (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="page-size">{t("pageSetup.size.label")}</Label>
        <Select
          value={pageSetup.pageSize}
          onValueChange={(v) =>
            setPageSetup({ ...pageSetup, pageSize: v as PageSize })
          }
        >
          <SelectTrigger id="page-size">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageOptions.map((opt) => (
              <SelectItem key={opt.size} value={opt.size}>
                {opt.size === "custom"
                  ? getPageSizeLabel(t, opt.size)
                  : `${getPageSizeLabel(t, opt.size)} (${opt.widthMm}×${opt.heightMm}mm)`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {pageSetup.pageSize === "custom" && (
        <div className="flex items-center gap-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor="page-custom-w" className="text-xs text-muted-foreground">
              {t("pageSetup.custom.width")}
            </Label>
            <Input
              id="page-custom-w"
              type="number"
              min={1}
              value={pageSetup.customWidthMm}
              onChange={(e) =>
                setPageSetup({
                  ...pageSetup,
                  customWidthMm: Number(e.target.value),
                })
              }
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="page-custom-h" className="text-xs text-muted-foreground">
              {t("pageSetup.custom.height")}
            </Label>
            <Input
              id="page-custom-h"
              type="number"
              min={1}
              value={pageSetup.customHeightMm}
              onChange={(e) =>
                setPageSetup({
                  ...pageSetup,
                  customHeightMm: Number(e.target.value),
                })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
