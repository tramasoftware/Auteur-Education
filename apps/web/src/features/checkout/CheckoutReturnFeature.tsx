"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError, billing } from "@/lib/api";

const POLL_MS = 1500;
const MAX_TRIES = 12;

export function CheckoutReturnFeature() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const requestId = params.get("request");
  const [message, setMessage] = useState("Checking the recorded payment.");

  useEffect(() => {
    let cancelled = false;
    let tries = 0;
    const declined = requestId
      ? `/checkout/declined?request=${encodeURIComponent(requestId)}`
      : "/checkout/declined";
    const resume = requestId
      ? `/proposals?request=${encodeURIComponent(requestId)}&resume=1`
      : "/account?checkout=return";

    const tick = async () => {
      tries += 1;
      try {
        if (sessionId) {
          const session = await billing.checkoutSession(sessionId);
          if (session.status === "open" || session.payment_status === "unpaid") {
            if (!cancelled) {
              router.replace(declined);
            }
            return;
          }
        }
        const account = await billing.account();
        if (account.balance >= 1) {
          if (!cancelled) {
            router.replace(resume);
          }
          return;
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          const next = requestId
            ? `/checkout/return?session_id=${encodeURIComponent(sessionId ?? "")}&request=${encodeURIComponent(requestId)}`
            : "/checkout/return";
          router.replace(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
      }
      if (tries >= MAX_TRIES) {
        if (!cancelled) {
          setMessage(
            "The payment is not recorded yet. Credits appear only after Stripe confirms it.",
          );
        }
        return;
      }
      window.setTimeout(() => {
        if (!cancelled) {
          void tick();
        }
      }, POLL_MS);
    };

    void tick();
    return () => {
      cancelled = true;
    };
  }, [requestId, router, sessionId]);

  return (
    <div className="checkout-sheet">
      <section className="checkout-form">
        <h1>Confirming your payment</h1>
        <p className="sub">{message}</p>
      </section>
    </div>
  );
}
