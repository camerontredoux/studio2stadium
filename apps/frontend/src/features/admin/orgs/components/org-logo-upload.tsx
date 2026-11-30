import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toastManager } from "@/components/ui/toast-manager";
import { useRequestUpload } from "@/shared/images/api/mutations";
import { uploadToCloudflare } from "@/utils/upload-to-cloudflare";
import { ImageIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

export interface OrgLogoChange {
  /** The uploaded image key, or null to remove the logo. */
  key: string | null;
  preview: string | null;
}

interface OrgLogoUploadProps {
  preview: string | null;
  onChange: (change: OrgLogoChange) => void;
}

/** Uploads an Org logo as an image and hands back its key. */
export function OrgLogoUpload({ preview, onChange }: OrgLogoUploadProps) {
  const { mutateAsync: requestUpload } = useRequestUpload();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const { key, url } = await requestUpload({
        body: { contentType: file.type, type: "avatar" },
      });
      await uploadToCloudflare(url, file, setProgress);
      onChange({ key, preview: URL.createObjectURL(file) });
    } catch {
      toastManager.add({
        title: "Error",
        description: "Failed to upload logo",
        type: "error",
      });
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  if (preview) {
    return (
      <div className="relative w-fit">
        <img
          src={preview}
          alt="Logo preview"
          className="size-20 rounded-lg border object-contain"
        />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute -top-2 -right-2 size-6"
          aria-label="Remove logo"
          onClick={() => onChange({ key: null, preview: null })}
        >
          <XIcon className="size-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="border-input hover:border-primary/50 hover:bg-primary/5 flex h-20 w-48 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed transition-colors">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
          disabled={uploading}
        />
        <ImageIcon className="text-muted-foreground size-6" />
        <span className="text-muted-foreground text-sm">
          {uploading ? "Uploading..." : "Upload logo"}
        </span>
      </label>
      {uploading && <Progress value={progress} className="w-48" />}
    </div>
  );
}
