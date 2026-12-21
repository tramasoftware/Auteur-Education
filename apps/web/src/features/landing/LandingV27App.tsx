"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { LogoutDialog } from "@/features/auth/LogoutDialog";
import type { LandingAccountSummary } from "@/lib/auth/landing-account";
import { clearMemberDisplay } from "@/lib/member-display";
import { clearReadingPreference } from "@/lib/reading-preference";
import { createClient } from "@/lib/supabase/browser";

import { CourseFilm } from "./CourseFilm";
import { sampleCourseHref } from "./examples/sample-courses";
import { mountLandingPage } from "./mountLandingPage";
import { SiteFooter } from "./SiteFooter";

const samples = [
  {
    id: "writing-the-city",
    fileClass: "file file-0",
    category: "Writing",
    number: "Nº 01",
    title: (
      <>
        Writing
        <br />
        the city
      </>
    ),
    description:
      "From Arlt to Caparrós: writing a city by walking it, noticing its details, and choosing what to leave unsaid.",
    meta: "4 modules",
    lessons: "4 lessons",
    label: "Writing the city",
  },
  {
    id: "what-a-photograph-reveals",
    fileClass: "file file-1",
    category: "Photography",
    number: "Nº 02",
    title: (
      <>
        What a photograph
        <br />
        reveals
      </>
    ),
    description:
      "Read a photograph as both a document and a decision: framing, light, time, and everything outside the frame.",
    meta: "4 modules",
    lessons: "4 lessons",
    label: "What a photograph reveals",
  },
  {
    id: "the-economics-of-a-cup-of-coffee",
    fileClass: "file file-2",
    category: "Economics",
    number: "Nº 03",
    title: (
      <>
        The economics of
        <br />
        a cup of coffee
      </>
    ),
    description:
      "Everything between the bean and the cup: prices, margins, labor, and why coffee costs what it does.",
    meta: "4 modules",
    lessons: "4 lessons",
    label: "The economics of a cup of coffee",
  },
  {
    id: "listening-to-a-film",
    fileClass: "file file-3",
    category: "Film",
    number: "Nº 04",
    title: (
      <>
        Listening
        <br />
        to a film
      </>
    ),
    description: "Follow a scene with your ears and build a soundtrack for a room you know.",
    meta: "2 modules",
    lessons: "4 lessons",
    label: "Listening to a film",
  },
  {
    id: "type-in-the-street",
    fileClass: "file file-4",
    category: "Typography",
    number: "Nº 05",
    title: (
      <>
        Type in
        <br />
        the street
      </>
    ),
    description: "Read lettering on street corners and use what you notice to design a sign of your own.",
    meta: "2 modules",
    lessons: "4 lessons",
    label: "Type in the street",
  },
  {
    id: "how-a-song-takes-shape",
    fileClass: "file file-5",
    category: "Music",
    number: "Nº 06",
    title: (
      <>
        How a song
        <br />
        takes shape
      </>
    ),
    description: "Hear how layers, repetition and silence give a song its shape.",
    meta: "2 modules",
    lessons: "4 lessons",
    label: "How a song takes shape",
  },
] as const;

const tourShots = [
  {
    mobile: "/landing/shot-13.jpg",
    desktop: "/landing/shot-14.jpg",
    mobileSize: [485, 956],
    desktopSize: [1140, 596],
    alt: "My Courses shows two courses in progress and the reading progress for each.",
    start: "Your courses, ",
    end: "in one place.",
    title: "Your courses, in one place.",
  },
  {
    mobile: "/landing/shot-03.jpg",
    desktop: "/landing/shot-04.jpg",
    mobileSize: [480, 948],
    desktopSize: [1440, 752],
    alt: "The course starts with a question about welcoming streets, a personal goal and a beginner level.",
    start: "Ask ",
    end: "your question.",
    title: "Ask your question.",
  },
  {
    mobile: "/landing/shot-05.jpg",
    desktop: "/landing/shot-06.jpg",
    mobileSize: [430, 848],
    desktopSize: [1440, 752],
    alt: "Physical Design Elements is selected as the focus for the course on inviting streets.",
    start: "Choose ",
    end: "your focus.",
    title: "Choose your focus.",
  },
  {
    mobile: "/landing/shot-07.jpg",
    desktop: "/landing/shot-08.jpg",
    mobileSize: [496, 978],
    desktopSize: [1440, 752],
    alt: "Learning paths for studying what makes people want to stay on a street.",
    start: "Compare ",
    end: "four paths.",
    title: "Compare four paths.",
  },
  {
    mobile: "/landing/shot-09.jpg",
    desktop: "/landing/shot-10.jpg",
    mobileSize: [430, 848],
    desktopSize: [1440, 752],
    alt: "The first path explores how street design affects our senses and our comfort.",
    start: "Pick the one ",
    end: "that fits.",
    title: "Pick the one that fits.",
  },
  {
    mobile: "/landing/shot-11.jpg",
    desktop: "/landing/shot-12.jpg",
    mobileSize: [452, 886],
    desktopSize: [1440, 752],
    alt: "The course index shows six modules and the first two lessons about comfort and perception.",
    start: "Open ",
    end: "your course.",
    title: "Open your course.",
  },
  {
    mobile: "",
    desktop: "",
    mobileSize: [0, 0],
    desktopSize: [0, 0],
    alt: "The lesson Defining Comfort and Invitation in Streets shows a five-minute reading and six sources.",
    start: "Read ",
    end: "at your own pace.",
    title: "Read at your own pace.",
    preview: true,
  },
  {
    mobile: "/landing/shot-01.jpg",
    desktop: "/landing/shot-02.jpg",
    mobileSize: [430, 848],
    desktopSize: [1650, 862],
    alt: "Home shows a course in progress, with options to keep reading or create a new course.",
    start: "Pick up ",
    end: "where you left off.",
    title: "Pick up where you left off.",
  },
] as const;

const topicRows = [
  ["Technology", "Psychology", "Film", "Biology", "Philosophy", "Design", "History", "Music"],
  ["Photography", "Architecture", "Culinary Arts", "Literature", "Economics", "Sociology", "Science", "Art"],
] as const;

const faqs = [
  {
    summary: "What can I try for free?",
    answer: (
      <>
        You can begin without paying and follow the process of creating a course. You set out your
        question, your level, and the result you want. Auteur then offers guidance at each step: it
        may ask you to choose a focus, and it presents learning paths shaped by what you have said.
        You make those decisions as the course takes form. You can also open the{" "}
        <a href="#courses">sample courses</a> to see how a finished course is organised.
      </>
    ),
  },
  {
    summary: "What if I only have a broad idea?",
    answer:
      "Start with a subject like photography. Auteur helps you narrow it down to a skill you can practice, such as shooting portraits in low light.",
  },
  {
    summary: "Can I skip what I already know?",
    answer:
      "Yes. Tell Auteur your level and what you’ve already learned. Choose what you want to practice next.",
  },
  {
    summary: "How does AI build my course?",
    answer:
      "Auteur uses your question, goal and experience to suggest four learning paths. You choose one, and Auteur prepares the course from that direction. The finished course includes lessons, sources and quizzes.",
  },
  {
    summary: "Can I change what Auteur suggests?",
    answer:
      "Yes. If a suggested focus or learning path does not fit, you can choose another option. When Auteur offers alternative subjects, you can edit those suggestions. You can also reformulate your question and continue from there. Auteur then prepares the course from the direction you confirm.",
  },
  {
    summary: "Can I see the sources behind each lesson?",
    answer:
      "Yes. Open “Sources” in a lesson to explore the references, or see the full list for that module.",
  },
  {
    summary: "Do I need a subscription?",
    answer: (
      <>
        No. Pay once for a single course (US$11.99) or a pack of three (US$29.99). The pack saves you
        US$5.98 compared with buying three separately. <a href="#plans">Compare plans</a>.
      </>
    ),
  },
] as const;

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M2 12h19m-7-7 7 7-7 7" />
    </svg>
  );
}

export function LandingV27App({ account }: { account: LandingAccountSummary | null }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const myCoursesHref = account ? "/my-courses" : "/login?next=%2Fmy-courses";

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return mountLandingPage(root);
  }, []);

  async function confirmLogout() {
    setLoggingOut(true);
    setLogoutError("");
    const { error } = await createClient().auth.signOut();
    if (error) {
      setLogoutError("Could not log out. Try again.");
      setLoggingOut(false);
      return;
    }
    clearReadingPreference();
    clearMemberDisplay();
    window.location.replace("/");
  }

  return (
    <div className="landing-v27" id="top" ref={rootRef}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="mast">
        <div className="wrap mast-in">
          <nav aria-label="Explore">
            <a href="#courses">Sample courses</a>
            <a href="#how">How it works</a>
            <a href="#compare">Compare</a>
          </nav>
          <Link className="wordmark" href="/" aria-label="Auteur Education home">
            Auteur<span>Education</span>
          </Link>
          <nav className="mast-account" aria-label="Account and plans">
            <a href="#plans">Plans</a>
            <a href="#faq">FAQs</a>
            <Link className="account" href={myCoursesHref}>
              My courses <ArrowIcon />
            </Link>
          </nav>
          <button className="menu-toggle" aria-controls="mobile-menu" aria-expanded="false" aria-label="Open menu" type="button">
            <span />
            <span />
          </button>
        </div>
        <nav aria-label="Mobile navigation" id="mobile-menu" hidden>
          <a href="#courses">Sample courses</a>
          <a href="#how">How it works</a>
          <a href="#compare">Compare</a>
          <a href="#plans">Plans</a>
          <a href="#faq">FAQs</a>
          <Link className="account" href={myCoursesHref}>
            My courses <ArrowIcon />
          </Link>
          {account ? (
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => {
                setLogoutError("");
                setLogoutOpen(true);
              }}
            >
              Log out
            </button>
          ) : null}
        </nav>
      </header>
      <main id="main">
        <section className="hero" aria-labelledby="headline">
          <div className="wrap hero-in">
            <div className="intro">
              <h1 id="headline">
                Your question.
                <br />
                <em>Your own course.</em>
              </h1>
              <div className="actions">
                <Link className="action" href="/onboarding?new=1">
                  Create my course <ArrowIcon />
                </Link>
              </div>
            </div>
            <div className="stage">
              <CourseFilm />
            </div>
          </div>
        </section>

        <section className="samples" aria-labelledby="sample-title" aria-roledescription="carousel" id="courses">
          <div className="wrap rail-head">
            <h2 id="sample-title">
              Try a <em>sample course.</em>
            </h2>
          </div>
          <div className="rail-view">
            <ul className="rail" aria-label="Six sample courses">
              {samples.map((sample) => (
                <li className={sample.fileClass} id={`sample-${sample.id}`} key={sample.id}>
                  <article>
                    <div className="jacket">
                      <div className="paper-edge" aria-hidden="true" />
                      <div className="file-tab">{sample.category}</div>
                      <div className="file-body">
                        <span className="sample-number" aria-hidden="true">
                          {sample.number}
                        </span>
                        <h3>{sample.title}</h3>
                        <p className="sr">{sample.description}</p>
                        <span className="file-meta">
                          {sample.meta} <b>·</b> {sample.lessons}
                          <ArrowIcon />
                        </span>
                      </div>
                    </div>
                    <Link
                      href={sampleCourseHref(sample.id)}
                      data-course={sample.id}
                      aria-label={`Open sample course, ${sample.label}`}
                    />
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-label="How it works" aria-roledescription="carousel" data-autoplay="true" className="tour" id="how">
          <div className="tour-body">
            <h2 id="how-title" aria-live="off" aria-atomic="true">
              <span>Your courses, </span>
              <em>in one place.</em>
            </h2>
            <div className="gallery">
              <div className="gallery-paper">
                <div id="step-stage" role="group" aria-roledescription="slide" aria-labelledby="how-title" tabIndex={0}>
                  {tourShots.map((shot, index) => (
                    <span
                      className="sheet"
                      data-area={index === 0 ? "current" : index === 1 ? "after" : index === 2 ? "far-right" : index === 7 ? "before" : "away"}
                      aria-hidden={index === 0 ? "false" : "true"}
                      key={shot.title}
                    >
                      {"preview" in shot && shot.preview ? <StudyPreview /> : <ShotPicture shot={shot} />}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="pager">
              <div className="step-list" role="group" aria-label="Choose a step">
                {tourShots.map((shot, index) => (
                  <button
                    className="step"
                    type="button"
                    aria-label={`${index + 1} of ${tourShots.length}. ${shot.title}`}
                    aria-controls="step-stage"
                    aria-pressed={index === 0}
                    title={shot.title}
                    data-start={shot.start}
                    data-end={shot.end}
                    key={shot.title}
                  >
                    <span />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="subjects-and-comparison">
          <section aria-labelledby="topics-title" className="topics">
            <div className="wrap">
              <h2 className="sr" id="topics-title">
                Subjects to explore
              </h2>
            </div>
            <div className="strips">
              {topicRows.map((row, rowIndex) => (
                <div className="marquee" key={rowIndex === 0 ? "topics-a" : "topics-b"}>
                  <TopicGroup items={row} />
                  <TopicGroup items={row} hidden />
                </div>
              ))}
            </div>
          </section>
          <section className="comparison wrap" id="compare" aria-labelledby="compare-title">
            <h2 id="compare-title">
              Same subject. <em>Different focus.</em>
            </h2>
            <div className="spread">
              <article className="own">
                <h3>Auteur Education</h3>
                <p className="course-example">
                  <span>Auteur starts with</span> <em>your question.</em>
                </p>
                <p className="difference">Your goal and what you already know shape every lesson.</p>
              </article>
              <span className="versus" aria-hidden="true">
                vs.
              </span>
              <article className="partners">
                <h3>
                  <span className="sr">Other platforms. </span>Coursera Coach <b>·</b> Skillshare <b>·</b> A-Learn
                </h3>
                <p className="course-example">
                  <span>Most platforms</span> <em>start with a catalog.</em>
                </p>
                <p className="difference">You choose from courses designed for a broader audience.</p>
              </article>
            </div>
          </section>
        </div>

        <section id="faq" aria-labelledby="faq-title" className="wrap faqs">
          <h2 id="faq-title">
            Questions, <em>answered.</em>
          </h2>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details name="faq" key={faq.summary}>
                <summary>
                  {faq.summary}
                  <span aria-hidden="true" />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="plans" id="plans" aria-labelledby="plans-title">
          <div className="wrap plans-inner">
            <h2 id="plans-title">
              Start with one. <em>Save on three.</em>
            </h2>
            <div className="plan-pair">
              <article className="plan single" aria-labelledby="single-title">
                <h3 className="file-tab" id="single-title">
                  Single course
                </h3>
                <div className="plan-cover">
                  <p className="plan-price">
                    <strong>$11.99</strong> <span>USD · pay once</span>
                  </p>
                  <p className="plan-intro">One custom course, yours to keep.</p>
                  <Link className="action" href="/onboarding?new=1">
                    Create my course <ArrowIcon />
                  </Link>
                </div>
              </article>
              <article className="plan pack" aria-labelledby="pack-title">
                <h3 className="file-tab" id="pack-title">
                  3-course pack
                </h3>
                <div className="plan-cover">
                  <p className="plan-price">
                    <strong>$29.99</strong> <span>USD · all 3 courses</span>
                  </p>
                  <p className="plan-intro">
                    Save <strong>$5.98</strong> on three custom courses.
                  </p>
                  <Link className="action plan-link" href="/onboarding?new=1">
                    Start my first course <ArrowIcon />
                  </Link>
                </div>
              </article>
            </div>
            <ul className="included" aria-label="Included in both plans">
              <li title="Lessons built from verified sources">
                <svg viewBox="0 0 26 26" aria-hidden="true">
                  <path d="M13 6Q8 3 2.5 4.5v16Q8 19 13 22q5-3 10.5-1.5v-16Q18 3 13 6Zm0 0v16M5.5 9l4.5.9M5.5 13l4.5.9M15.6 12l1.9 2 3.6-4.5" />
                </svg>
                Verified sources
              </li>
              <li>
                <svg viewBox="0 0 26 26" aria-hidden="true">
                  <path d="M3 6h3m5 0h12M3 13h12m5 0h3M3 20h5m5 0h10" />
                  <circle cx="8.5" cy="6" r="2.5" />
                  <circle cx="17.5" cy="13" r="2.5" />
                  <circle cx="10.5" cy="20" r="2.5" />
                </svg>
                Custom syllabus
              </li>
              <li>
                <svg viewBox="0 0 26 26" aria-hidden="true">
                  <rect x="3" y="3" width="20" height="20" rx="3" />
                  <path d="m8 13 3.5 3.5L18.5 9" />
                </svg>
                Module quizzes
              </li>
              <li>
                <svg viewBox="0 0 26 26" aria-hidden="true">
                  <path d="M5 3h11l5 5v15H5zM15 3v6h6M9 13h8m-8 4h6" />
                </svg>
                Final summary
              </li>
            </ul>
            <p className="tax">One-time payments. VAT included.</p>
          </div>
        </section>
      </main>
      <SiteFooter showBackToTop />
      {account ? (
        <LogoutDialog
          open={logoutOpen}
          busy={loggingOut}
          error={logoutError}
          onClose={() => {
            if (!loggingOut) setLogoutOpen(false);
          }}
          onConfirm={() => void confirmLogout()}
        />
      ) : null}
    </div>
  );
}

function TopicGroup({ items, hidden = false }: { items: readonly string[]; hidden?: boolean }) {
  return (
    <div aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <span key={item}>{item}</span>
      ))}
    </div>
  );
}

function ShotPicture({
  shot,
}: {
  shot: {
    mobile: string;
    desktop: string;
    mobileSize: readonly [number, number];
    desktopSize: readonly [number, number];
    alt: string;
  };
}) {
  return (
    <span className="crop">
      <picture>
        <source media="(max-width: 680px)" srcSet={shot.mobile} width={shot.mobileSize[0]} height={shot.mobileSize[1]} />
        <img src={shot.desktop} width={shot.desktopSize[0]} height={shot.desktopSize[1]} alt={shot.alt} decoding="async" loading="lazy" />
      </picture>
    </span>
  );
}

function StudyPreview() {
  return (
    <span
      className="crop study-preview"
      role="img"
      aria-label="The lesson Defining Comfort and Invitation in Streets shows a five-minute reading and six sources."
    >
      <span className="study-folder" aria-hidden="true">
        <span className="study-label">Experiencing Streets Through Comfort: The Sensory and Spatial Perspective</span>
        <span className="study-index">
          <span>Module 01</span>
          <span>Lessons</span>
          <span>Module synthesis</span>
          <span>Sources used in this module</span>
          <span>Module quiz</span>
        </span>
        <span className="study-menu">
          In this module <span>▾</span>
        </span>
        <span className="study-page">
          <span className="study-tabs">
            <span>Lesson 1</span>
            <span>Lesson 2</span>
          </span>
          <span className="study-head">Defining Comfort and Invitation in Streets</span>
          <span className="study-aim">
            Set a working definition of &apos;inviting&apos; and &apos;comfortable&apos; as applied to street environments.
          </span>
          <span className="study-meta">5 min read ~846 words　 6 Sources ＋</span>
          <span className="study-copy">
            When thinking about a street that draws you in and makes you want to pause, sit, or even spend time without a
            pressing reason, what comes to mind? For most people, it is not the number of people present, nor the
            commercial activity alone. The quality that makes a street &apos;inviting&apos; is rooted in comfort—a
            combination of physical and sensory cues that subtly encourage people to linger rather than keep moving. Here,
            &apos;inviting&apos; does not mean popular, crowded, or trendy, but describes a space that says, in effect,
            “Stay awhile—you’ll enjoy being here.” You can spot the features that make a street comfortable even without a
            background in urban design. This lesson will clarify these terms so that you can start spotting and describing
            them in the places you already know.
          </span>
          <span className="study-copy">
            An inviting street feels comfortable and gently encourages people to stop, linger, or return. This comfort is a
            direct outcome of how the physical environment meets needs and offers sensory ease. The City of Cambridge’s
            design guidelines point to places to sit, shelter from the weather, and attractive landscaping as essential
            features of a hospitable street. Consider two benches on the same block. One faces a busy road in full sun. The
            other sits under a tree and faces a shop entrance. Where would you wait for a friend? What detail helped you
            decide?
          </span>
        </span>
      </span>
      <span className="study-nav" aria-hidden="true">
        <span>
          <svg viewBox="0 0 24 24">
            <path d="M2.5 10.5 12 2l9.5 8.5V21H15v-7H9v7H2.5Z" />
          </svg>
          Home
        </span>
        <span>
          <svg viewBox="0 0 24 24">
            <path d="M2 5h8l2 2h10v13H2Z M2 10h20" />
          </svg>
          My courses
        </span>
      </span>
    </span>
  );
}
