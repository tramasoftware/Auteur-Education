"use client";

import type { ReactNode } from "react";

import { CourseSetupFrame } from "@/features/course-setup/CourseSetupFrame";

import "./course-outline.css";
import { ReaderAccountChip } from "./ReaderAccountChip";

export function CourseOutlineScreen({ children }: { children: ReactNode }) {
  return (
    <CourseSetupFrame
      title={<ReaderAccountChip />}
      memberHome
      backHref="/my-courses"
      backLabel="My courses"
      backAriaLabel="Back to My courses"
      mainClassName="cur"
      screenClassName="course-outline-screen"
      showFooter
      mobileNav="courses"
    >
      {children}
    </CourseSetupFrame>
  );
}
