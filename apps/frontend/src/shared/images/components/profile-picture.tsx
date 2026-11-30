import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function ProfilePicture({
  avatar,
  fallback,
}: {
  avatar: string | null;
  fallback: string;
}) {
  return (
    <Avatar className="bg-background z-20 sm:left-4 size-20 rounded-full border object-cover shadow-xs sm:absolute sm:top-28 sm:size-24">
      <AvatarImage
        src={avatar || undefined}
        alt="Profile picture"
        className="size-full object-cover"
      />
      <AvatarFallback className="text-primary flex items-center justify-center text-lg">
        {fallback}
      </AvatarFallback>
    </Avatar>
  );
}
