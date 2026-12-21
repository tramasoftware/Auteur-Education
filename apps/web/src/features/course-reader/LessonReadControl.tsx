"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { ApiError, courses } from "@/lib/api";
import type { CourseProgress } from "@/types/generator";

import { trackReadingWrite } from "./module-reading-cache";

/**
 * Last-page continue for a lesson (BR-PRG-001). Marks the lesson read, then
 * leaves the page. Opening the lesson does not set the mark. Continuing an
 * already-read lesson does not clear it.
 */
export function LessonContinueControl({
  courseId,
  lessonId,
  progress,
  href,
  onChanged,
}: {
  courseId: string;
  lessonId: string;
  progress: CourseProgress | null;
  href: string;
  onChanged?: (progress: CourseProgress) => void;
}) {
  const router = useRouter();
  const resetKey = `${lessonId}:${href}`;
  const [trackedKey, setTrackedKey] = useState(resetKey);
  const [optimisticRead, setOptimisticRead] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  if (trackedKey !== resetKey) {
    setTrackedKey(resetKey);
    setOptimisticRead(null);
    setMessage(null);
  }

  const row = progress?.lessons.find((lesson) => lesson.lesson_id === lessonId) ?? null;
  const read = optimisticRead ?? row?.read ?? false;

  async function markAndContinue() {
    if (!progress || busy) {
      return;
    }
    if (read) {
      router.push(href);
      return;
    }
    setBusy(true);
    setMessage(null);
    setOptimisticRead(true);
    try {
      const next = await trackReadingWrite(
        courses.setLessonRead(courseId, lessonId, {
          read: true,
          updated_at: row?.updated_at ?? null,
        }),
      );
      setOptimisticRead(null);
      onChanged?.(next);
      router.push(href);
    } catch (error) {
      setOptimisticRead(null);
      if (error instanceof ApiError && error.code === "stale_version") {
        try {
          onChanged?.(await courses.progress(courseId));
        } catch {
          onChanged?.(progress);
        }
        setMessage("This mark changed on another device. Review it and try again.");
      } else if (error instanceof ApiError) {
        setMessage(error.message);
      } else {
        setMessage("The mark could not be saved. Your last confirmed progress is unchanged.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="ae-page-forward-wrap">
      {message ? (
        <p className="ae-read-error" role="alert">
          {message}
        </p>
      ) : null}
      <button
        className="ae-page-forward"
        type="button"
        disabled={!progress || busy}
        onClick={markAndContinue}
      >
        <span className="ae-page-button-label">Mark as read & Continue</span>
        <span className="ar" aria-hidden="true" />
      </button>
    </span>
  );
}
