import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SampleCourseOverview } from "@/features/landing/examples/SampleCourseOverview";
import {
  SampleModuleDesk,
  type SamplePane,
} from "@/features/landing/examples/SampleModuleDesk";
import {
  findSampleCourse,
  findSampleLesson,
  findSampleModule,
  sampleCourses,
  type SampleCourse,
  type SampleLesson,
  type SampleModule,
} from "@/features/landing/examples/sample-courses";
import { hasRegisteredSession } from "@/lib/auth/registered-session";

type SamplePageProps = {
  params: Promise<{ slug: string; segments?: string[] }>;
};

type SampleView =
  | { kind: "overview" }
  | { kind: "module"; module: SampleModule; pane: SamplePane; lesson?: SampleLesson };

function viewFor(course: SampleCourse, segments: string[]): SampleView | null {
  if (segments.length === 0) {
    return { kind: "overview" };
  }
  if (segments[0] !== "modules" || !segments[1]) {
    return null;
  }
  const sampleModule = findSampleModule(course, segments[1]);
  if (!sampleModule) {
    return null;
  }
  if (segments.length === 2) {
    return { kind: "module", module: sampleModule, pane: "overview" };
  }
  if (segments.length === 3) {
    if (segments[2] === "synthesis" || segments[2] === "sources") {
      return { kind: "module", module: sampleModule, pane: segments[2] };
    }
    if (segments[2] === "knowledge-check") {
      return { kind: "module", module: sampleModule, pane: "quiz" };
    }
    return null;
  }
  if (segments.length === 4 && segments[2] === "lessons") {
    const lesson = findSampleLesson(sampleModule, segments[3] ?? "");
    if (!lesson) {
      return null;
    }
    return { kind: "module", module: sampleModule, pane: "lesson", lesson };
  }
  return null;
}

export function generateStaticParams() {
  return sampleCourses.flatMap((course) => {
    const pages: { slug: string; segments: string[] }[] = [{ slug: course.slug, segments: [] }];
    for (const sampleModule of course.modules) {
      const stem = ["modules", sampleModule.slug];
      pages.push({ slug: course.slug, segments: stem });
      pages.push({ slug: course.slug, segments: [...stem, "synthesis"] });
      pages.push({ slug: course.slug, segments: [...stem, "sources"] });
      pages.push({ slug: course.slug, segments: [...stem, "knowledge-check"] });
      for (const lesson of sampleModule.lessons) {
        pages.push({ slug: course.slug, segments: [...stem, "lessons", lesson.slug] });
      }
    }
    return pages;
  });
}

export const dynamicParams = false;

export async function generateMetadata({ params }: SamplePageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = findSampleCourse(slug);
  if (!course) {
    return { title: "Auteur Education" };
  }
  return { title: `${course.title} · Auteur Education` };
}

export default async function SampleCoursePage({ params }: SamplePageProps) {
  const { slug, segments = [] } = await params;
  const course = findSampleCourse(slug);
  if (!course) {
    notFound();
  }
  const view = viewFor(course, segments);
  if (!view) {
    notFound();
  }
  const signedIn = await hasRegisteredSession();
  if (view.kind === "overview") {
    return <SampleCourseOverview course={course} signedIn={signedIn} />;
  }
  return (
    <SampleModuleDesk
      course={course}
      module={view.module}
      pane={view.pane}
      lesson={view.lesson}
      signedIn={signedIn}
    />
  );
}
