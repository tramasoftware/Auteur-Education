"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { waitProgressPercent } from "@/lib/wait-progress";

import { CourseSetupFrame } from "./CourseSetupFrame";

import "./stage-preparing.css";

type StagePreparingProps = {
  frameTitle: string;
  backHref: string;
  backLabel: string;
  backAriaLabel: string;
  phases: readonly string[];
  /**
   * Ease the bar toward 94% across this many milliseconds. Chosen to sit near
   * a typical successful call. The API does not report a percent.
   */
  approachMs: number;
  /** After approachMs, crawl the last stretch if the request is still running. */
  crawlMs?: number;
  ready: boolean;
  onContinue: () => void;
  onBackClick?: () => void;
};

/**
 * Full-screen wait between course-setup stages. Same bar behavior as the
 * course preparation screen: approach a typical duration, then creep if the
 * backend is still working, then continue automatically when it returns.
 */
export function StagePreparing({
  frameTitle,
  backHref,
  backLabel,
  backAriaLabel,
  phases,
  approachMs,
  crawlMs = 14000,
  ready,
  onContinue,
  onBackClick,
}: StagePreparingProps) {
  const barLock = useRef(false);
  const readyRef = useRef(ready);
  const continuedRef = useRef(false);
  const onContinueRef = useRef(onContinue);
  const [phase, setPhase] = useState(phases[0] ?? "");
  const [progress, setProgress] = useState(0);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    onContinueRef.current = onContinue;
  });

  useEffect(() => {
    readyRef.current = ready;
    if (ready) {
      barLock.current = true;
    }
  }, [ready]);

  useEffect(() => {
    if (ready || phases.length === 0) {
      return;
    }
    const step = approachMs / phases.length;
    const started = performance.now();
    const timer = window.setInterval(() => {
      if (readyRef.current) {
        return;
      }
      const index = Math.min(
        phases.length - 1,
        Math.floor((performance.now() - started) / step),
      );
      setPhase(phases[index] ?? "");
    }, 200);
    return () => window.clearInterval(timer);
  }, [ready, approachMs, phases]);

  useEffect(() => {
    if (ready) {
      return;
    }
    const started = performance.now();
    const timer = window.setInterval(() => {
      if (barLock.current || readyRef.current) {
        return;
      }
      const elapsed = performance.now() - started;
      setProgress(waitProgressPercent(elapsed, { approachMs, crawlMs }));
    }, 200);
    return () => window.clearInterval(timer);
  }, [ready, approachMs, crawlMs]);

  useEffect(() => {
    if (!ready || continuedRef.current) {
      return;
    }
    continuedRef.current = true;
    setProgress(100);
    onContinueRef.current();
  }, [ready]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div className="stage-preparing-overlay">
      <CourseSetupFrame
        screenClassName="stage-preparing-screen"
        mainClassName="stage-preparing-main"
        title={frameTitle}
        backHref={backHref}
        backLabel={backLabel}
        backAriaLabel={backAriaLabel}
        onBackClick={onBackClick}
      >
        <section className={ready ? "gen listo" : "gen"} aria-busy={!ready}>
          <div>
            <h1 aria-live="polite">{phase}</h1>
            <div className="avance">
              <span className="via">
                <i style={{ width: `${progress}%` }} />
              </span>
              <span className="pc">{progress}%</span>
            </div>
          </div>
        </section>
      </CourseSetupFrame>
    </div>,
    document.body,
  );
}

export const PROPOSAL_PHASES = [
  "Shaping the learning objective…",
  "Separating different ways into the subject…",
  "Checking that each path is distinct…",
  "Writing what each path includes and leaves out…",
] as const;

/** Focus selection, then the same path work. The bar is not server progress. */
export const FOCUS_PHASES = [
  "Setting the focus you chose…",
  "Shaping the learning objective…",
  "Separating different ways into the subject…",
  "Checking that each path is distinct…",
  "Writing what each path includes and leaves out…",
] as const;

/** Reading the intention form. Usually shorter than the path wait. */
export const INTENTION_PHASES = [
  "Reading what you want to understand…",
  "Checking that text and audio can teach it…",
  "Noting where you are starting from…",
  "Holding onto the result you want…",
] as const;

export const INTENTION_APPROACH_MS = 16_000;

/** Objective formulation plus one proposal call. The bar is not server progress. */
export const PROPOSAL_APPROACH_MS = 75_000;

export const BLUEPRINT_PHASES = [
  "Reading the path you chose…",
  "Ordering the modules…",
  "Planning what each lesson is for…",
  "Writing the pedagogical contract…",
] as const;

/** Blueprint generation runs in the background and is usually slower than proposals. */
export const BLUEPRINT_APPROACH_MS = 75_000;
