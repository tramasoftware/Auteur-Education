"use client";

import { useEffect, useRef } from "react";

import { courseFilmMarkup } from "./courseFilmMarkup";
import { mountCourseFilm } from "./mountCourseFilm";

export function CourseFilm() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return mountCourseFilm(root);
  }, []);

  return (
    <figure ref={rootRef} className="ae-course-film" id="ae-course-film" aria-labelledby="ae-film-title">
      <figcaption className="ae-film-sr" id="ae-film-title">
        Artificial intelligence and society.
      </figcaption>
      <p className="ae-film-sr">
        “How does AI shape our everyday lives?” becomes a course on how machines learn and how AI
        influences culture, creative work and decisions about who gets hired.
      </p>
      <div dangerouslySetInnerHTML={{ __html: courseFilmMarkup }} />
    </figure>
  );
}
