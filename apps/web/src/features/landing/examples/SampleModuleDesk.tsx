"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { KnowledgeCheck } from "@/features/course-reader/KnowledgeCheck";
import { CourseSetupFrame } from "@/features/course-setup/CourseSetupFrame";
import "@/features/course-reader/module-desk.css";

import { SampleMyCoursesLink } from "../SampleMyCoursesLink";
import {
  SAMPLE_PLACEHOLDER,
  padIndex,
  sampleCourseHref,
  sampleKnowledgeCheck,
  sampleLessonHref,
  sampleModuleHref,
  sampleQuizHref,
  sampleSourcesHref,
  sampleSynthesisHref,
  type SampleCourse,
  type SampleLesson,
  type SampleModule,
} from "./sample-courses";
import "./sample-course.css";

export type SamplePane = "overview" | "lesson" | "synthesis" | "sources" | "quiz";

type DeskLink = {
  id: string;
  href: string;
  title: string;
};

function CoverSeal({ index, summary }: { index: number; summary: string }) {
  const ringId = `sample-mod-seal-${useId().replace(/:/g, "")}`;
  return (
    <div className="pie-t">
      <div className="pie-copy">
        <p className="mono">Sample course</p>
        <p className="mono">{summary}</p>
      </div>
      <svg className="sello" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <path id={ringId} d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" />
        </defs>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1" />
        <text
          fontFamily="var(--font-ui), Inter, Arial, sans-serif"
          fontSize="9.2"
          fontWeight="600"
          letterSpacing="2.2"
          fill="currentColor"
        >
          <textPath href={`#${ringId}`}>AUTEUR · ARCHIVE · EDUCATION · MMXXVI · </textPath>
        </text>
        <text
          x="50"
          y="47"
          textAnchor="middle"
          fontFamily="var(--font-editorial), Georgia, serif"
          fontSize="13"
          fill="currentColor"
        >
          Mod.
        </text>
        <text
          x="50"
          y="62"
          textAnchor="middle"
          fontFamily="var(--font-editorial), Georgia, serif"
          fontSize="15"
          fill="currentColor"
        >
          {padIndex(index)}
        </text>
      </svg>
    </div>
  );
}

function SectionNav({ links, activeId, className }: { links: DeskLink[]; activeId: string; className?: string }) {
  return (
    <nav className={className ? `side-comps ${className}` : "side-comps"} aria-label="Module sections">
      <ol>
        {links.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className={item.id === activeId ? "on" : undefined}
              aria-current={item.id === activeId ? "page" : undefined}
            >
              <span className="n">—</span>
              <span className="t">{item.title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function AudioRail({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ae-audio-slot">
      <section
        className="ae-audio-reader"
        data-expanded={open ? "true" : "false"}
        data-state="idle"
        aria-label="Lesson audio"
      >
        <button
          className="ae-audio-disclosure"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="ae-audio-art" aria-hidden="true">
            <svg className="ae-audio-playmark" viewBox="0 0 16 20" fill="none" aria-hidden="true">
              <path d="M1.75 1.25 14.25 10 1.75 18.75Z" fill="currentColor" />
            </svg>
          </span>
          <span className="ae-audio-copy">
            <span className="ae-audio-eyebrow">Listen</span>
            <span className="ae-audio-title">{title}</span>
          </span>
        </button>
        <div className="ae-audio-panel">
          <div className="ae-audio-panel-clip">
            <div className="ae-audio-detail">
              <p className="ae-audio-note">Audio is not available yet.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ReadingNav({ href, label }: { href: string; label: string }) {
  return (
    <nav className="ae-reading-nav" aria-label="Pages">
      <button type="button" disabled aria-label="Previous page">
        <span className="ar izq" aria-hidden="true" />
        <span className="ae-page-button-label">Previous</span>
      </button>
      <output aria-live="polite" aria-atomic="true">
        Page 1 of 1
      </output>
      <Link className="ae-page-forward" href={href}>
        <span className="ae-page-button-label">{label}</span>
        <span className="ar" aria-hidden="true" />
      </Link>
    </nav>
  );
}

function LessonRow({
  href,
  index,
  title,
  meta,
  companion = false,
}: {
  href: string;
  index: string;
  title: string;
  meta?: string;
  companion?: boolean;
}) {
  return (
    <div className="sheet-block">
      <ol className="lecciones sheet-rows">
        <li className={companion ? "comp" : undefined}>
          <Link href={href}>
            <span className="n">{index}</span>
            <span className="t">{title}</span>
            {meta ? <span className="d">{meta}</span> : null}
          </Link>
        </li>
      </ol>
    </div>
  );
}

function Cover({ course, module }: { course: SampleCourse; module: SampleModule }) {
  const lessonCount = module.lessons.length;
  const summary = `${lessonCount} ${lessonCount === 1 ? "lesson" : "lessons"} · one quiz`;
  return (
    <>
      <div className="sheet-block">
        <div className="cab-t">
          <span className="mono">Auteur · Education</span>
          <span className="mono">Module overview</span>
          <span className="mono">
            Mod. {padIndex(module.index)} / {padIndex(course.modules.length)}
          </span>
        </div>
        <div className="mod-num">
          <span className="mn-n">{padIndex(module.index)}</span>
        </div>
        <h2>{module.title}</h2>
      </div>
      {module.lessons.map((lesson) => (
        <LessonRow
          key={lesson.slug}
          href={sampleLessonHref(course.slug, module.slug, lesson.slug)}
          index={padIndex(lesson.index)}
          title={lesson.title}
          meta="Ready"
        />
      ))}
      <LessonRow
        companion
        href={sampleSynthesisHref(course.slug, module.slug)}
        index="—"
        title="Module synthesis"
      />
      <LessonRow
        companion
        href={sampleSourcesHref(course.slug, module.slug)}
        index="—"
        title="Sources used in this module"
        meta="1 source"
      />
      <LessonRow
        companion
        href={sampleQuizHref(course.slug, module.slug)}
        index="—"
        title="Module quiz"
        meta="1 question"
      />
      <div className="sheet-block">
        <CoverSeal index={module.index} summary={summary} />
      </div>
    </>
  );
}

export function SampleModuleDesk({
  course,
  module,
  pane,
  lesson,
  signedIn,
}: {
  course: SampleCourse;
  module: SampleModule;
  pane: SamplePane;
  lesson?: SampleLesson;
  signedIn: boolean;
}) {
  const courseHref = sampleCourseHref(course.slug);
  const moduleHref = sampleModuleHref(course.slug, module.slug);
  const firstLesson = module.lessons[0];
  const links: DeskLink[] = [
    { id: "overview", href: moduleHref, title: `Module ${padIndex(module.index)}` },
    {
      id: "lessons",
      href: firstLesson
        ? sampleLessonHref(course.slug, module.slug, firstLesson.slug)
        : moduleHref,
      title: "Lessons",
    },
    {
      id: "synthesis",
      href: sampleSynthesisHref(course.slug, module.slug),
      title: "Module synthesis",
    },
    {
      id: "sources",
      href: sampleSourcesHref(course.slug, module.slug),
      title: "Sources used in this module",
    },
    { id: "quiz", href: sampleQuizHref(course.slug, module.slug), title: "Module quiz" },
  ];
  const activeId = pane === "lesson" ? "lessons" : pane;
  const lessonIndex = lesson ? module.lessons.findIndex((item) => item.slug === lesson.slug) : -1;
  const nextLesson = lessonIndex >= 0 ? module.lessons[lessonIndex + 1] : undefined;
  const nextModule = course.modules.find((item) => item.index === module.index + 1);
  const nextModuleLesson = nextModule?.lessons[0];
  const continueHref =
    pane === "lesson" && lesson
      ? nextLesson
        ? sampleLessonHref(course.slug, module.slug, nextLesson.slug)
        : sampleSynthesisHref(course.slug, module.slug)
      : pane === "synthesis"
        ? sampleSourcesHref(course.slug, module.slug)
        : pane === "sources"
          ? sampleQuizHref(course.slug, module.slug)
          : null;
  const quizContinueHref =
    nextModule && nextModuleLesson
      ? sampleLessonHref(course.slug, nextModule.slug, nextModuleLesson.slug)
      : courseHref;
  const quizContinueLabel = nextModule
    ? `Continue to module ${padIndex(nextModule.index)}`
    : "Back to the course";
  const audioTitle =
    pane === "lesson" && lesson
      ? lesson.title
      : pane === "overview"
        ? module.title
        : (links.find((item) => item.id === activeId)?.title ?? module.title);

  return (
    <CourseSetupFrame
      title={<SampleMyCoursesLink signedIn={signedIn} />}
      memberHome
      backHref={courseHref}
      backLabel="Course overview"
      backAriaLabel="Back to the course overview"
      mainClassName="desk-main"
      screenClassName="module-desk"
      showFooter
      mobileNav="courses"
    >
      <div
        className={course.claro ? "archivo claro" : "archivo"}
        data-pane={pane}
        style={{ ["--archive" as string]: course.color }}
      >
        <Link className="archive-tab" href={courseHref}>
          <span className="folder-tab-label">{course.title}</span>
        </Link>
        <div className="carpeta">
          <div className="lectura">
            <div className="col">
              <article className={pane === "overview" ? "sheet cover" : "sheet"}>
                <div className="paged-sheet">
                  <div className="sheet-body">
                    <div className="sheet-page">
                      {pane === "overview" ? <Cover course={course} module={module} /> : null}
                      {pane === "lesson" && lesson ? (
                        <>
                          <header className="head">
                            <h1>{lesson.title}</h1>
                          </header>
                          <div className="prose">
                            <p>{SAMPLE_PLACEHOLDER}</p>
                          </div>
                        </>
                      ) : null}
                      {pane === "synthesis" ? (
                        <>
                          <header className="head">
                            <h1>Module synthesis</h1>
                            <p className="para">{module.title}</p>
                          </header>
                          <div className="prose">
                            <p>{SAMPLE_PLACEHOLDER}</p>
                          </div>
                        </>
                      ) : null}
                      {pane === "sources" ? (
                        <>
                          <header className="head">
                            <h1>Sources</h1>
                            <p className="para">Sources used in {module.title}.</p>
                          </header>
                          <ol className="fuentes">
                            <li>
                              <span className="s">{padIndex(1)}</span>
                              <span>
                                <span className="sample-source-title">Sample source</span>
                                <span className="de">To be added</span>
                              </span>
                            </li>
                          </ol>
                        </>
                      ) : null}
                      {pane === "quiz" ? (
                        <>
                          <header className="head">
                            <h1>Knowledge Check</h1>
                            <p className="para">{module.title}</p>
                          </header>
                          <KnowledgeCheck
                            check={sampleKnowledgeCheck}
                            sheet
                            continueHref={quizContinueHref}
                            continueLabel={quizContinueLabel}
                            overviewHref={moduleHref}
                          />
                        </>
                      ) : null}
                    </div>
                  </div>
                  {continueHref ? <ReadingNav href={continueHref} label="Continue" /> : null}
                </div>
              </article>
            </div>
            {pane === "lesson" && module.lessons.length > 0 ? (
              <nav className="stabs" aria-label="Lessons in this module">
                {module.lessons.map((item) => {
                  const current = item.slug === lesson?.slug;
                  return (
                    <Link
                      key={item.slug}
                      className={current ? "stab on" : "stab"}
                      href={sampleLessonHref(course.slug, module.slug, item.slug)}
                      aria-current={current ? "page" : undefined}
                      title={item.title}
                    >
                      <span className="v">Lesson {item.index}</span>
                    </Link>
                  );
                })}
              </nav>
            ) : null}
          </div>
          <aside className="side">
            <SectionNav className="sample-desk-wide" links={links} activeId={activeId} />
            <details className="side-comps-fold sample-desk-narrow">
              <summary className="side-comps-summary">
                <span className="n">—</span>
                <span className="t">In this module</span>
                <svg className="side-comps-arrow" viewBox="0 0 16 20" fill="none" aria-hidden="true">
                  <path d="M1.75 1.25 14.25 10 1.75 18.75Z" fill="currentColor" />
                </svg>
              </summary>
              <SectionNav links={links} activeId={activeId} />
            </details>
            <AudioRail title={audioTitle} />
          </aside>
        </div>
      </div>
    </CourseSetupFrame>
  );
}
