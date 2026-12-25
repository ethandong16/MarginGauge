import type {
  Attribution,
  BillingChannel,
  CalculationBasis,
  CalculatorMode,
  DiscountType,
  ListingDraft,
  OrderDraft,
  ResultViewModel,
  SharedDraft,
  TargetDraft,
  TargetType,
  TaxScenario,
} from "./components/calculator-types";

const HASH_PREFIX = "#s=";
const MAX_FIELD_LEN = 32;
const MAX_LISTINGS = 20;

const ATTRIBUTIONS = new Set<Attribution>(["none", "offsite-15", "offsite-12", "share-4", "share-intro"]);
const DISCOUNT_TYPES = new Set<DiscountType>(["none", "fixed", "percent"]);
const BILLING_CHANNELS = new Set<BillingChannel>(["external", "etsy"]);
const ORDER_STATUSES = new Set<OrderDraft["orderStatus"]>(["completed", "refunded", "canceled", "chargeback", "protection"]);
const CHANNELS = new Set<OrderDraft["channel"]>(["etsy", "pattern", "square"]);
const LISTING_TYPES = new Set<ListingDraft["listingType"]>(["standard", "private"]);
const INVENTORY_OUTCOMES = new Set<ListingDraft["inventoryOutcome"]>(["sold-out", "remains"]);
const TARGET_TYPES = new Set<TargetType>(["profit", "margin"]);
const TAX_SCENARIOS = new Set<TaxScenario>(["", "none", "custom"]);

const DEFAULT_SHARED_VALUES: SharedDraft = {
  discountType: "none",
  discountValue: "",
  personalization: "",
  shippingCharged: "",
  giftWrap: "",
  attribution: "none",
  confirmsOffsite12: false,
  confirmsShareIntro: false,
  shareIntroEnds: "",
  shopState: "other",
  fulfillmentShipping: "",
  shippingBilling: "external",
  insurance: "",
  insuranceBilling: "external",
  packaging: "",
  labor: "",
  otherCosts: "",
  etsyAds: "",
  etsyAdsInStatement: false,
  manualFeeDebit: "",
  manualFeeCredit: "",
};

const KNOWN_KEYS = new Set([
  "mode",
  "basis",
  "p",
  "q",
  "c",
  "lt",
  "inv",
  "sdo",
  "l",
  "stax",
  "coup",
  "pgo",
  "co",
  "cof",
  "adj",
  "status",
  "ch",
  "qty",
  "tax",
  "tr",
  "tt",
  "tv",
  "disc",
  "dv",
  "pers",
  "ship",
  "gift",
  "attr",
  "c12",
  "csi",
  "sie",
  "st",
  "label",
  "sb",
  "ins",
  "ib",
  "pkg",
  "labor",
  "other",
  "ads",
  "adsSt",
  "md",
  "mc",
]);

function appendIfNonEmpty(params: URLSearchParams, key: string, value: string, defaultValue = ""): void {
  if (value !== defaultValue) {
    params.set(key, value);
  }
}

function appendSharedParams(params: URLSearchParams, draft: SharedDraft): void {
  appendIfNonEmpty(params, "disc", draft.discountType, DEFAULT_SHARED_VALUES.discountType);
  appendIfNonEmpty(params, "dv", draft.discountValue, DEFAULT_SHARED_VALUES.discountValue);
  appendIfNonEmpty(params, "pers", draft.personalization, DEFAULT_SHARED_VALUES.personalization);
  appendIfNonEmpty(params, "ship", draft.shippingCharged, DEFAULT_SHARED_VALUES.shippingCharged);
  appendIfNonEmpty(params, "gift", draft.giftWrap, DEFAULT_SHARED_VALUES.giftWrap);
  appendIfNonEmpty(params, "attr", draft.attribution, DEFAULT_SHARED_VALUES.attribution);
  if (draft.confirmsOffsite12) params.set("c12", "1");
  if (draft.confirmsShareIntro) params.set("csi", "1");
  appendIfNonEmpty(params, "sie", draft.shareIntroEnds, DEFAULT_SHARED_VALUES.shareIntroEnds);
  appendIfNonEmpty(params, "st", draft.shopState, DEFAULT_SHARED_VALUES.shopState);
  appendIfNonEmpty(params, "label", draft.fulfillmentShipping, DEFAULT_SHARED_VALUES.fulfillmentShipping);
  appendIfNonEmpty(params, "sb", draft.shippingBilling, DEFAULT_SHARED_VALUES.shippingBilling);
  appendIfNonEmpty(params, "ins", draft.insurance, DEFAULT_SHARED_VALUES.insurance);
  appendIfNonEmpty(params, "ib", draft.insuranceBilling, DEFAULT_SHARED_VALUES.insuranceBilling);
  appendIfNonEmpty(params, "pkg", draft.packaging, DEFAULT_SHARED_VALUES.packaging);
  appendIfNonEmpty(params, "labor", draft.labor, DEFAULT_SHARED_VALUES.labor);
  appendIfNonEmpty(params, "other", draft.otherCosts, DEFAULT_SHARED_VALUES.otherCosts);
  appendIfNonEmpty(params, "ads", draft.etsyAds, DEFAULT_SHARED_VALUES.etsyAds);
  if (draft.etsyAdsInStatement) params.set("adsSt", "1");
  appendIfNonEmpty(params, "md", draft.manualFeeDebit, DEFAULT_SHARED_VALUES.manualFeeDebit);
  appendIfNonEmpty(params, "mc", draft.manualFeeCredit, DEFAULT_SHARED_VALUES.manualFeeCredit);
}

function readStr(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  if (value === null) return undefined;
  return value.slice(0, MAX_FIELD_LEN);
}

function readEnum<T extends string>(params: URLSearchParams, key: string, allowed: Set<T>): T | undefined {
  const value = params.get(key);
  if (value !== null && allowed.has(value as T)) {
    return value as T;
  }
  return undefined;
}

function applySharedParams(params: URLSearchParams, draft: SharedDraft): void {
  const disc = readEnum(params, "disc", DISCOUNT_TYPES);
  if (disc) draft.discountType = disc;
  const dv = readStr(params, "dv");
  if (dv !== undefined) draft.discountValue = dv;
  const pers = readStr(params, "pers");
  if (pers !== undefined) draft.personalization = pers;
  const ship = readStr(params, "ship");
  if (ship !== undefined) draft.shippingCharged = ship;
  const gift = readStr(params, "gift");
  if (gift !== undefined) draft.giftWrap = gift;
  const attr = readEnum(params, "attr", ATTRIBUTIONS);
  if (attr) draft.attribution = attr;
  if (params.get("c12") === "1") draft.confirmsOffsite12 = true;
  if (params.get("csi") === "1") draft.confirmsShareIntro = true;
  const sie = readStr(params, "sie");
  if (sie !== undefined) draft.shareIntroEnds = sie;
  if (params.get("st") === "texas") draft.shopState = "texas";
  const label = readStr(params, "label");
  if (label !== undefined) draft.fulfillmentShipping = label;
  const sb = readEnum(params, "sb", BILLING_CHANNELS);
  if (sb) draft.shippingBilling = sb;
  const ins = readStr(params, "ins");
  if (ins !== undefined) draft.insurance = ins;
  const ib = readEnum(params, "ib", BILLING_CHANNELS);
  if (ib) draft.insuranceBilling = ib;
  const pkg = readStr(params, "pkg");
  if (pkg !== undefined) draft.packaging = pkg;
  const labor = readStr(params, "labor");
  if (labor !== undefined) draft.labor = labor;
  const other = readStr(params, "other");
  if (other !== undefined) draft.otherCosts = other;
  const ads = readStr(params, "ads");
  if (ads !== undefined) draft.etsyAds = ads;
  if (params.get("adsSt") === "1") draft.etsyAdsInStatement = true;
  const md = readStr(params, "md");
  if (md !== undefined) draft.manualFeeDebit = md;
  const mc = readStr(params, "mc");
  if (mc !== undefined) draft.manualFeeCredit = mc;
}

/** Encode an OrderDraft into a privacy-safe URL hash fragment (`#s=...`). */
export function encodeOrderScenarioHash(draft: OrderDraft): string {
  const params = new URLSearchParams();
  if (draft.basis !== "unit") params.set("basis", draft.basis);

  if (draft.listings.length === 1) {
    const item = draft.listings[0];
    appendIfNonEmpty(params, "p", item.unitPrice, "20.00");
    appendIfNonEmpty(params, "q", item.quantity, "1");
    appendIfNonEmpty(params, "c", item.unitCogs, "5.00");
    appendIfNonEmpty(params, "lt", item.listingType, "standard");
    appendIfNonEmpty(params, "inv", item.inventoryOutcome, "sold-out");
    appendIfNonEmpty(params, "sdo", item.statementDebitOverride, "");
  } else {
    for (const item of draft.listings.slice(0, MAX_LISTINGS)) {
      const packed = [
        item.unitPrice,
        item.quantity,
        item.unitCogs,
        item.listingType === "private" ? "private" : "",
        item.inventoryOutcome === "remains" ? "remains" : "",
        item.statementDebitOverride,
      ].join("~");
      params.append("l", packed);
    }
  }

  appendIfNonEmpty(params, "stax", draft.salesTax, "");
  appendIfNonEmpty(params, "coup", draft.etsyCoupon, "");
  appendIfNonEmpty(params, "pgo", draft.processingGrossOverride, "");
  if (draft.coloradoPhysicalOrder) {
    params.set("co", "1");
    appendIfNonEmpty(params, "cof", draft.coloradoFee, "0.31");
  }
  appendIfNonEmpty(params, "adj", draft.carrierAdjustment, "");
  appendIfNonEmpty(params, "status", draft.orderStatus, "completed");
  appendIfNonEmpty(params, "ch", draft.channel, "etsy");
  appendSharedParams(params, draft);

  const query = params.toString();
  return query ? `${HASH_PREFIX}${query}` : "";
}

/** Encode a TargetDraft into a privacy-safe URL hash fragment (`#s=...`). */
export function encodeTargetScenarioHash(draft: TargetDraft): string {
  const params = new URLSearchParams();
  params.set("mode", "target");
  appendIfNonEmpty(params, "qty", draft.quantity, "1");
  appendIfNonEmpty(params, "c", draft.unitCogs, "5.00");
  appendIfNonEmpty(params, "tax", draft.taxScenario, "");
  appendIfNonEmpty(params, "tr", draft.effectiveTaxRate, "");
  appendIfNonEmpty(params, "tt", draft.targetType, "profit");
  appendIfNonEmpty(params, "tv", draft.targetValue, "10.00");
  appendSharedParams(params, draft);
  return `${HASH_PREFIX}${params.toString()}`;
}

export interface ParsedScenario {
  mode: CalculatorMode;
  orderDraft?: OrderDraft;
  targetDraft?: TargetDraft;
}

/** Parse a `#s=...` URL hash fragment into a calculator mode and draft, or null if absent/invalid. */
export function parseScenarioHash(
  hash: string,
  makeDefaultOrder: () => OrderDraft,
  makeDefaultTarget: () => TargetDraft,
): ParsedScenario | null {
  if (!hash.startsWith(HASH_PREFIX)) return null;
  const raw = hash.slice(HASH_PREFIX.length);
  if (!raw || raw.length > 2048) return null;

  const params = new URLSearchParams(raw);
  let hasKnownKey = false;
  for (const key of params.keys()) {
    if (KNOWN_KEYS.has(key)) {
      hasKnownKey = true;
      break;
    }
  }
  if (!hasKnownKey) return null;

  if (params.get("mode") === "target") {
    const draft = makeDefaultTarget();
    const qty = readStr(params, "qty");
    if (qty !== undefined) draft.quantity = qty;
    const c = readStr(params, "c");
    if (c !== undefined) draft.unitCogs = c;
    const tax = readEnum(params, "tax", TAX_SCENARIOS);
    if (tax !== undefined) draft.taxScenario = tax;
    const tr = readStr(params, "tr");
    if (tr !== undefined) draft.effectiveTaxRate = tr;
    const tt = readEnum(params, "tt", TARGET_TYPES);
    if (tt) draft.targetType = tt;
    const tv = readStr(params, "tv");
    if (tv !== undefined) draft.targetValue = tv;
    applySharedParams(params, draft);
    return { mode: "target", targetDraft: draft };
  }

  const draft = makeDefaultOrder();
  const basis = params.get("basis");
  if (basis === "statement" || basis === "unit") {
    draft.basis = basis as CalculationBasis;
  }

  const packedListings = params.getAll("l").slice(0, MAX_LISTINGS);
  if (packedListings.length > 0) {
    draft.listings = packedListings.map((entry, idx) => {
      const [unitPrice = "20.00", quantity = "1", unitCogs = "5.00", lt = "", inv = "", sdo = ""] = entry
        .split("~")
        .map((part) => part.slice(0, MAX_FIELD_LEN));
      return {
        id: idx === 0 ? "listing-initial" : `listing-${idx + 1}`,
        unitPrice,
        quantity,
        unitCogs,
        listingType: LISTING_TYPES.has(lt as ListingDraft["listingType"])
          ? (lt as ListingDraft["listingType"])
          : "standard",
        inventoryOutcome: INVENTORY_OUTCOMES.has(inv as ListingDraft["inventoryOutcome"])
          ? (inv as ListingDraft["inventoryOutcome"])
          : "sold-out",
        statementDebitOverride: sdo,
      };
    });
  } else {
    const first = draft.listings[0];
    const p = readStr(params, "p");
    if (p !== undefined) first.unitPrice = p;
    const q = readStr(params, "q");
    if (q !== undefined) first.quantity = q;
    const c = readStr(params, "c");
    if (c !== undefined) first.unitCogs = c;
    const lt = readEnum(params, "lt", LISTING_TYPES);
    if (lt) first.listingType = lt;
    const inv = readEnum(params, "inv", INVENTORY_OUTCOMES);
    if (inv) first.inventoryOutcome = inv;
    const sdo = readStr(params, "sdo");
    if (sdo !== undefined) first.statementDebitOverride = sdo;
  }

  const stax = readStr(params, "stax");
  if (stax !== undefined) draft.salesTax = stax;
  const coup = readStr(params, "coup");
  if (coup !== undefined) draft.etsyCoupon = coup;
  const pgo = readStr(params, "pgo");
  if (pgo !== undefined) draft.processingGrossOverride = pgo;
  if (params.get("co") === "1") {
    draft.coloradoPhysicalOrder = true;
    const cof = readStr(params, "cof");
    if (cof !== undefined) draft.coloradoFee = cof;
  }
  const adj = readStr(params, "adj");
  if (adj !== undefined) draft.carrierAdjustment = adj;
  const status = readEnum(params, "status", ORDER_STATUSES);
  if (status) draft.orderStatus = status;
  const ch = readEnum(params, "ch", CHANNELS);
  if (ch) draft.channel = ch;

  applySharedParams(params, draft);
  return { mode: "order", orderDraft: draft };
}

/** Build a clean plain-text breakdown summary for sharing in seller communities. */
export function formatResultSummaryText(
  mode: CalculatorMode,
  result: ResultViewModel,
  shareUrl: string,
): string {
  const modeTitle = mode === "order" ? "Etsy Order Profit Estimate" : "Etsy Target Price Estimate";
  const lines: string[] = [
    `${modeTitle} (${result.eyebrow}: ${result.headline})`,
    result.description,
    "",
    ...result.metrics.map((m) => `- ${m.label}: ${m.value}`),
  ];

  for (const section of result.sections) {
    lines.push("", `${section.title}:`);
    for (const line of section.lines) {
      if (line.kind === "total" || section.title.includes("fees")) {
        lines.push(`  ${line.label}: ${line.amount}`);
      }
    }
  }

  lines.push("", `Adjust this US Etsy scenario locally: ${shareUrl}`);
  return lines.join("\n");
}
