"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { createPathRouteMotion } from "./pathRouteMotion";
import { usePathsNav } from "./ProposalsScreen";

import { proposalsJourneyStep, useJourneyStep } from "@/components/layout";
import { CheckingGenerationStatus } from "@/components/ui";
import {
  courseOutlineReady,
  coursePreparingCopy,
  firstLessonSettled,
  lessonWaitPhrase,
  PreparingCourse,
} from "@/features/blueprint/PreparingCourse";
import { CourseSetupFrame } from "@/features/course-setup/CourseSetupFrame";
import {
  PROPOSAL_APPROACH_MS,
  PROPOSAL_PHASES,
  StagePreparing,
} from "@/features/course-setup/StagePreparing";
import { CourseStepLabel } from "@/features/course-setup/CourseStepLabel";
import { StageFailure, stageFailureCopy } from "@/features/course-setup/StageFailure";
import { useRedirectIfActiveBuild } from "@/hooks/useRedirectIfActiveBuild";
import { isAnonymousClaim } from "@/lib/auth/claims";
import {
  ApiError,
  billing,
  blueprints,
  courses,
  generateDirectionsOnce,
  learningRequests,
} from "@/lib/api";
import {
  peekLearningRequest,
  recallRequestId,
  rememberBlueprint,
  rememberLearningRequest,
} from "@/lib/session";
import { useCourseBuildWatch } from "@/lib/useCourseBuildWatch";
import { createClient } from "@/lib/supabase/browser";
import type { Course, CourseProposal, LearningRequest } from "@/types/generator";

const BLUEPRINT_POLL_MS = 1_500;

const FOLDER_COLORS = ["#C6D4DF", "#372018", "#D4CBC2", "#243044"] as const;
const DARK_FOLDER_COLORS = new Set<string>(["#372018", "#243044"]);

function folderTone(index: number): { color: string; dark: boolean } {
  const color = FOLDER_COLORS[index % FOLDER_COLORS.length] ?? FOLDER_COLORS[0];
  return { color, dark: DARK_FOLDER_COLORS.has(color) };
}

function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^[\s\S]+?[.!?](?=\s|$)/);
  return (match?.[0] ?? trimmed).trim();
}

function estimateLine(proposal: CourseProposal): string {
  const parts = [`${proposal.estimated_modules} modules`];
  if ((proposal.estimated_lessons ?? 0) > 0) {
    parts.push(`${proposal.estimated_lessons} lessons`);
  }
  return parts.join(" · ");
}

function RoutePaper({ proposal }: { proposal: CourseProposal }) {
  return (
    <div className="ae-route-paper-stack">
      <div className="ae-route-paper ae-route-paper-visible">
        <dl>
          <dt>Learning path</dt>
          <dd>{proposal.distinctive_trajectory}</dd>
          <dt>A good fit if</dt>
          <dd>{proposal.level_fit}</dd>
          <dt>Central question</dt>
          <dd>{proposal.central_question}</dd>
          <dt>You will be able to</dt>
          <dd>{proposal.intellectual_outcome}</dd>
        </dl>
      </div>
    </div>
  );
}

/** Dedupe is inside generateDirectionsOnce (DEC-021). */
async function loadDirectionsForRequest(requestId: string): Promise<LearningRequest> {
  const current = await learningRequests.get(requestId);
  if (
    current.proposals &&
    current.state !== "objective_confirmed" &&
    current.state !== "objective_confirmation"
  ) {
    return current;
  }
  if (
    current.state !== "objective_confirmed" &&
    current.state !== "objective_confirmation"
  ) {
    return current;
  }
  return generateDirectionsOnce(requestId, current.state);
}

/** UF-04: exactly four learning directions (DEC-019); select one, then the course. */
export function ProposalsFeature() {
  const router = useRouter();
  const params = useSearchParams();
  const requestId = params.get("request") ?? recallRequestId();
  const missing = !requestId;
  const cachedRequest = requestId ? peekLearningRequest(requestId) : null;
  const resumeBlueprint =
    cachedRequest?.state === "blueprint_generating" && cachedRequest.blueprint_id
      ? cachedRequest.blueprint_id
      : null;
  const [courseScreen, setCourseScreen] = useState<"off" | "wait">(
    resumeBlueprint ? "wait" : "off",
  );
  const cachedCourseId =
    cachedRequest?.course_id && cachedRequest.blueprint_id && !resumeBlueprint
      ? cachedRequest.course_id
      : null;
  const [resumeCheckedId, setResumeCheckedId] = useState<string | null>(null);
  const [leftLoader, setLeftLoader] = useState(false);
  const cachedDirections =
    cachedRequest != null &&
    cachedRequest.proposals != null &&
    cachedRequest.state !== "objective_confirmed"
      ? cachedRequest
      : null;
  const [request, setRequest] = useState<LearningRequest | null>(cachedDirections);
  const [selectedId, setSelectedId] = useState<string | null>(
    cachedDirections?.selected_proposal_id ?? null,
  );
  const [busy, setBusy] = useState(cachedDirections == null && requestId != null);
  const [failure, setFailure] = useState<"directions" | "blueprint" | null>(null);
  const [pathScreen, setPathScreen] = useState<"off" | "wait" | "ready">(() =>
    cachedDirections ? "off" : requestId ? "wait" : "off",
  );
  const [blueprintTargetId, setBlueprintTargetId] = useState<string | null>(resumeBlueprint);
  const [outline, setOutline] = useState<Course | null>(null);
  const [lessonPhrase, setLessonPhrase] = useState<string | null>(null);
  const [lessonReady, setLessonReady] = useState(false);
  const [watchedCourseId, setWatchedCourseId] = useState<string | null>(null);
  const [courseHref, setCourseHref] = useState<string | null>(null);
  const { folderOpen, setFolderOpen } = usePathsNav();
  const loadSeq = useRef(0);
  const resumedPay = useRef(false);
  const resumeCourseId =
    courseScreen === "off" && !leftLoader
      ? request
        ? request.course_id && request.blueprint_id
          ? request.course_id
          : null
        : cachedCourseId
      : null;
  const holdResume = resumeCourseId !== null && resumeCheckedId !== resumeCourseId;
  const blockingActiveBuild = useRedirectIfActiveBuild(
    courseScreen === "off" && !holdResume,
  );

  useJourneyStep(
    proposalsJourneyStep(
      request ? { ...request, selected_proposal_id: selectedId } : request,
    ),
  );

  const loadDirections = useCallback(() => {
    if (!requestId) {
      return;
    }
    if (
      request?.id === requestId &&
      request.proposals &&
      request.state !== "objective_confirmed"
    ) {
      return;
    }
    const seq = ++loadSeq.current;
    void (async () => {
      try {
        const current = await learningRequests.get(requestId);
        if (seq !== loadSeq.current) {
          return;
        }
        rememberLearningRequest(current);
        if (
          current.state === "objective_confirmed" ||
          current.state === "objective_confirmation"
        ) {
          setPathScreen("wait");
          const generated = await loadDirectionsForRequest(requestId);
          if (seq !== loadSeq.current) {
            return;
          }
          rememberLearningRequest(generated);
          setRequest(generated);
          setSelectedId(generated.selected_proposal_id);
          setFailure(null);
          setPathScreen("ready");
          setBusy(false);
          return;
        }
        if (current.state === "blueprint_generating" && current.blueprint_id) {
          setRequest(current);
          setSelectedId(current.selected_proposal_id);
          setBlueprintTargetId(current.blueprint_id);
          setLessonReady(false);
          setCourseHref(null);
          setCourseScreen("wait");
          setPathScreen("off");
          setFailure(null);
          setBusy(false);
          return;
        }
        setRequest(current);
        setSelectedId(current.selected_proposal_id);
        setPathScreen("off");
        setFailure(null);
        setBusy(false);
      } catch {
        if (seq !== loadSeq.current) {
          return;
        }
        setRequest(null);
        setPathScreen("off");
        setFailure("directions");
        setBusy(false);
      }
    })();
  }, [request, requestId]);

  useEffect(() => {
    loadDirections();
  }, [loadDirections]);

  useEffect(() => {
    if (!resumeCourseId || !request?.blueprint_id || resumeCheckedId === resumeCourseId) {
      return;
    }
    let cancelled = false;
    const courseId = resumeCourseId;
    const blueprintId = request.blueprint_id;
    void courses.get(courseId).then(
      (course) => {
        if (cancelled) {
          return;
        }
        if (course.state === "failed") {
          router.replace(`/courses/${course.id}`);
          return;
        }
        if (courseOutlineReady(course) && firstLessonSettled(course, null)) {
          setResumeCheckedId(courseId);
          return;
        }
        setBlueprintTargetId(blueprintId);
        setCourseHref(`/courses/${course.id}`);
        if (courseOutlineReady(course)) {
          setOutline(course);
          setLessonPhrase(lessonWaitPhrase(course, null));
          setWatchedCourseId(course.id);
        }
        setLessonReady(false);
        setResumeCheckedId(courseId);
        setCourseScreen("wait");
      },
      () => {
        if (!cancelled) {
          setResumeCheckedId(courseId);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [request, resumeCheckedId, resumeCourseId, router]);

  useEffect(() => {
    if (courseScreen !== "wait" || !blueprintTargetId || lessonReady || watchedCourseId) {
      return;
    }
    let cancelled = false;
    const acceptCourse = (course: Course) => {
      if (cancelled || !courseOutlineReady(course)) {
        return;
      }
      setOutline(course);
      setCourseHref(`/courses/${course.id}`);
      setLessonPhrase(lessonWaitPhrase(course, null));
      if (firstLessonSettled(course, null)) {
        setLessonReady(true);
        return;
      }
      setWatchedCourseId(course.id);
    };
    const tick = () => {
      void blueprints.get(blueprintTargetId).then(
        (next) => {
          if (cancelled) {
            return;
          }
          rememberBlueprint(next);
          if (next.state === "failed") {
            setCourseScreen("off");
            setFailure("blueprint");
            setBusy(false);
            return;
          }
          if (!next.course_id) {
            return;
          }
          void courses.get(next.course_id).then(acceptCourse, () => {
            // A single poll miss should not drop the wait. The next tick retries.
          });
        },
        () => {
          // A single poll miss should not drop the wait. The next tick retries.
        },
      );
    };
    tick();
    const handle = window.setInterval(tick, BLUEPRINT_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(handle);
    };
  }, [courseScreen, blueprintTargetId, lessonReady, watchedCourseId]);

  useCourseBuildWatch(
    watchedCourseId ?? "",
    courseScreen === "wait" && watchedCourseId !== null && !lessonReady,
    (status) => {
      if (!outline) {
        return;
      }
      const phrase = lessonWaitPhrase(outline, status);
      if (phrase) {
        setLessonPhrase(phrase);
      }
      if (firstLessonSettled(outline, status)) {
        setLessonReady(true);
      }
    },
    (status) => (outline ? !firstLessonSettled(outline, status) : true),
  );

  const togglePath = (proposalId: string) => {
    setSelectedId((current) => (current === proposalId ? null : proposalId));
  };

  const startBlueprint = async (proposalId?: string) => {
    const id = proposalId ?? selectedId;
    if (!request || !id) {
      return;
    }
    setSelectedId(id);
    setFailure(null);
    setOutline(null);
    setLessonPhrase(null);
    setLessonReady(false);
    setWatchedCourseId(null);
    setCourseHref(null);
    setLeftLoader(false);
    setCourseScreen("wait");
    setBusy(true);
    try {
      if (request.selected_proposal_id !== id) {
        const selected = await learningRequests.selectProposal(request.id, id);
        rememberLearningRequest(selected);
        setRequest(selected);
      }
      const supabase = createClient();
      const { data } = await supabase.auth.getClaims();
      if (isAnonymousClaim(data?.claims as Record<string, unknown> | undefined)) {
        setCourseScreen("off");
        const next = `/proposals?request=${request.id}`;
        router.push(`/login?next=${encodeURIComponent(next)}`);
        setBusy(false);
        return;
      }
      try {
        const account = await billing.account();
        if (account.balance < 1) {
          setCourseScreen("off");
          setBusy(false);
          router.push(`/checkout?request=${encodeURIComponent(request.id)}`);
          return;
        }
      } catch (error) {
        if (error instanceof ApiError && error.code === "insufficient_credits") {
          setCourseScreen("off");
          setBusy(false);
          router.push(`/checkout?request=${encodeURIComponent(request.id)}`);
          return;
        }
        throw error;
      }
      const blueprint = await learningRequests.startBlueprint(request.id);
      rememberBlueprint(blueprint);
      if (blueprint.state === "failed") {
        setCourseScreen("off");
        setFailure("blueprint");
        setBusy(false);
        return;
      }
      setBlueprintTargetId(blueprint.id);
      setBusy(false);
    } catch (error) {
      setCourseScreen("off");
      setBusy(false);
      if (error instanceof ApiError && error.code === "insufficient_credits") {
        router.push(`/checkout?request=${encodeURIComponent(request.id)}`);
        return;
      }
      setFailure("blueprint");
    }
  };

  useEffect(() => {
    if (params.get("resume") !== "1" || resumedPay.current) {
      return;
    }
    if (!request?.selected_proposal_id || request.course_id || busy) {
      return;
    }
    resumedPay.current = true;
    void startBlueprint(request.selected_proposal_id);
  }, [busy, params, request]);

  const pathPreparing =
    pathScreen === "off" ? null : (
      <StagePreparing
        frameTitle="Your learning path"
        backHref={requestId ? `/onboarding?request=${requestId}` : "/onboarding"}
        backLabel="Onboarding"
        backAriaLabel="Back to onboarding"
        phases={PROPOSAL_PHASES}
        approachMs={PROPOSAL_APPROACH_MS}
        ready={pathScreen === "ready"}
        onContinue={() => setPathScreen("off")}
      />
    );

  const selectedProposal = request?.proposals?.proposals.find(
    (proposal) => proposal.id === (selectedId ?? request.selected_proposal_id),
  );
  const coursePreparing =
    courseScreen === "off"
      ? null
      : createPortal(
          <div className="preparing-overlay">
            <CourseSetupFrame
              title=""
              backHref={requestId ? `/proposals?request=${requestId}` : "/proposals"}
              backLabel="Learning paths"
              backAriaLabel="Back to your learning paths"
              onBackClick={() => {
                setLeftLoader(true);
                setCourseScreen("off");
              }}
              mainClassName="preparing-main"
              screenClassName="preparing-screen"
            >
              <PreparingCourse
                {...coursePreparingCopy(request, selectedProposal ?? null, outline)}
                buildPhrase={lessonPhrase}
                courseReady={lessonReady}
                onReady={() => {
                  if (courseHref) {
                    router.replace(courseHref);
                  }
                }}
              />
            </CourseSetupFrame>
          </div>,
          document.body,
        );

  if (courseScreen === "wait") {
    return coursePreparing;
  }

  if (blockingActiveBuild || holdResume) {
    return <CheckingGenerationStatus />;
  }

  if (missing) {
    return (
      <section className="caminos-h">
        <CourseStepLabel step={2} label="Learning path" tight />
        <h2>Choose a way in</h2>
        <p>Start with a question. Learning paths appear once that question is ready.</p>
        <Link className="btn" href="/onboarding?new=1">
          Create a course
          <span className="ar" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  if (pathScreen !== "off") {
    return pathPreparing;
  }

  if (!request) {
    if (failure === "directions") {
      return (
        <StageFailure
          {...stageFailureCopy.directions}
          busy={busy}
          onRetry={() => {
            setBusy(true);
            setPathScreen("wait");
            loadDirections();
          }}
          onBack={() => router.push(`/onboarding?request=${requestId}`)}
        />
      );
    }
    return pathPreparing;
  }

  if (!request.objective?.confirmed) {
    return (
      <section className="caminos-h">
        <CourseStepLabel step={2} label="Learning path" tight />
        <h2>Finish your question first</h2>
        <p>Learning paths are built after your intention is ready.</p>
        <Link className="btn" href={`/onboarding?request=${request.id}`}>
          Back to onboarding
          <span className="ar" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  const set = request.proposals;

  if (failure === "blueprint") {
    return (
      <StageFailure
        {...stageFailureCopy.course}
        busy={busy}
        onRetry={() => {
          void startBlueprint();
        }}
        onBack={() => setFailure(null)}
      />
    );
  }

  return (
    <>
      {coursePreparing}
      {folderOpen ? null : (
        <section className="caminos-h">
          <CourseStepLabel step={2} label="Learning path" tight />
          <h2>One subject. Different ways to understand it.</h2>
          {set?.recommendation_reason ? <p className="reco">{set.recommendation_reason}</p> : null}
        </section>
      )}

      {!set ? null : (
        <Paths
          proposals={set.proposals}
          selectedId={selectedId}
          busy={busy}
          courseId={request.course_id}
          onToggle={togglePath}
          onContinue={startBlueprint}
          onFolderOpenChange={setFolderOpen}
        />
      )}
    </>
  );
}

function Paths({
  proposals,
  selectedId,
  busy,
  courseId,
  onToggle,
  onContinue,
  onFolderOpenChange,
}: {
  proposals: CourseProposal[];
  selectedId: string | null;
  busy: boolean;
  courseId: string | null;
  onToggle: (proposalId: string) => void;
  onContinue: (proposalId?: string) => void;
  onFolderOpenChange: (open: boolean) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<ReturnType<typeof createPathRouteMotion> | null>(null);
  const proposalsRef = useRef(proposals);
  const { bindClose } = usePathsNav();
  const [openId, setOpenId] = useState<string | null>(null);
  const [routeClass, setRouteClass] = useState("");
  const proposalIds = proposals.map((proposal) => proposal.id).join();

  useEffect(() => {
    proposalsRef.current = proposals;
  }, [proposals]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const motion = createPathRouteMotion(root, {
      onOpen: (index) => {
        setOpenId(proposalsRef.current[index]?.id ?? null);
        onFolderOpenChange(true);
      },
      onClose: () => {
        setOpenId(null);
        onFolderOpenChange(false);
      },
      onClass: setRouteClass,
    });
    motionRef.current = motion;
    bindClose(() => motion.close(false));
    return () => {
      bindClose(null);
      motion.dispose();
      motionRef.current = null;
      onFolderOpenChange(false);
    };
  }, [bindClose, onFolderOpenChange, proposalIds]);

  return (
    <>
      <div className={`ae-routes${routeClass ? ` ${routeClass}` : ""}`} ref={rootRef}>
        <div className="caminos">
          {proposals.map((proposal, index) => {
            const tone = folderTone(index);
            const selected = proposal.id === selectedId;
            return (
            <article
              className={`lomo${tone.dark ? " is-dark" : ""}${selected ? " is-selected" : ""}`}
              key={proposal.id}
              style={{
                ["--ae-card-index" as string]: String(index),
                ["--folder" as string]: tone.color,
              }}
            >
              <div
                className="ae-route-open"
                role="button"
                tabIndex={0}
                aria-expanded={openId === proposal.id}
                aria-controls={`ae-route-detail-${proposal.id}`}
                aria-label={`Open learning path: ${proposal.title}`}
                onClick={() => {
                  void motionRef.current?.open(index);
                }}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) {
                    return;
                  }
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    void motionRef.current?.open(index);
                  }
                }}
              >
                <span className="sol folder-tab">
                  <span className="folder-tab-label">
                    <span className="n">{index + 1}</span>
                  </span>
                </span>
                <span className="caja">
                  <span className="abierto">
                    <b>{proposal.title}</b>
                    <span className="sint">{firstSentence(proposal.description)}</span>
                    <button
                      className="marca-path"
                      type="button"
                      aria-pressed={selected}
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggle(proposal.id);
                      }}
                    >
                      <span className="marca-ico" aria-hidden="true">
                        {selected ? "✓" : "+"}
                      </span>
                      {selected ? "Selected" : "Select path"}
                    </button>
                    <span className="pie">
                      <span className="ae-route-meta">
                        {estimateLine(proposal)}
                      </span>
                      <span className="ver">Open learning path</span>
                    </span>
                  </span>
                </span>
              </div>
            </article>
            );
          })}
        </div>
        <div className="ae-route-panels">
          {proposals.map((proposal, index) => {
            const tone = folderTone(index);
            return (
            <article
              className={`ae-route-folder${openId === proposal.id ? " on" : ""}${tone.dark ? " is-dark" : ""}${proposal.id === selectedId ? " is-selected" : ""}`}
              id={`ae-route-detail-${proposal.id}`}
              key={proposal.id}
              inert={openId !== proposal.id}
              aria-labelledby={`ae-route-heading-${proposal.id}`}
              style={{ ["--folder" as string]: tone.color }}
            >
              <span className="folder-tab">
                <span className="folder-tab-label">
                  <span className="n">{index + 1}</span>
                </span>
              </span>
              <div className="ae-route-spread">
                <div className="ae-route-summary">
                  <h3 id={`ae-route-heading-${proposal.id}`} tabIndex={-1}>
                    {proposal.title}
                  </h3>
                  <p>{proposal.description}</p>
                  {proposal.guiding_authors_or_traditions.length > 0 ? (
                    <p className="aut">
                      <span>Authors</span>
                      {proposal.guiding_authors_or_traditions.join(", ")}
                    </p>
                  ) : null}
                  <div className="ae-route-facts">
                    <div>
                      <b>{proposal.estimated_modules}</b>
                      modules
                    </div>
                    {(proposal.estimated_lessons ?? 0) > 0 ? (
                      <div>
                        <b>{proposal.estimated_lessons}</b>
                        lessons
                      </div>
                    ) : null}
                  </div>
                </div>
                <RoutePaper proposal={proposal} />
                <div className="ae-route-actions">
                  <button
                    className="btn ae-route-choose"
                    type="button"
                    disabled={busy}
                    onClick={() => onContinue(proposal.id)}
                  >
                    Choose &amp; Confirm this path
                    <span className="ar" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      </div>
      <div className="cierre-o">
        <div className="acciones">
          {courseId ? (
            <Link className="btn" href={`/courses/${courseId}`}>
              Open your course
              <span className="ar" aria-hidden="true" />
            </Link>
          ) : (
            <button className="btn" type="button" disabled={busy || !selectedId} onClick={() => onContinue()}>
              Generate the course
              <span className="ar" aria-hidden="true" />
            </button>
          )}
          <span className="nota">
            {selectedId ? "This path will shape the course." : "Choose a learning path to continue."}
          </span>
        </div>
      </div>
    </>
  );
}
