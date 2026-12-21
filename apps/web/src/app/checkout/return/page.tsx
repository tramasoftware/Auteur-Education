import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutReturnFeature, CheckoutScreen } from "@/features/checkout";
import { requireRegistered } from "@/lib/auth/require-registered";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirming payment · Auteur Education",
  description: "Credits are added only after the payment is recorded.",
};

export default async function CheckoutReturnPage() {
  await requireRegistered();
  return (
    <Suspense fallback={null}>
      <CheckoutScreen title="Unlock course">
        <CheckoutReturnFeature />
      </CheckoutScreen>
    </Suspense>
  );
}
