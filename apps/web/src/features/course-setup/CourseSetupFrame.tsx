"use client";

import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { JourneyFrame, useJourneyStepValue } from "@/components/layout";
import { MemberMobileNav } from "@/features/home/MemberMobileNav";
import { SiteFooter } from "@/features/landing/SiteFooter";
import { accountSession } from "@/lib/auth/claims";
import { createClient } from "@/lib/supabase/browser";
import "@/features/landing/landing.css";
import "@/features/landing/site-footer.css";
import "@/features/onboarding/onboarding.css";
import "./generation-viewport.css";
import "./mobile-chrome.css";

const GENERATION_SCREENS = new Set(["onboarding-screen", "proposals-screen"]);

const CourseSetupPortalContext = createContext<HTMLElement | null>(null);

/** Dialogs must sit outside the scaled column so they cover the viewport. */
export function CourseSetupModal({ children }: { children: ReactNode }) {
  const host = useContext(CourseSetupPortalContext);
  if (!host) {
    return children;
  }
  return createPortal(children, host);
}

type CourseSetupFrameProps = {
  children: ReactNode;
  /** Right-hand screen title. Omitted on onboarding, where it follows the step. */
  title?: ReactNode;
  /** Course reader wordmark goes home once a registered session is known. */
  memberHome?: boolean;
  backHref?: string;
  backLabel?: string;
  backAriaLabel?: string;
  /** When false, the header keeps the slot and shows no control. */
  showBack?: boolean;
  /** Runs with the back link, for example to leave a loading overlay. */
  onBackClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  backClassName?: string;
  mainClassName?: string;
  screenClassName?: string;
  /** Public footer chrome; omitted during onboarding, proposals, and Blueprint. */
  showFooter?: boolean;
  /**
   * Reader and outline keep the member destinations. Hidden from 921px up.
   */
  mobileNav?: "home" | "courses";
};

function useMemberLogoHref(enabled: boolean): string {
  const [href, setHref] = useState("/");

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    createClient()
      .auth.getClaims()
      .then(({ data, error }) => {
        if (cancelled) {
          return;
        }
        const session = accountSession(
          error ? undefined : (data?.claims as Record<string, unknown> | undefined),
        );
        setHref(session.status === "registered" ? "/home" : "/");
      })
      .catch(() => {
        if (!cancelled) {
          setHref("/");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return enabled ? href : "/";
}

function ScreenTitle({ title }: { title?: ReactNode }) {
  const step = useJourneyStepValue();
  if (title !== undefined && typeof title !== "string") {
    return <div className="donde donde-account">{title}</div>;
  }
  const resolvedTitle =
    title ??
    (!step || step.hidden || step.substepLabel === "Initial form"
      ? "Your question"
      : step.substepLabel);
  return <p className="donde">{resolvedTitle}</p>;
}

/**
 * Shared chrome for the course-setup sequence. The prototype repeats this
 * header and footer in each document; the label on the right and the back
 * link change with the screen.
 */
export function CourseSetupFrame({
  children,
  title,
  memberHome = false,
  backHref = "/",
  backLabel = "Exit",
  backAriaLabel = "Exit course setup",
  showBack = true,
  onBackClick,
  backClassName,
  mainClassName = "question-main",
  screenClassName,
  showFooter = false,
  mobileNav,
}: CourseSetupFrameProps) {
  const logoHref = useMemberLogoHref(memberHome);
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);
  const scaleContent = screenClassName ? GENERATION_SCREENS.has(screenClassName) : false;
  return (
    <CourseSetupPortalContext.Provider value={portalHost}>
      <div
        className={`landing course-setup${mobileNav ? " ae-has-mobile-nav" : ""}${screenClassName ? ` ${screenClassName}` : ""}`}
      >
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=gambetta@400,401,500&display=swap"
        />
        <JourneyFrame bare>
          <header className="topfix">
            <div className="top">
              {showBack ? (
                <Link
                  className={backClassName ? `back ${backClassName}` : "back"}
                  href={backHref}
                  aria-label={backAriaLabel}
                  onClick={onBackClick}
                >
                  <span className="ar izq" aria-hidden="true" />
                  <span className="txt">{backLabel}</span>
                </Link>
              ) : (
                <span className="back" aria-hidden="true" />
              )}
              <Link
                className="marca"
                href={logoHref}
                aria-label={logoHref === "/home" ? "Auteur Education home" : "Auteur Education"}
              >
                <span className="m1">Auteur</span>
                <span className="m2">Education</span>
              </Link>
              <ScreenTitle title={title} />
            </div>
          </header>
          <main className={mainClassName}>
            {scaleContent ? <div className="gen-scale">{children}</div> : children}
          </main>
          <div ref={setPortalHost} className="gen-portals" />
          {mobileNav ? <MemberMobileNav current={mobileNav} /> : null}
          {showFooter ? (
            <SiteFooter homeHref={logoHref} sectionPrefix="/?view=landing" />
          ) : null}
        </JourneyFrame>
      </div>
    </CourseSetupPortalContext.Provider>
  );
}
