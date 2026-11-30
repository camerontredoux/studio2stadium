import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { toastManager } from "@/components/ui/toast-manager";
import { useQuery } from "@tanstack/react-query";
import { ChevronsUpDownIcon, SearchIcon, SendIcon } from "lucide-react";
import { type ReactElement, useCallback, useMemo, useState } from "react";
import { recruitingQueries } from "../../api/queries";
import { useSendSpotlight } from "../../api/mutations";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatPrice({
  amount,
  currency,
}: {
  amount: number;
  currency: string;
}) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

type Program = { name: string; avatar: string | null };

// Base UI's AvatarImage preloads its src with `new Image()`, which ignores
// `loading="lazy"`, so a plain <img> sits over the initials instead.
function ProgramAvatar({ name, avatar }: Program) {
  return (
    <Avatar className="relative size-5 text-[0.5rem]">
      <AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
      {avatar && (
        <img
          src={avatar}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </Avatar>
  );
}

function ProgramLabel({ program }: { program: Program | undefined }) {
  if (!program) return null;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <ProgramAvatar {...program} />
      <span className="truncate">{program.name}</span>
    </span>
  );
}

export function SendSpotlightDialog({ trigger }: { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [schoolId, setSchoolId] = useState<string | null>(null);

  const { data: schools } = useQuery({
    ...recruitingQueries.programs(),
    enabled: open,
  });
  const { data: price } = useQuery({
    ...recruitingQueries.spotlightPrice(),
    enabled: open,
  });
  const { mutate, isPending, isSuccess } = useSendSpotlight();
  const redirecting = isPending || isSuccess;

  // Base UI's Combobox feeds `items` and `programName` into memos that back
  // layout effects; a fresh array/function each render re-runs those effects
  // (setState → re-render → loop). Keep both stable, keyed on the query data.
  const programsById = useMemo(
    () => new Map((schools ?? []).map((s) => [s.id, s])),
    [schools],
  );
  const programIds = useMemo(() => [...programsById.keys()], [programsById]);
  const labelForId = useCallback(
    (id: string) => programsById.get(id)?.name ?? "",
    [programsById],
  );

  const handleSend = () => {
    if (!schoolId) return;
    mutate(
      { body: { schoolId } },
      {
        onSuccess: ({ url }) => {
          window.location.assign(url);
        },
        onError: (error) => {
          // The backend blocks a repeat send to the same program within the
          // 30-day cooldown and returns the date they're eligible again.
          const nextEligibleAt = (
            error as { meta?: { nextEligibleAt?: string } }
          )?.meta?.nextEligibleAt;
          toastManager.add({
            title: "Couldn't send spotlight",
            description: nextEligibleAt
              ? `You can spotlight this program again on ${formatDate(nextEligibleAt)}.`
              : (error?.message ?? "Please try again."),
            type: "error",
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send a Spotlight</DialogTitle>
          <DialogDescription>
            Feature your profile in a program's Dancer Spotlights rotation for 7
            days.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <Field name="school">
            <FieldLabel>Program</FieldLabel>
            {programIds.length === 0 ? (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <Spinner /> Loading programs…
              </p>
            ) : (
              <Combobox
                value={schoolId}
                onValueChange={(id) => setSchoolId(id)}
                items={programIds}
                itemToStringLabel={labelForId}
                autoHighlight
              >
                <ComboboxTrigger
                  render={
                    <Button
                      className="w-full justify-between font-normal"
                      variant="outline"
                    />
                  }
                >
                  <ComboboxValue>
                    {(id: string | null) =>
                      id ? (
                        <ProgramLabel program={programsById.get(id)} />
                      ) : (
                        "Choose a program"
                      )
                    }
                  </ComboboxValue>
                  <ChevronsUpDownIcon className="-me-1!" />
                </ComboboxTrigger>
                <ComboboxPopup aria-label="Choose a program">
                  <div className="border-b p-2">
                    <ComboboxInput
                      size="sm"
                      className="rounded-md before:rounded-[calc(var(--radius-md)-1px)]"
                      placeholder="Search programs…"
                      showTrigger={false}
                      startAddon={<SearchIcon />}
                    />
                  </div>
                  <ComboboxEmpty>No programs found.</ComboboxEmpty>
                  <ComboboxList>
                    {(id: string) => (
                      <ComboboxItem key={id} value={id}>
                        <ProgramLabel program={programsById.get(id)} />
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxPopup>
              </Combobox>
            )}
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>
            Cancel
          </DialogClose>
          <Button
            onClick={handleSend}
            disabled={!schoolId || redirecting}
            className="gap-2"
          >
            {redirecting ? <Spinner /> : <SendIcon className="size-4" />}
            {price
              ? `Send a Spotlight for ${formatPrice(price)}`
              : "Send a Spotlight"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
