"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";

import { CourseSetupFrame } from "@/features/course-setup/CourseSetupFrame";

import "./checkout.css";

type CheckoutScreenProps = {
  children: ReactNode;
  title: string;
};

export function CheckoutScreen({ children, title }: CheckoutScreenProps) {
  const params = useSearchParams();
  const requestId = params.get("request");
  const backHref = requestId
    ? `/proposals?request=${encodeURIComponent(requestId)}`
    : "/";
  return (
    <CourseSetupFrame
      title={title}
      memberHome
      backHref={backHref}
      backLabel={requestId ? "Back" : "Exit"}
      backAriaLabel={requestId ? "Back to learning paths" : "Exit checkout"}
      mainClassName="checkout-main"
      screenClassName="checkout-screen"
      showFooter
    >
      {children}
    </CourseSetupFrame>
  );
}
