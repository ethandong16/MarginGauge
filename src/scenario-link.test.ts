import { describe, expect, it } from "vitest";
import { calculateOrder } from "./domain/calculator";
import { DEFAULT_US_CONTEXT } from "./domain/types";
import type { OrderDraft, TargetDraft } from "./components/calculator-types";
import {
  encodeOrderScenarioHash,
  encodeTargetScenarioHash,
  formatResultSummaryText,
  parseScenarioHash,
} from "./scenario-link";

const makeDefaultOrder = (): OrderDraft => ({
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
  basis: "unit",
  listings: [
    {
      id: "listing-initial",
      unitPrice: "20.00",
      quantity: "1",
      unitCogs: "5.00",
      listingType: "standard",
      inventoryOutcome: "sold-out",
      statementDebitOverride: "",
    },
  ],
  etsyCoupon: "",
  salesTax: "",
  processingGrossOverride: "",
  coloradoPhysicalOrder: false,
  coloradoFee: "0.31",
  carrierAdjustment: "",
  orderStatus: "completed",
  channel: "etsy",
});

const makeDefaultTarget = (): TargetDraft => ({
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
  quantity: "1",
  unitCogs: "5.00",
  taxScenario: "",
  effectiveTaxRate: "",
  targetType: "profit",
  targetValue: "10.00",
});

describe("privacy-safe scenario URL fragment codec", () => {
  it("encodes default order to an empty hash", () => {
    expect(encodeOrderScenarioHash(makeDefaultOrder())).toBe("");
  });

  it("round-trips the G4 shipping example and reproduces $16.13 profit", () => {
    const hash = "#s=p=30.00&c=10.00&ship=6.00&label=5.00&pkg=1.00";
    const parsed = parseScenarioHash(hash, makeDefaultOrder, makeDefaultTarget);
    expect(parsed?.mode).toBe("order");
    expect(parsed?.orderDraft?.listings[0].unitPrice).toBe("30.00");
    expect(parsed?.orderDraft?.shippingCharged).toBe("6.00");
    expect(parsed?.orderDraft?.fulfillmentShipping).toBe("5.00");
    expect(parsed?.orderDraft?.packaging).toBe("1.00");

    const calc = calculateOrder({
      context: { ...DEFAULT_US_CONTEXT },
      listings: [
        {
          unitListPriceCents: Number(parsed!.orderDraft!.listings[0].unitPrice) * 100,
          quantity: 1,
          unitCogsCents: Number(parsed!.orderDraft!.listings[0].unitCogs) * 100,
        },
      ],
      discount: { kind: "none" },
      personalizationCents: 0,
      giftWrapCents: 0,
      salesTaxCents: 0,
      shippingChargedCents: Number(parsed!.orderDraft!.shippingCharged) * 100,
      costs: {
        fulfillmentShipping: { amountCents: 500, billingChannel: "external" },
        packaging: { amountCents: 100, billingChannel: "external" },
      },
      attribution: "none",
    });
    expect(calc.ok).toBe(true);
    if (calc.ok) {
      expect(calc.value.unitEconomics.contributionProfitCents).toBe(1613);
    }

    expect(encodeOrderScenarioHash(parsed!.orderDraft!)).toBe(hash);
  });

  it("round-trips multi-listing statement orders and target-price drafts", () => {
    const order = makeDefaultOrder();
    order.basis = "statement";
    order.attribution = "offsite-12";
    order.confirmsOffsite12 = true;
    order.listings.push({
      id: "listing-2",
      unitPrice: "15.00",
      quantity: "2",
      unitCogs: "4.00",
      listingType: "private",
      inventoryOutcome: "remains",
      statementDebitOverride: "1",
    });
    const orderHash = encodeOrderScenarioHash(order);
    const parsedOrder = parseScenarioHash(orderHash, makeDefaultOrder, makeDefaultTarget);
    expect(parsedOrder?.orderDraft?.basis).toBe("statement");
    expect(parsedOrder?.orderDraft?.attribution).toBe("offsite-12");
    expect(parsedOrder?.orderDraft?.confirmsOffsite12).toBe(true);
    expect(parsedOrder?.orderDraft?.listings).toHaveLength(2);
    expect(parsedOrder?.orderDraft?.listings[1].listingType).toBe("private");

    const target = makeDefaultTarget();
    target.taxScenario = "custom";
    target.effectiveTaxRate = "8.25";
    target.targetType = "margin";
    target.targetValue = "35";
    const targetHash = encodeTargetScenarioHash(target);
    const parsedTarget = parseScenarioHash(targetHash, makeDefaultOrder, makeDefaultTarget);
    expect(parsedTarget?.mode).toBe("target");
    expect(parsedTarget?.targetDraft?.taxScenario).toBe("custom");
    expect(parsedTarget?.targetDraft?.effectiveTaxRate).toBe("8.25");
    expect(parsedTarget?.targetDraft?.targetType).toBe("margin");
  });

  it("rejects empty, unknown, or oversized fragments safely", () => {
    expect(parseScenarioHash("", makeDefaultOrder, makeDefaultTarget)).toBeNull();
    expect(parseScenarioHash("#calculator", makeDefaultOrder, makeDefaultTarget)).toBeNull();
    expect(parseScenarioHash("#s=unknown=1", makeDefaultOrder, makeDefaultTarget)).toBeNull();
    expect(parseScenarioHash(`#s=${"a".repeat(2100)}`, makeDefaultOrder, makeDefaultTarget)).toBeNull();
  });

  it("formats a clean plain-text breakdown with the local share URL", () => {
    const text = formatResultSummaryText(
      "order",
      {
        eyebrow: "Estimated contribution profit",
        headline: "$16.13",
        headlineLabel: "After marketplace fees and variable costs",
        description: "$32.13 remains after net Etsy marketplace fees.",
        metrics: [{ label: "Contribution margin", value: "44.81%" }],
        sections: [
          {
            title: "Order revenue",
            lines: [{ label: "Seller gross order revenue", amount: "$36.00", kind: "total" }],
          },
          {
            title: "Net Etsy marketplace fees",
            lines: [{ label: "Net Etsy fees", amount: "−$3.87", kind: "total" }],
          },
        ],
        catalogId: "etsy-us-2026-09-03.1",
        contractVersion: "1.0.0",
        notices: [],
      },
      "https://margin-gauge.com/etsy-profit-calculator/#s=p=30.00",
    );
    expect(text).toContain("$16.13");
    expect(text).toContain("44.81%");
    expect(text).toContain("https://margin-gauge.com/etsy-profit-calculator/#s=p=30.00");
  });
});
