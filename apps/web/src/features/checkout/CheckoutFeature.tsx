"use client";

import { loadStripe, type StripeEmbeddedCheckout } from "@stripe/stripe-js";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { money, planCopy } from "./money";

import { ApiError, billing, type BillingOffer } from "@/lib/api";
import { isAnonymousClaim } from "@/lib/auth/claims";
import { createClient } from "@/lib/supabase/browser";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

type CheckoutFeatureProps = {
  declined?: boolean;
};

export function CheckoutFeature({ declined = false }: CheckoutFeatureProps) {
  const router = useRouter();
  const params = useSearchParams();
  const requestId = params.get("request");
  const [offers, setOffers] = useState<BillingOffer[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const checkoutRef = useRef<StripeEmbeddedCheckout | null>(null);

  const selected = useMemo(
    () => offers?.find((offer) => offer.version_id === selectedId) ?? null,
    [offers, selectedId],
  );

  useEffect(() => {
    let cancelled = false;
    void billing.offers().then(
      (body) => {
        if (cancelled) {
          return;
        }
        const next = body.offers.filter((offer) => offer.kind === "one_time");
        setOffers(next);
        setSelectedId((current) => current ?? next[0]?.version_id ?? null);
      },
      (error: unknown) => {
        if (!cancelled) {
          setOffers([]);
          setMessage(
            error instanceof ApiError ? error.message : "Plans could not be loaded.",
          );
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      checkoutRef.current?.destroy();
      checkoutRef.current = null;
    };
  }, []);

  const checkoutHref = requestId
    ? `/checkout?request=${encodeURIComponent(requestId)}`
    : "/checkout";

  const startPayment = async () => {
    if (!selected) {
      return;
    }
    setMessage(null);
    const supabase = createClient();
    const { data } = await supabase.auth.getClaims();
    if (isAnonymousClaim(data?.claims as Record<string, unknown> | undefined)) {
      const next = requestId
        ? `/checkout?request=${encodeURIComponent(requestId)}`
        : "/checkout";
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    if (!selected.checkout_ready) {
      setMessage("Checkout opens after a sandbox price id is stored for this plan.");
      return;
    }
    if (!publishableKey.startsWith("pk_")) {
      setMessage("Checkout is not configured in this environment.");
      return;
    }
    setPaying(true);
  };

  useEffect(() => {
    if (!paying || !selected) {
      return;
    }
    let cancelled = false;
    const mountCheckout = async () => {
      try {
        checkoutRef.current?.destroy();
        checkoutRef.current = null;
        const stripe = await loadStripe(publishableKey);
        if (!stripe || cancelled) {
          throw new Error("stripe");
        }
        const checkout = await stripe.createEmbeddedCheckoutPage({
          fetchClientSecret: async () => {
            const session = await billing.checkout(selected.version_id, requestId);
            return session.client_secret;
          },
        });
        if (cancelled) {
          checkout.destroy();
          return;
        }
        checkoutRef.current = checkout;
        if (mountRef.current) {
          checkout.mount(mountRef.current);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        setPaying(false);
        if (error instanceof ApiError && error.status === 401) {
          router.push(`/login?next=${encodeURIComponent(checkoutHref)}`);
          return;
        }
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Checkout could not start.",
        );
        if (!declined) {
          const declinedHref = requestId
            ? `/checkout/declined?request=${encodeURIComponent(requestId)}`
            : "/checkout/declined";
          router.push(declinedHref);
        }
      }
    };
    void mountCheckout();
    return () => {
      cancelled = true;
    };
  }, [checkoutHref, declined, paying, requestId, router, selected]);

  const copy = selected ? planCopy(selected.code) : null;

  return (
    <div className="checkout-sheet">
      <div className="checkout-grid">
        <section className="checkout-form">
          {declined ? (
            <div className="checkout-alert" role="alert">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="10" cy="10" r="8.2" />
                <path d="M10 5.6v5.2M10 13.6v.4" strokeLinecap="round" />
              </svg>
              <div>
                <b>Your payment was declined.</b>
                <p>
                  You have not been charged. Try another card or payment method to
                  unlock this course.
                </p>
              </div>
            </div>
          ) : null}
          <h1>{declined ? "Payment declined" : "Unlock your course"}</h1>
          <p className="sub">
            Pay once for a single course or a pack of three. VAT included.
          </p>

          <div className="checkout-block">
            <h2>
              <span>1</span>Choose a plan
            </h2>
            {offers === null ? <p className="checkout-note">Loading plans.</p> : null}
            {offers && offers.length === 0 && !message ? (
              <p className="checkout-note">No plans are available in this environment.</p>
            ) : null}
            <div className="checkout-plans">
              {(offers ?? []).map((offer) => {
                const plan = planCopy(offer.code);
                return (
                  <label className="checkout-plan" key={offer.version_id}>
                    <input
                      type="radio"
                      name="plan"
                      value={offer.version_id}
                      checked={selectedId === offer.version_id}
                      onChange={() => {
                        setSelectedId(offer.version_id);
                        setPaying(false);
                        checkoutRef.current?.destroy();
                        checkoutRef.current = null;
                      }}
                    />
                    <span>
                      <b>{plan.title}</b>
                      <small>{plan.detail}</small>
                    </span>
                    <span className="price">{money(offer.amount_cents, offer.currency)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="checkout-block">
            <h2>
              <span>2</span>Payment
            </h2>
            {message ? <p className="checkout-note">{message}</p> : null}
            {paying ? (
              <div className="checkout-pay" ref={mountRef} />
            ) : (
              <button
                className="btn wide"
                type="button"
                disabled={!selected}
                onClick={() => void startPayment()}
              >
                {declined ? "Try payment again" : "Continue to payment"}
                <span className="ar" aria-hidden="true" />
              </button>
            )}
            <p className="checkout-secure">
              Payment is processed by Stripe. Auteur does not store your card details.
            </p>
            {declined ? (
              <p className="checkout-note">
                <Link href={checkoutHref}>Back to unlock course</Link>
              </p>
            ) : null}
          </div>
        </section>

        <aside className="checkout-summary" aria-label="Order summary">
          <h2>Your order</h2>
          <p className="checkout-line">
            <span>{copy ? `${copy.title}, one-time payment` : "Choose a plan"}</span>
            <b>{selected ? money(selected.amount_cents, selected.currency) : "—"}</b>
          </p>
          <p className="checkout-line">
            <span>
              {selected
                ? `${selected.credits} ${selected.credits === 1 ? "course" : "courses"}`
                : "Courses included"}
            </span>
            <b>{selected ? selected.credits : "—"}</b>
          </p>
          <p className="checkout-line total">
            <span>
              Total
              <small>USD · VAT included</small>
            </span>
            <b>{selected ? money(selected.amount_cents, selected.currency) : "—"}</b>
          </p>
          <div className="checkout-includes">
            <p>
              <CheckIcon />
              <span>A complete custom course with verified sources</span>
            </p>
            <p>
              <CheckIcon />
              <span>Lessons, synthesis, and a knowledge check</span>
            </p>
            <p>
              <CheckIcon />
              <span>One-time payment. No subscription.</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path
        d="M3 8.5l3.2 3L13 4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
