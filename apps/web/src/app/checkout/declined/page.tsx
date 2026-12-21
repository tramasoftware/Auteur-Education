import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutFeature, CheckoutScreen } from "@/features/checkout";
import { requireRegistered } from "@/lib/auth/require-registered";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment declined · Auteur Education",
  description: "The payment was declined. You can try again.",
};

export default async function CheckoutDeclinedPage() {
  await requireRegistered();
  return (
    <Suspense fallback={null}>
      <CheckoutScreen title="Payment declined">
        <CheckoutFeature declined />
      </CheckoutScreen>
    </Suspense>
  );
}
