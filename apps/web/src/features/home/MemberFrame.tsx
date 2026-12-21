"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { SiteFooter } from "@/features/landing/SiteFooter";
import "@/features/landing/landing.css";
import "@/features/landing/site-footer.css";
import { getAccountProfile, peekAccountProfile } from "@/lib/api";
import {
  accountStampNow,
  currentUserId,
  peekCurrentUserId,
  readMemberDisplay,
  rememberFetchedAccount,
} from "@/lib/member-display";

import { MemberMobileNav } from "./MemberMobileNav";
import { Portrait } from "./Portrait";
import { RegisteredSessionWatch } from "./RegisteredSessionWatch";
import "./home.css";
import "@/features/course-setup/mobile-chrome.css";

type MemberPage = "home" | "courses" | "profile";

export function MemberFrame({
  current,
  status,
  portraitSrc,
  children,
}: {
  current: MemberPage;
  status: ReactNode;
  portraitSrc?: string | null;
  children: ReactNode;
}) {
  const [fetchedSrc, setFetchedSrc] = useState<string | null>(() => {
    if (portraitSrc !== undefined) {
      return null;
    }
    const account = peekAccountProfile();
    if (account) {
      return account.image_url ?? account.avatar_url;
    }
    const userId = peekCurrentUserId();
    const cached = userId ? readMemberDisplay(userId) : null;
    return cached ? (cached.imageUrl ?? cached.avatarUrl) : null;
  });

  useEffect(() => {
    if (portraitSrc !== undefined) {
      return;
    }
    let cancelled = false;
    void (async () => {
      const knownId = peekCurrentUserId();
      const userId = knownId ?? (await currentUserId());
      const cached = userId ? readMemberDisplay(userId) : null;
      if (cancelled) {
        return;
      }
      if (cached) {
        setFetchedSrc(cached.imageUrl ?? cached.avatarUrl);
      }
      const stamp = accountStampNow();
      try {
        const account = await getAccountProfile();
        if (cancelled || stamp !== accountStampNow()) {
          return;
        }
        setFetchedSrc(account.image_url ?? account.avatar_url);
        if (userId) {
          rememberFetchedAccount(userId, account, stamp);
        }
      } catch {
        if (!cancelled && !cached) {
          setFetchedSrc(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [portraitSrc]);

  const photo = portraitSrc !== undefined ? portraitSrc : fetchedSrc;

  return (
    <div
      className={`landing member ae-has-mobile-nav${
        current === "profile" ? " ae-member-profile" : ""
      }`}
    >
      <RegisteredSessionWatch />
      <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=gambetta@400,401,500&display=swap"
      />
      <header className="topfix">
        <div className="top">
          <nav className="ae-header-links" aria-label="Main navigation">
            <NavLink href="/home" current={current === "home"}>
              Home
            </NavLink>
            <NavLink href="/my-courses" current={current === "courses"}>
              My courses
            </NavLink>
          </nav>
          <Link className="marca" href="/home" aria-label="Auteur Education home">
            <span className="m1">Auteur</span>
            <span className="m2">Education</span>
          </Link>
          <p className="donde">
            <span>{status}</span>
            <Link className="avatar" href="/profile" aria-label="Your profile">
              <Portrait src={photo} />
            </Link>
          </p>
        </div>
      </header>
      {children}
      <MemberMobileNav current={current} />
      <SiteFooter homeHref="/home" sectionPrefix="/?view=landing" />
    </div>
  );
}

function NavLink({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: string;
}) {
  if (current) {
    return (
      <span className="ae-nav-link" aria-current="page">
        {children}
      </span>
    );
  }
  return (
    <Link className="ae-nav-link" href={href}>
      {children}
    </Link>
  );
}
