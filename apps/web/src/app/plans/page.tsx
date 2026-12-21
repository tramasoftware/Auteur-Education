import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutFeature, CheckoutScreen } from "@/features/checkout";

export const metadata: Metadata = {
  title: "Unlock your course · Auteur Education",
  description: "Pay once for a single course or a pack of three. VAT included.",
};

export default function Plans() {
  return (
    <Suspense fallback={null}>
      <CheckoutScreen title="Unlock course">
        <CheckoutFeature />
      </CheckoutScreen>
    </Suspense>
  );
}
