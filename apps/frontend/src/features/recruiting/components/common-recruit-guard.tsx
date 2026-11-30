import { PremiumGuard } from "@/components/shared/premium-guard";
import type { ReactNode } from "react";

export function CommonRecruitGuard({ children }: { children: ReactNode }) {
  return (
    <PremiumGuard
      premium
      description="Common Recruit submissions need a Monthly, Season Pass, or Annual plan. Upgrade to unlock this page."
    >
      {children}
    </PremiumGuard>
  );
}
