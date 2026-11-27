"use client";

import Composition from "@/features/programs/components/plan/ssp/Composition";
import BackNavigation from "@/components/BackNavigation";

export default function SSPCompositionPage() {
  return (
    <div className="space-y-4">
      <BackNavigation />
      <Composition />
    </div>
  );
}