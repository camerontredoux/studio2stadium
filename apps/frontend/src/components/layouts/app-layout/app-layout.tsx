import { useHideOnScroll } from "@/components/hooks/use-hide-on-scroll";
import { useIsMobile } from "@/components/hooks/use-mobile";
import { useMatch } from "@tanstack/react-router";
import { useRef, type ReactNode } from "react";
import { Navbar } from "./navbar/navbar";
import { Topbar } from "./topbar/topbar";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const isMobile = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const { hidden, reveal } = useHideOnScroll(isMobile, rootRef);
  const isCheckout = useMatch({
    from: "/_app/(routes)/checkout",
    shouldThrow: false,
  });

  return (
    <div
      ref={rootRef}
      className="min-h-svh"
      data-header-hidden={hidden || undefined}
    >
      <Topbar hidden={hidden} onFocus={reveal} />
      <div className="mx-auto flex max-w-2xl pt-12 lg:max-w-5xl xl:max-w-7xl">
        {!isCheckout && <Navbar hidden={hidden} onFocus={reveal} />}
        <main className="min-w-0 flex-1 p-2 lg:p-4">{children}</main>
      </div>
    </div>
  );
}
