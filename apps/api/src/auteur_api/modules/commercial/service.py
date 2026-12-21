"""Checkout, portal, account and webhook application. No DemoStore."""

from __future__ import annotations

import logging
import re

from auteur_api.core.config import settings
from auteur_api.core.errors import ApiError, not_found
from auteur_api.modules.commercial.events import normalize
from auteur_api.modules.commercial.models import (
    AccountRecord,
    CommercialLedger,
    OfferRecord,
)
from auteur_api.modules.commercial.stripe_gateway import StripeGateway

logger = logging.getLogger("auteur_api.commercial")

_UUID = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"
    r"[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)
_SESSION_ID = re.compile(r"^cs_[A-Za-z0-9_]+$")


def list_offers(ledger: CommercialLedger) -> list[OfferRecord]:
    return ledger.list_offers()


def account_for(ledger: CommercialLedger, user_id: str) -> AccountRecord:
    return ledger.account(user_id)


def start_checkout(
    ledger: CommercialLedger,
    gateway: StripeGateway,
    *,
    user_id: str,
    offer_version_id: str,
    request_id: str | None = None,
) -> str:
    offer = ledger.get_offer_version(offer_version_id)
    if offer is None:
        raise not_found("Offer")
    if offer.kind != "one_time":
        raise ApiError(
            "invalid_state",
            "This checkout only accepts a one-time course payment.",
        )
    if not offer.active or not offer.stripe_price_id:
        raise ApiError(
            "commercial_not_configured",
            "This offer is not linked to a Stripe price yet.",
        )
    customer_id = ledger.customer_id(user_id)
    if customer_id is None:
        customer_id = ledger.save_customer(user_id, gateway.create_customer(user_id))
    session_id, client_secret = gateway.create_checkout(
        customer_id=customer_id,
        price_id=offer.stripe_price_id,
        mode="payment",
        return_url=_return_url(request_id),
        user_id=user_id,
        offer_version_id=offer.version_id,
    )
    ledger.save_checkout(
        user_id=user_id,
        offer_version_id=offer.version_id,
        checkout_session_id=session_id,
        mode="payment",
        amount_cents=offer.amount_cents,
        currency=offer.currency,
    )
    return client_secret


def checkout_session_for(
    ledger: CommercialLedger,
    gateway: StripeGateway,
    *,
    user_id: str,
    session_id: str,
) -> dict:
    if not _SESSION_ID.match(session_id):
        raise ApiError("validation_error", "The checkout session id is invalid.")
    session = gateway.retrieve_checkout(session_id)
    owner = (session.get("metadata") or {}).get("user_id") or session.get(
        "client_reference_id"
    )
    customer_id = ledger.customer_id(user_id)
    same_customer = bool(customer_id and session.get("customer") == customer_id)
    if owner != user_id and not same_customer:
        raise not_found("Checkout session")
    return {
        "status": session.get("status") or "",
        "payment_status": session.get("payment_status"),
    }


def start_portal(
    ledger: CommercialLedger, gateway: StripeGateway, *, user_id: str
) -> str:
    customer_id = ledger.customer_id(user_id)
    if customer_id is None:
        raise ApiError(
            "invalid_state",
            "There is no billing profile for this account yet.",
        )
    return gateway.create_portal(
        customer_id=customer_id,
        return_url=f"{settings.public_site_url}/account",
    )


def accept_webhook(
    ledger: CommercialLedger,
    gateway: StripeGateway,
    *,
    payload: bytes,
    signature: str | None,
) -> str:
    event = gateway.construct_event(payload, signature)
    normalized = normalize(event)
    status = ledger.apply_event(normalized)
    if status == "failed":
        logger.info("stripe_event_failed id=%s", normalized.get("event_id"))
        raise ApiError(
            "internal_error",
            "The billing event could not be recorded. It can be retried.",
        )
    return status


def _return_url(request_id: str | None) -> str:
    site = settings.public_site_url
    query = "session_id={CHECKOUT_SESSION_ID}"
    if request_id:
        if not _UUID.match(request_id):
            raise ApiError("validation_error", "The learning request id is invalid.")
        query = f"{query}&request={request_id}"
    return f"{site}/checkout/return?{query}"
