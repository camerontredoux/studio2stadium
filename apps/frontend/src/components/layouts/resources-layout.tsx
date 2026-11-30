import { useSession } from "@/lib/session";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useSwipeable } from "react-swipeable";
import { Tabs, TabsList, TabsTab } from "../ui/tabs";

export function ResourcesLayout({ children }: { children: React.ReactNode }) {
  const session = useSession();

  const showLibrary = session.type === "dancer" || session.role === "admin";
  const isDancer = session.type === "dancer";
  const firstTab = showLibrary ? "/resources/library" : "/resources/favorites";
  // Dancers land on the Blog, so it comes first for them.
  const resourceTabs = isDancer
    ? (["/resources/blog", firstTab, "/resources/partners"] as const)
    : ([firstTab, "/resources/blog", "/resources/partners"] as const);

  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();

  const currentIndex = resourceTabs.indexOf(
    pathname as (typeof resourceTabs)[number],
  );

  function navigateTab(direction: "left" | "right") {
    const nextIndex =
      direction === "left" ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex >= 0 && nextIndex < resourceTabs.length) {
      navigate({ to: resourceTabs[nextIndex] });
    }
  }

  const handlers = useSwipeable({
    onSwipedLeft: () => navigateTab("left"),
    onSwipedRight: () => navigateTab("right"),
    preventScrollOnSwipe: true,
    trackTouch: true,
  });

  return (
    <Tabs className="mobile:pb-14" value={pathname}>
      <TabsList
        variant="underline"
        className="**:data-[slot=tab-indicator]:bg-brand bg-background top-header sticky z-50 -mt-2 w-full lg:-mt-4"
      >
        {resourceTabs.map((tab) => (
          <TabsTab
            key={tab}
            nativeButton={false}
            value={tab}
            className="text-brand data-active:text-brand max-sm:text-sm"
            render={<Link to={tab} />}
          >
            {TAB_LABELS[tab]}
          </TabsTab>
        ))}
      </TabsList>
      <div {...handlers} className="overflow-x-clip">
        {children}
      </div>
    </Tabs>
  );
}

const TAB_LABELS = {
  "/resources/library": "Tap In",
  "/resources/favorites": "Favorites",
  "/resources/blog": "Blog",
  "/resources/partners": "Partners",
} as const;
