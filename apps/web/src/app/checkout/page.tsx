import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutFeature, CheckoutScreen } from "@/features/checkout";
import { requireRegistered } from "@/lib/auth/require-registered";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unlock your course · Auteur Education",
  description: "Pay once for a single course or a pack of three.",
};

export default async function CheckoutPage() {
  await requireRegistered();
  return (
    <Suspense fallback={null}>
      <CheckoutScreen title="Unlock course">
        <CheckoutFeature />
      </CheckoutScreen>
    </Suspense>
  );
}
