export const SITE_ORIGIN = "https://margin-gauge.com";
export const CALCULATOR_PATH = "/etsy-profit-calculator/";
export const CANONICAL_URL = `${SITE_ORIGIN}${CALCULATOR_PATH}`;

export const SITE_METADATA = {
  name: "MarginGauge",
  pageTitle: "Etsy Profit Calculator for US Sellers (2027 Fees & Target Price) | MarginGauge",
  heading: "Etsy Profit Calculator for US Sellers",
  description:
    "Free 2027 US Etsy profit and fee calculator: model 6.5% transaction fees, 3% + $0.25 processing on sales tax, shipping, Offsite Ads ($100 cap), Share & Save, and target price.",
  locale: "en_US",
  language: "en",
  canonicalUrl: CANONICAL_URL,
  rateCatalogId: "etsy-us-2026-09-03.1",
  calculationContractVersion: "1.0.0",
  ratesVerifiedAt: "2026-12-25",
  ratesVerifiedLabel: "Rates verified Dec 25, 2026",
  scopeLabel: "US bank account and USD only",
  disclaimer:
    "Estimate only. MarginGauge is independent of Etsy and does not provide accounting, tax, or legal advice.",
} as const;
