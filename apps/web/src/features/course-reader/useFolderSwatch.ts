"use client";

import { useEffect, useState } from "react";

import { courses } from "@/lib/api";
import { folderSwatch, type FolderSwatch } from "@/lib/course-progress";
import { libraryOnHand } from "@/lib/member-library";

function swatchOnHand(courseId: string): FolderSwatch | null {
  const list = libraryOnHand();
  return list ? folderSwatch(list.courses, courseId) : null;
}

/** Folder color from My courses. Stays null until the course is in that list. */
export function useFolderSwatch(courseId: string): FolderSwatch | null {
  const [shownId, setShownId] = useState(courseId);
  const [swatch, setSwatch] = useState<FolderSwatch | null>(() => swatchOnHand(courseId));
  if (shownId !== courseId) {
    setShownId(courseId);
    setSwatch(swatchOnHand(courseId));
  }

  useEffect(() => {
    let cancelled = false;
    courses.list().then(
      (body) => {
        if (!cancelled) {
          setSwatch(folderSwatch(body.courses, courseId));
        }
      },
      () => {
        // Keep the night-blue folder when the library cannot be read.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  return swatch;
}
