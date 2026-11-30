import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogPanel,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import type { Image } from "../types";
import { ImageDelete } from "./image-delete";

export function ImageItem({
  image,
  showOwnerControls,
}: {
  image: Image;
  showOwnerControls: boolean;
}) {
  if (!image.mediaUrl || !image.thumbnail) {
    return null;
  }

  return (
    <Dialog>
      <DialogTrigger>
        <div className="bg-muted group relative aspect-square cursor-pointer overflow-hidden rounded-lg">
          <img
            src={image.thumbnail}
            alt={image.caption || "Gallery image"}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/50 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="max-w-7xl overflow-clip"
      >
        <DialogPanel className="h-full p-0">
          <FullImage
            mediaUrl={image.mediaUrl}
            thumbnail={image.thumbnail}
            alt={image.caption || "Gallery image"}
          />
        </DialogPanel>
        <DialogFooter>
          {showOwnerControls ? (
            <ImageDelete key={image.id} id={image.id} />
          ) : null}
          <DialogClose render={<Button variant="secondary">Close</Button>}>
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FullImage({
  mediaUrl,
  thumbnail,
  alt,
}: {
  mediaUrl: string;
  thumbnail: string;
  alt: string;
}) {
  const [isFullLoaded, setIsFullLoaded] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = mediaUrl;
    img.onload = () => setIsFullLoaded(true);
  }, [mediaUrl]);

  const src = isFullLoaded ? mediaUrl : thumbnail;

  return (
    <>
      <img
        src={src}
        alt={alt}
        className="absolute z-10 flex h-full w-full items-center justify-center object-contain"
      />
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover opacity-20 blur-md"
      />
    </>
  );
}
