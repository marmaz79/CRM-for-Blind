import os
import stripe
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent / ".env")
stripe.api_key = os.environ["STRIPE_SECRET_KEY"]

CATALOG = [
    {
        "emergent_product_id": "nexus_pro",
        "name": "Nexus CRM Pro",
        "tax_code": "txcd_10103001",
        "prices": [{"lookup_key": "pro_monthly", "amount": 3900, "currency": "eur", "interval": "month"}],
    },
    {
        "emergent_product_id": "nexus_agenzia",
        "name": "Nexus CRM Agenzia",
        "tax_code": "txcd_10103001",
        "prices": [{"lookup_key": "agenzia_monthly", "amount": 9900, "currency": "eur", "interval": "month"}],
    },
]


def ensure_tax_settings():
    s = stripe.tax.Settings.retrieve()
    if s.head_office and getattr(s.head_office, "address", None):
        return
    stripe.tax.Settings.modify(
        head_office={"address": {"country": "IT", "line1": "Via Roma 1", "city": "Milano", "postal_code": "20121"}},
        defaults={"tax_behavior": "exclusive"},
    )


def get_or_create_product(entry):
    for p in stripe.Product.list(active=True).auto_paging_iter():
        if p.to_dict().get("metadata", {}).get("emergent_product_id") == entry["emergent_product_id"]:
            return p
    return stripe.Product.create(
        name=entry["name"], tax_code=entry["tax_code"],
        metadata={"managed_by": "emergent", "emergent_product_id": entry["emergent_product_id"]},
    )


def ensure_price(product, p):
    existing = stripe.Price.list(lookup_keys=[p["lookup_key"]], active=True, limit=1).data
    if existing and (existing[0].unit_amount != p["amount"] or existing[0].currency != p["currency"]):
        stripe.Price.modify(existing[0].id, active=False)
        existing = []
    if not existing:
        kwargs = dict(product=product.id, unit_amount=p["amount"], currency=p["currency"],
                      lookup_key=p["lookup_key"], transfer_lookup_key=True)
        if p.get("interval"):
            kwargs["recurring"] = {"interval": p["interval"]}
        stripe.Price.create(**kwargs)
        print("created price", p["lookup_key"])
    else:
        print("price ok", p["lookup_key"])


if __name__ == "__main__":
    ensure_tax_settings()
    for entry in CATALOG:
        product = get_or_create_product(entry)
        for p in entry["prices"]:
            ensure_price(product, p)
    print("done")
