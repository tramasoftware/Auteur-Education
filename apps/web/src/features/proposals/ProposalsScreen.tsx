"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { CourseSetupFrame, CourseSetupModal } from "@/features/course-setup/CourseSetupFrame";
import { learningRequests } from "@/lib/api";
import { peekLearningRequest, rememberLearningRequest } from "@/lib/session";
import type { LearningRequest } from "@/types/generator";

import "./proposals.css";

type PathsNavValue = {
  folderOpen: boolean;
  setFolderOpen: (open: boolean) => void;
  closeFolder: () => void;
  bindClose: (close: (() => void) | null) => void;
};

const PathsNavContext = createContext<PathsNavValue | null>(null);

export function usePathsNav() {
  const value = useContext(PathsNavContext);
  if (!value) {
    throw new Error("usePathsNav must be used within ProposalsScreen");
  }
  return value;
}

function useLearningRequest(requestId: string | null): LearningRequest | null {
  const cached = requestId ? peekLearningRequest(requestId) : null;
  const [fetched, setFetched] = useState<LearningRequest | null>(null);

  useEffect(() => {
    if (!requestId || peekLearningRequest(requestId)) {
      return;
    }
    let cancelled = false;
    learningRequests.get(requestId).then(
      (next) => {
        if (cancelled) {
          return;
        }
        rememberLearningRequest(next);
        setFetched(next);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  if (cached) {
    return cached;
  }
  return fetched?.id === requestId ? fetched : null;
}

export function ProposalsScreen({ children }: { children: ReactNode }) {
  const [folderOpen, setFolderOpen] = useState(false);
  const closeRef = useRef<(() => void) | null>(null);
  const bindClose = useCallback((close: (() => void) | null) => {
    closeRef.current = close;
  }, []);
  const closeFolder = useCallback(() => {
    closeRef.current?.();
  }, []);
  const nav = useMemo(
    () => ({ folderOpen, setFolderOpen, closeFolder, bindClose }),
    [folderOpen, closeFolder, bindClose],
  );

  return (
    <PathsNavContext.Provider value={nav}>
      <ProposalsChrome folderOpen={folderOpen} onCloseFolder={closeFolder}>
        {children}
      </ProposalsChrome>
    </PathsNavContext.Provider>
  );
}

function ProposalsChrome({
  children,
  folderOpen,
  onCloseFolder,
}: {
  children: ReactNode;
  folderOpen: boolean;
  onCloseFolder: () => void;
}) {
  const router = useRouter();
  const requestId = useSearchParams().get("request");
  const request = useLearningRequest(requestId);
  const [confirmBack, setConfirmBack] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const canRevisePrecision =
    request?.precision.needs_precision === true &&
    (request.state === "proposals_ready" || request.state === "proposal_selected");
  const reviseHref = requestId
    ? `/onboarding?request=${requestId}&revise=precision`
    : "/onboarding";
  const pathsHref = requestId ? `/proposals?request=${requestId}` : "/proposals";
  const showBack = folderOpen || canRevisePrecision;

  useEffect(() => {
    if (!confirmBack) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmBack(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmBack]);

  return (
    <CourseSetupFrame
      title="Your learning path"
      showBack={showBack}
      backHref={folderOpen ? pathsHref : reviseHref}
      backLabel={folderOpen ? "Back to learning paths" : "Back"}
      backAriaLabel={folderOpen ? "Back to learning paths" : "Back to your focus"}
      backClassName={folderOpen ? "is-path-back" : undefined}
      onBackClick={(event) => {
        event.preventDefault();
        if (folderOpen) {
          onCloseFolder();
          return;
        }
        setConfirmBack(true);
      }}
      mainClassName="paths-main"
      screenClassName="proposals-screen"
    >
      {children}
      {confirmBack ? (
        <CourseSetupModal>
        <div className="reform-modal">
          <button
            className="reform-backdrop"
            type="button"
            aria-label="Close dialog"
            onClick={() => setConfirmBack(false)}
          />
          <div
            className="reform-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
          >
            <h2 id={titleId}>Change your focus?</h2>
            <p id={descriptionId}>
              Another focus replaces these learning paths. The same focus keeps the
              paths you already have.
            </p>
            <div className="acciones">
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setConfirmBack(false);
                  router.push(reviseHref);
                }}
              >
                Choose another focus
              </button>
              <button
                className="btn fantasma"
                type="button"
                onClick={() => setConfirmBack(false)}
              >
                Keep these paths
              </button>
            </div>
          </div>
        </div>
        </CourseSetupModal>
      ) : null}
    </CourseSetupFrame>
  );
}
