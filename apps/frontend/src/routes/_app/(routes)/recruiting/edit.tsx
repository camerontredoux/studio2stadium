import { CommonRecruitGuard } from "@/features/recruiting/components/common-recruit-guard";
import { EditPage } from "@/features/recruiting/components/edit/edit-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/(routes)/recruiting/edit")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <CommonRecruitGuard>
      <EditPage />
    </CommonRecruitGuard>
  );
}
