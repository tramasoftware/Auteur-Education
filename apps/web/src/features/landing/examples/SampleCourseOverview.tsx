"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";

import { CourseSetupFrame } from "@/features/course-setup/CourseSetupFrame";
import "@/features/course-reader/course-outline.css";

import { SampleMyCoursesLink } from "../SampleMyCoursesLink";
import {
  SAMPLE_COLLECTION_HREF,
  padIndex,
  sampleFolderLine,
  sampleLessonHref,
  sampleModuleHref,
  sampleQuizHref,
  sampleSourcesHref,
  sampleSynthesisHref,
  type SampleCourse,
  type SampleModule,
} from "./sample-courses";

function CourseSeal() {
  const ringId = `sample-seal-${useId().replace(/:/g, "")}`;
  return (
    <svg className="sello-g" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <path id={ringId} d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" />
      </defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1" />
      <text
        fontFamily="var(--font-ui), Inter, Arial, sans-serif"
        fontSize="8.2"
        fontWeight="600"
        letterSpacing="1.7"
        fill="currentColor"
      >
        <textPath href={`#${ringId}`} textLength="221" lengthAdjust="spacing">
          AUTEUR · EDUCATION · WRITTEN FOR YOU ·{" "}
        </textPath>
      </text>
      <text
        x="50"
        y="47"
        textAnchor="middle"
        fontFamily="var(--font-editorial), Georgia, serif"
        fontSize="12.5"
        fill="currentColor"
      >
        A course
      </text>
      <text
        x="50"
        y="61"
        textAnchor="middle"
        fontFamily="var(--font-editorial), Georgia, serif"
        fontSize="10.5"
        fill="currentColor"
      >
        by Auteur
      </text>
    </svg>
  );
}

function SeeMore({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={open ? "see-more is-open" : "see-more"}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>See more</span>
        <span className="plus" aria-hidden="true">
          {open ? "−" : "+"}
        </span>
      </button>
      {open ? <ol className="extras">{children}</ol> : null}
    </li>
  );
}

function ExtraLink({ href, title, meta }: { href: string; title: string; meta?: string }) {
  return (
    <li className="comp">
      <Link href={href}>
        <span className="k">—</span>
        <span className="t">{title}</span>
        {meta ? <span className="d">{meta}</span> : null}
      </Link>
    </li>
  );
}

function ModuleSection({ course, module }: { course: SampleCourse; module: SampleModule }) {
  const moduleHref = sampleModuleHref(course.slug, module.slug);
  return (
    <section className="cur-mod">
      <span className="n">{padIndex(module.index)}</span>
      <div>
        <h2>
          <span className="mod-t">{module.title}</span>
          <span className="est-m is-ready">Ready to read</span>
        </h2>
        <ol className="ren">
          {module.lessons.map((lesson) => (
            <li key={lesson.slug}>
              <Link
                href={
                  lesson.index === 1
                    ? moduleHref
                    : sampleLessonHref(course.slug, module.slug, lesson.slug)
                }
              >
                <span className="k">{padIndex(lesson.index)}</span>
                <span className="t">{lesson.title}</span>
                <span className="d">Ready</span>
              </Link>
            </li>
          ))}
          <SeeMore>
            <ExtraLink
              href={sampleSynthesisHref(course.slug, module.slug)}
              title="Module synthesis"
            />
            <ExtraLink
              href={sampleSourcesHref(course.slug, module.slug)}
              meta="1 source"
              title="Sources used in this module"
            />
            <ExtraLink
              href={sampleQuizHref(course.slug, module.slug)}
              meta="1 question"
              title="Knowledge Check"
            />
          </SeeMore>
        </ol>
      </div>
    </section>
  );
}

export function SampleCourseOverview({
  course,
  signedIn,
}: {
  course: SampleCourse;
  signedIn: boolean;
}) {
  const firstModule = course.modules[0];
  const firstLesson = firstModule?.lessons[0];
  const startHref =
    firstModule && firstLesson
      ? sampleLessonHref(course.slug, firstModule.slug, firstLesson.slug)
      : null;

  return (
    <CourseSetupFrame
      title={<SampleMyCoursesLink signedIn={signedIn} />}
      memberHome
      backHref={SAMPLE_COLLECTION_HREF}
      backLabel="Sample courses"
      backAriaLabel="Back to sample courses"
      mainClassName="cur"
      screenClassName="course-outline-screen"
      showFooter
      mobileNav="courses"
    >
      <div
        className={course.claro ? "archivo claro" : "archivo"}
        style={{ ["--archive" as string]: course.color }}
      >
        <span className="archive-tab">
          <span className="folder-tab-label">Sample {course.number}</span>
        </span>
        <div className="carpeta">
          <div className="hoja">
            <header>
              <div className="titulo">
                <h1>{course.title}</h1>
                <CourseSeal />
              </div>
              {course.subtitle ? <p className="sub">{course.subtitle}</p> : null}
              <div className="cabecera">
                <p className="cifras">{sampleFolderLine(course)}</p>
                {startHref ? (
                  <Link className="btn" href={startHref}>
                    Start reading
                    <span className="ar" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </header>

            {course.modules.map((module) => (
              <ModuleSection course={course} key={module.slug} module={module} />
            ))}

            <div className="pie-c">
              <span className="nota">Continue at your own pace.</span>
            </div>
          </div>
        </div>
      </div>
    </CourseSetupFrame>
  );
}
