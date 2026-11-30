import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import {
  type ComponentProps,
  createContext,
  type SyntheticEvent,
  use,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/components/utils/cn";

type ImageStatus = "loading" | "loaded" | "error";

const AvatarStatusContext = createContext<{
  status: ImageStatus;
  setStatus: (status: ImageStatus) => void;
}>({ status: "error", setStatus: () => {} });

function Avatar({ className, children, ...props }: AvatarPrimitive.Root.Props) {
  const [status, setStatus] = useState<ImageStatus>("error");

  return (
    <AvatarPrimitive.Root
      className={cn(
        "bg-background relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full align-middle text-xs font-medium select-none",
        className,
      )}
      data-slot="avatar"
      {...props}
    >
      <AvatarStatusContext value={{ status, setStatus }}>
        {children}
      </AvatarStatusContext>
    </AvatarPrimitive.Root>
  );
}

// Base UI's AvatarPrimitive.Image preloads its src with `new Image()`, which
// ignores `loading="lazy"`, so a plain <img> sits over the fallback instead.
function AvatarImage({
  className,
  src,
  onLoad,
  onError,
  ...props
}: ComponentProps<"img">) {
  const ref = useRef<HTMLImageElement>(null);
  const [failedSrc, setFailedSrc] = useState<string>();
  const { status, setStatus } = use(AvatarStatusContext);

  useLayoutEffect(() => {
    if (!src) return;
    const image = ref.current;
    setStatus(image?.complete && image.naturalWidth > 0 ? "loaded" : "loading");
    return () => setStatus("error");
  }, [src, setStatus]);

  if (!src || failedSrc === src) return null;

  return (
    <img
      ref={ref}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      data-slot="avatar-image"
      {...props}
      onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
        setStatus("loaded");
        onLoad?.(event);
      }}
      onError={(event: SyntheticEvent<HTMLImageElement>) => {
        setFailedSrc(src);
        setStatus("error");
        onError?.(event);
      }}
      className={cn(
        "absolute inset-0 size-full object-cover",
        status !== "loaded" && "opacity-0",
        className,
      )}
    />
  );
}

function AvatarFallback({ className, ...props }: ComponentProps<"span">) {
  const { status } = use(AvatarStatusContext);
  if (status === "loaded") return null;

  return (
    <span
      className={cn(
        "bg-muted flex size-full items-center justify-center",
        className,
      )}
      data-slot="avatar-fallback"
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarImage };
