import type { Metadata } from "next";

import { PlansPage } from "@/features/landing/PlansPage";

export const metadata: Metadata = {
  title: "Plans · Auteur Education",
  description: "US$11.99 per course or US$25.99/month. Prices in USD, including VAT.",
};

export default function Plans() {
  return <PlansPage />;
}
