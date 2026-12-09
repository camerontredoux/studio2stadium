import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function SavedToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Label className="text-muted-foreground">
      Attending
      <Switch checked={checked} onCheckedChange={onChange} />
    </Label>
  );
}
