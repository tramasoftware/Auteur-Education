"use client";

import { useEffect, useId, useRef, useState } from "react";

import { waitProgressPercent } from "@/lib/wait-progress";
import type {
  Course,
  CourseProposal,
  CourseStatus,
  ExperienceLevel,
  LearningRequest,
  LessonState,
} from "@/types/generator";

import "./preparing-course.css";

/** Waiting copy until the build reports the first lesson. Not server progress. */
const OUTLINE_PHASES = [
  "Reading the path you chose…",
  "Shaping the course outline…",
  "Ordering the modules…",
  "Deciding what each lesson is for…",
  "Writing the pedagogical contract…",
  "Checking the shape of the course…",
  "Setting the first module in place…",
];

const PHASE_STEP_MS = 12_000;
const READY_HOLD_MS = 1_600;
const READY_PHRASE = "Your course is ready";
/**
 * Decorative bar. Three minutes, not four: the curve is front-loaded, so a
 * first lesson that finishes around a minute and a half lands in the upper
 * seventies, and a slower one still has room before the bar reaches the end.
 * When the lesson is ready, the last stretch runs to 100%.
 */
const APPROACH_MS = 180_000;
const BAR_RUSH_MS = 800;
const SHEET_FLIGHT_MS = 3_200;
const SHEET_STAGGER_MS = 2_000;
const COVER_FLIGHT_MS = 1_200;
/** Collapses whatever flight is left into a short finish once lesson 1 is ready. */
const FAST_RATE = 24;
const SHEET_COUNT = 20;
const PILE_LAYERS = 6;

const ANGLES = [-1, 1.3, -1.5, 0.7, -0.8, 0.5];
const VECTORS: Array<[number, number]> = [
  [-1, -0.3],
  [1, 0.2],
  [-0.6, 1],
  [1, -0.25],
  [0.6, 1],
  [-1, 0.35],
];

const SHEET_LINES = [
  [92, 86, 78, 64],
  [88, 90, 70, 58],
  [84, 92, 76, 40],
  [90, 82, 94, 62],
];

const MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

type Snippet = { label: string; title: string };

function padIndex(index: number): string {
  return String(index).padStart(2, "0");
}

function pushSnippet(list: Snippet[], label: string, title: string | null | undefined) {
  const text = title?.replace(/\s+/g, " ").trim();
  if (!text) {
    return;
  }
  const key = text.toLowerCase();
  if (list.some((item) => item.title.toLowerCase() === key)) {
    return;
  }
  list.push({ label, title: text });
}

function pushEach(list: Snippet[], label: string, items: string[] | undefined) {
  for (const item of items ?? []) {
    pushSnippet(list, label, item);
  }
}

function startingPoint(level: ExperienceLevel, prior: string | null): string {
  const levelLine =
    level === "None"
      ? "No background in this subject yet"
      : level === "Beginner"
        ? "New to this subject"
        : level === "Intermediate"
          ? "Some prior study"
          : "Experience in this subject";
  const knowledge = prior?.trim();
  return knowledge ? `${levelLine}. ${knowledge}` : levelLine;
}

function focusText(request: LearningRequest): string | null {
  const selected = request.selected_precision;
  if (!selected) {
    return null;
  }
  const option = selected.option_id
    ? request.precision.options.find((item) => item.id === selected.option_id)
    : undefined;
  if (option) {
    const explanation = option.explanation.trim();
    return explanation ? `${option.title.trim()}. ${explanation}` : option.title.trim();
  }
  return selected.free_text?.trim() || selected.learning_object?.trim() || null;
}

function earlySnippets(
  request: LearningRequest | null,
  proposal: CourseProposal | null,
): Snippet[] {
  const snippets: Snippet[] = [];
  if (request) {
    pushSnippet(snippets, "Your question", request.inputs.initial_intent);
    pushSnippet(
      snippets,
      "Where you are starting",
      startingPoint(request.inputs.experience_level, request.inputs.prior_knowledge),
    );
    pushSnippet(snippets, "What you want to reach", request.inputs.expected_outcome);
    pushSnippet(snippets, "Learning objective", request.objective?.statement);
    pushSnippet(snippets, "The focus", focusText(request));
  }
  if (proposal) {
    pushSnippet(snippets, "Learning path", proposal.title);
    pushSnippet(snippets, "This path", proposal.description);
    pushSnippet(snippets, "A good fit if", proposal.level_fit);
    pushSnippet(snippets, "Central question", proposal.central_question);
    pushSnippet(snippets, "You will be able to", proposal.intellectual_outcome);
    pushSnippet(snippets, "How the path moves", proposal.distinctive_trajectory);
    pushSnippet(snippets, "Organizing idea", proposal.organizing_principle);
    pushSnippet(snippets, "What this path favors", proposal.main_advantage);
    pushSnippet(snippets, "What it sets aside", proposal.trade_off);
  }
  if (request?.objective) {
    pushSnippet(snippets, "Learning objective", request.objective.observable_capability);
    pushSnippet(snippets, "The subject", request.objective.learning_object);
    pushEach(snippets, "In scope", request.objective.scope);
    pushEach(snippets, "Left out", request.objective.exclusions);
    pushEach(snippets, "You will have it when", request.objective.achievement_criteria);
  }
  if (proposal) {
    pushEach(snippets, "In this path", proposal.scope);
    pushEach(snippets, "Outside this path", proposal.exclusions);
    pushSnippet(snippets, "Traditions", proposal.guiding_authors_or_traditions.join(", "));
  }
  return snippets;
}

function structureSnippets(course: Course | null): Snippet[] {
  if (!course) {
    return [];
  }
  const snippets: Snippet[] = [];
  const modules = [...course.modules].sort((a, b) => a.index - b.index);
  for (const section of modules) {
    pushSnippet(snippets, `Module ${padIndex(section.index)}`, section.title);
    const lessons = [...section.lessons].sort((a, b) => a.index - b.index);
    for (const lesson of lessons) {
      pushSnippet(snippets, `Lesson ${padIndex(lesson.index)}`, lesson.title);
    }
  }
  return snippets;
}

/** Sheets for the course wait. Text can change later; the count stays fixed. */
export function coursePreparingCopy(
  request: LearningRequest | null,
  proposal: CourseProposal | null,
  course: Course | null,
) {
  const early = earlySnippets(request, proposal);
  const named = structureSnippets(course);
  const cover = course?.title.trim() || proposal?.title.trim() || "Your course";
  return {
    title: cover,
    sheets: Array.from({ length: SHEET_COUNT }, (_, index) => {
      const snippet = named[index] ?? early[index] ?? { label: "Course", title: "" };
      return {
        label: snippet.label,
        title: snippet.title,
        lines: SHEET_LINES[index % SHEET_LINES.length] ?? SHEET_LINES[0],
      };
    }),
    coverKicker: "AUTEUR · COURSE",
    coverLabel: "Course",
    coverTitle: cover,
  };
}

export function courseOutlineReady(course: Course): boolean {
  return (
    course.title.trim().length > 0 &&
    course.modules.some(
      (module) => module.title.trim().length > 0 && module.lessons.length > 0,
    )
  );
}

function firstLessonState(course: Course, status: CourseStatus | null): LessonState | null {
  const section = [...course.modules].sort((a, b) => a.index - b.index)[0];
  const lesson = section
    ? [...section.lessons].sort((a, b) => a.index - b.index)[0]
    : undefined;
  if (!lesson) {
    return null;
  }
  if (!status) {
    return lesson.state;
  }
  for (const row of status.modules) {
    const match = row.lessons.find((item) => item.id === lesson.id);
    if (match) {
      return match.state;
    }
  }
  return lesson.state;
}

/** The first lesson of the first module can be read, or that generation failed. */
export function firstLessonSettled(course: Course, status: CourseStatus | null): boolean {
  if ((status?.state ?? course.state) === "failed") {
    return true;
  }
  const state = firstLessonState(course, status);
  return state === "approved" || state === "failed";
}

/** Phrase for the saved state of lesson 1. Null while it is still queued. */
export function lessonWaitPhrase(course: Course, status: CourseStatus | null): string | null {
  const state = firstLessonState(course, status);
  if (state === "researching") {
    return "Gathering sources for the first lesson…";
  }
  if (state === "writing") {
    return "Writing the first lesson…";
  }
  if (state === "reviewing") {
    return "Reviewing the first lesson…";
  }
  return null;
}

export type PreparingSheet = {
  label: string;
  title: string;
  lines: number[];
};

type PreparingCourseProps = {
  title: string;
  sheets: PreparingSheet[];
  coverKicker: string;
  coverLabel: string;
  coverTitle: string;
  /**
   * Real first-lesson state once the build has left the queue.
   * Null keeps the ordered waiting phrases.
   */
  buildPhrase?: string | null;
  /** True once lesson 1 can be read, or that generation failed. */
  courseReady: boolean;
  /** Opens the course after “Your course is ready” has been shown. */
  onReady?: () => void;
};

function sealDate(date = new Date()) {
  return `${date.getDate()}.${MONTHS[date.getMonth()]}.${String(date.getFullYear()).slice(2)}`;
}

/**
 * Screen 09. The bar is not a server percent. Once lesson 1 can be read, or
 * that generation failed, the flight finishes and the bar runs to 100% before
 * the course view opens.
 */
export function PreparingCourse({
  title,
  sheets,
  coverKicker,
  coverLabel,
  coverTitle,
  buildPhrase = null,
  courseReady,
  onReady,
}: PreparingCourseProps) {
  const sealId = useId().replace(/:/g, "");
  const coverRef = useRef<HTMLDivElement>(null);
  const leafRefs = useRef<Array<HTMLDivElement | null>>([]);
  const courseReadyRef = useRef(courseReady);
  const onReadyRef = useRef(onReady);
  const visualDoneRef = useRef(false);
  const completeRef = useRef<() => void>(() => {});
  const fastForwardRef = useRef<(() => void) | null>(null);
  const hurryRef = useRef(false);
  const holdRef = useRef<number | null>(null);
  const rushFrameRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const barLock = useRef(false);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);
  const [phase, setPhase] = useState(OUTLINE_PHASES[0]);
  const [progress, setProgress] = useState(0);
  const [finishing, setFinishing] = useState(false);

  const rushBar = (done: () => void) => {
    barLock.current = true;
    setFinishing(true);
    if (rushFrameRef.current != null) {
      window.cancelAnimationFrame(rushFrameRef.current);
    }
    const from = progressRef.current;
    const started = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / BAR_RUSH_MS);
      const eased = 1 - (1 - t) * (1 - t);
      const value = Math.round(from + (100 - from) * eased);
      progressRef.current = value;
      setProgress(value);
      if (t < 1) {
        rushFrameRef.current = window.requestAnimationFrame(step);
        return;
      }
      rushFrameRef.current = null;
      done();
    };
    rushFrameRef.current = window.requestAnimationFrame(step);
  };

  useEffect(() => {
    courseReadyRef.current = courseReady;
    if (!courseReady) {
      return;
    }
    hurryRef.current = true;
    fastForwardRef.current?.();
    if (visualDoneRef.current) {
      completeRef.current();
    }
  }, [courseReady]);

  useEffect(() => {
    const cover = coverRef.current;
    const leaves = leafRefs.current.filter((node): node is HTMLDivElement => node !== null);
    let disposed = false;
    let settled = false;
    let completed = false;
    const animations: Animation[] = [];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const land = (index: number) => {
      const pile = index % PILE_LAYERS;
      const angle = ANGLES[index % ANGLES.length] ?? 0;
      return `translate3d(${pile * 5}px,${pile * 5}px,0) rotate(${angle}deg) scale(1)`;
    };

    const clear = () => {
      animations.forEach((animation) => animation.cancel());
      animations.length = 0;
      leaves.forEach((node) => {
        node.style.willChange = "auto";
      });
    };

    const complete = () => {
      if (completed || disposed || !courseReadyRef.current) {
        return;
      }
      completed = true;
      rushBar(() => {
        if (disposed || holdRef.current != null) {
          return;
        }
        holdRef.current = window.setTimeout(() => {
          onReadyRef.current?.();
        }, READY_HOLD_MS);
      });
    };
    completeRef.current = complete;

    const hurryFlights = () => {
      hurryRef.current = true;
      animations.forEach((animation) => {
        if (animation.playState !== "finished") {
          animation.playbackRate = FAST_RATE;
        }
      });
    };
    fastForwardRef.current = hurryFlights;

    const settle = () => {
      if (settled || disposed) {
        return;
      }
      settled = true;
      clear();
      leaves.forEach((node, index) => {
        node.style.visibility = "visible";
        node.style.transform = land(index);
      });
      if (cover) {
        cover.style.opacity = "1";
        cover.style.transform = "rotate(-1.2deg)";
        cover.classList.add("va");
      }
      visualDoneRef.current = true;
      complete();
    };

    const flight = (node: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = node.animate(keyframes, options);
      if (hurryRef.current) {
        animation.playbackRate = FAST_RATE;
      }
      animations.push(animation);
      if (document.hidden) {
        animation.pause();
      }
      return animation.finished.then(() => animation);
    };

    const start = async () => {
      if (reduced.matches || leaves.length === 0 || typeof leaves[0]?.animate !== "function") {
        settle();
        return;
      }
      try {
        await Promise.all(
          leaves.map((node, index) => {
            const vector = VECTORS[index % VECTORS.length] ?? VECTORS[0];
            node.style.transform = "none";
            const rect = node.getBoundingClientRect();
            let x = vector[0] < 0 ? -rect.right - rect.width : window.innerWidth - rect.left + rect.width;
            const y =
              vector[1] === 1 ? window.innerHeight - rect.top + rect.height : vector[1] * window.innerHeight;
            if (vector[1] === 1) {
              x *= 0.5;
            }
            const from = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) rotate(${vector[0] < 0 ? -24 : 24}deg) scale(1.9)`;
            node.style.transform = land(index);
            node.style.visibility = "visible";
            node.style.willChange = "transform";
            return flight(
              node,
              [{ transform: from }, { transform: land(index) }],
              {
                duration: SHEET_FLIGHT_MS,
                delay: index * SHEET_STAGGER_MS,
                easing: "cubic-bezier(.22,.7,.25,1)",
                fill: "both",
              },
            ).then((animation) => {
              if (settled || disposed) {
                return;
              }
              animation.cancel();
              node.style.willChange = "auto";
              node.style.transform = land(index);
            });
          }),
        );
        if (settled || disposed || !cover) {
          if (!disposed) {
            settle();
          }
          return;
        }
        await flight(
          cover,
          [
            { opacity: 0, transform: "translate3d(-64px,18px,0) rotate(-7deg)" },
            { opacity: 1, transform: "rotate(-1.2deg)" },
          ],
          { duration: COVER_FLIGHT_MS, easing: "cubic-bezier(.22,.7,.25,1)", fill: "forwards" },
        );
        settle();
      } catch {
        if (!disposed) {
          settle();
        }
      }
    };

    const onVisibility = () => {
      if (settled || disposed) {
        return;
      }
      animations.forEach((animation) => {
        if (animation.playState === "finished" || animation.playState === "idle") {
          return;
        }
        if (document.hidden) {
          animation.pause();
        } else {
          animation.play();
        }
      });
    };

    const onPreference = () => {
      if (reduced.matches) {
        settle();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onPreference);
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!disposed) {
          void start();
        }
      });
    });

    return () => {
      disposed = true;
      fastForwardRef.current = null;
      window.cancelAnimationFrame(frame);
      clear();
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onPreference);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (holdRef.current != null) {
        window.clearTimeout(holdRef.current);
      }
      if (rushFrameRef.current != null) {
        window.cancelAnimationFrame(rushFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (finishing || buildPhrase) {
      return;
    }
    const started = performance.now();
    const timer = window.setInterval(() => {
      const index = Math.min(
        OUTLINE_PHASES.length - 1,
        Math.floor((performance.now() - started) / PHASE_STEP_MS),
      );
      setPhase(OUTLINE_PHASES[index] ?? OUTLINE_PHASES[0]);
    }, 200);
    return () => window.clearInterval(timer);
  }, [finishing, buildPhrase]);

  useEffect(() => {
    if (finishing) {
      return;
    }
    const started = performance.now();
    // Exponential approach, with a pause at 50, 60, 70, 80 and 90.
    const approachMs = APPROACH_MS;
    const timer = window.setInterval(() => {
      if (barLock.current) {
        return;
      }
      const elapsed = performance.now() - started;
      const next = waitProgressPercent(elapsed, { approachMs });
      progressRef.current = next;
      setProgress(next);
    }, 200);
    return () => window.clearInterval(timer);
  }, [finishing]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const heading = finishing ? READY_PHRASE : buildPhrase || phase;

  return (
    <section className="gen" aria-busy={!finishing}>
      <div>
        <h1 aria-live="polite">{heading}</h1>
        <div className="avance">
          <span className="via">
            <i style={{ width: `${progress}%` }} />
          </span>
          <span className="pc">{progress}%</span>
        </div>
      </div>

      <div className="arma" aria-hidden="true">
        <span className="tabc">
          <span>{title}</span>
        </span>
        <div className="cuerpo" />
        {sheets.map((sheet, index) => (
          <div
            className="hoja"
            data-leaf={index}
            key={index}
            ref={(node) => {
              leafRefs.current[index] = node;
            }}
          >
            <span className="l">{sheet.label}</span>
            <span className="tt">{sheet.title}</span>
            {sheet.lines.map((width, line) => (
              <span className="ln" key={line} style={{ ["--w" as string]: `${width}%` }} />
            ))}
          </div>
        ))}
        <div className="tapa" ref={coverRef}>
          <span className="l">{coverKicker}</span>
          <span className="n">{coverLabel}</span>
          <span className="tt" title={coverTitle}>
            {coverTitle}
          </span>
          <svg className="sello" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <path
                id={sealId}
                d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0"
              />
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
              <textPath href={`#${sealId}`}>AUTEUR · ARCHIVE · EDUCATION · MMXXVI · </textPath>
            </text>
            <text
              x="50"
              y="47"
              textAnchor="middle"
              fontFamily="var(--font-editorial), Georgia, serif"
              fontSize="10.5"
              fill="currentColor"
            >
              Prepared
            </text>
            <text
              x="50"
              y="61"
              textAnchor="middle"
              fontFamily="var(--font-editorial), Georgia, serif"
              fontSize="11"
              fill="currentColor"
            >
              {sealDate()}
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
}
