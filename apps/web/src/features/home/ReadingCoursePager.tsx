"use client";

type ReadingCoursePagerProps = {
  page: number;
  pageCount: number;
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
  label?: string;
};

export function ReadingCoursePager({
  page,
  pageCount,
  onPrevious,
  onNext,
  className,
  label = "Courses",
}: ReadingCoursePagerProps) {
  if (pageCount <= 1) {
    return null;
  }
  const rootClass = ["ae-course-pager", className].filter(Boolean).join(" ");
  return (
    <nav className={rootClass} aria-label={label}>
      <button
        className="ae-course-pager-btn"
        disabled={page <= 0}
        type="button"
        aria-label="Previous course"
        onClick={onPrevious}
      >
        <span className="ar izq" aria-hidden="true" />
      </button>
      <p className="ae-course-pager-count" aria-live="polite">
        {page + 1} / {pageCount}
      </p>
      <button
        className="ae-course-pager-btn"
        disabled={page >= pageCount - 1}
        type="button"
        aria-label="Next course"
        onClick={onNext}
      >
        <span className="ar" aria-hidden="true" />
      </button>
    </nav>
  );
}
