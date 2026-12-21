import Link from "next/link";

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M2 12h19m-7-7 7 7-7 7" />
    </svg>
  );
}

/** Same destination as the landing header: My courses when signed in, login otherwise. */
export function SampleMyCoursesLink({ signedIn }: { signedIn: boolean }) {
  return (
    <Link
      className="sample-my-courses"
      href={signedIn ? "/my-courses" : "/login?next=%2Fmy-courses"}
    >
      My courses <ArrowIcon />
    </Link>
  );
}
