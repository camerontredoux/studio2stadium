import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPopup,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useNavigate } from "@tanstack/react-router";
import { Settings2Icon } from "lucide-react";
import { Filters } from "./filters";
import type { EventFilterParam } from "./types";

/**
 * The Filters button and sheet. With `params`, the sheet shows only those
 * filters and Clear Filters resets only them, leaving the rest of the URL
 * alone.
 */
export function EventsFilterSheet({
  params,
  description = "Filter events by school, type, location, and date",
}: {
  params?: EventFilterParam[];
  description?: string;
}) {
  const navigate = useNavigate({ from: "/events/" });

  const clearFilters = () => {
    if (!params) {
      navigate({ to: "/events" });
      return;
    }

    navigate({
      search: (prev) => {
        const next = { ...prev };
        for (const param of params) delete next[param];
        return next;
      },
    });
  };

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <Settings2Icon /> Filters
      </SheetTrigger>
      <SheetPopup variant="inset">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <SheetContent>
          <Filters params={params} />
        </SheetContent>
        <SheetFooter>
          <SheetClose render={<Button variant="ghost" />}>Finish</SheetClose>
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="destructive" />}>
              Clear Filters
            </AlertDialogTrigger>
            <AlertDialogPopup>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear Filters</AlertDialogTitle>
                <AlertDialogDescription>
                  Your filters will be reset to the default values.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose render={<Button variant="ghost" />}>
                  Cancel
                </AlertDialogClose>
                <AlertDialogClose
                  render={
                    <Button variant="destructive" onClick={clearFilters} />
                  }
                >
                  Clear Filters
                </AlertDialogClose>
              </AlertDialogFooter>
            </AlertDialogPopup>
          </AlertDialog>
        </SheetFooter>
      </SheetPopup>
    </Sheet>
  );
}
