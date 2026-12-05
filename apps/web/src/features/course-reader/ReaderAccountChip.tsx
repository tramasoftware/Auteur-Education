"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Portrait } from "@/features/home/Portrait";
import { getAccountProfile, peekAccountProfile, type AccountProfile } from "@/lib/api";
import { peekCurrentUserId, readMemberDisplay } from "@/lib/member-display";

type Chip = {
  name: string;
  photo: string | null;
};

function displayName(first: string | null, last: string | null): string {
  const fullName = [first, last]
    .map((part) => part?.trim() ?? "")
    .filter(Boolean)
    .join(" ");
  return fullName || "Account";
}

function chipFromProfile(profile: AccountProfile): Chip {
  return {
    name: displayName(profile.first_name, profile.last_name),
    photo: profile.image_url ?? profile.avatar_url,
  };
}

function chipOnHand(): Chip | null {
  const profile = peekAccountProfile();
  if (profile) {
    return chipFromProfile(profile);
  }
  const userId = peekCurrentUserId();
  const cached = userId ? readMemberDisplay(userId) : null;
  if (!cached) {
    return null;
  }
  return {
    name: displayName(cached.firstName, cached.lastName),
    photo: cached.imageUrl ?? cached.avatarUrl,
  };
}

/** Name and portrait in the course-reader header. Both open the profile. */
export function ReaderAccountChip() {
  const [chip, setChip] = useState<Chip | null>(() => chipOnHand());

  useEffect(() => {
    let cancelled = false;
    getAccountProfile().then(
      (profile) => {
        if (!cancelled) {
          setChip(chipFromProfile(profile));
        }
      },
      () => {
        if (!cancelled && !chipOnHand()) {
          setChip(null);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  if (!chip) {
    return null;
  }

  return (
    <Link className="reader-account" href="/profile" aria-label={`${chip.name}, your profile`}>
      <span className="reader-account-name">{chip.name}</span>
      <span className="avatar">
        <Portrait src={chip.photo} alt="" />
      </span>
    </Link>
  );
}
