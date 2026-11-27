/**
 * Gift catalogue and limits for the donation page, shared by the form in the
 * browser (components/site/DonateForm.tsx) and the checkout route on the
 * server (app/api/donate/checkout), so the total a donor sees is the total
 * they are charged. The server never trusts a total sent by the browser: it
 * recomputes it here.
 *
 * All amounts are Canadian dollars.
 */

export const CENTER_PRICE = 3600;

/** A center reaches about 300 students over ten years. */
export const STUDENTS_PER_CENTER = 300;

/** The five parts of a center. Together they add up to CENTER_PRICE. */
export const PARTS = [
  { id: "furniture", label: "Furniture, carpet, drapes and shelves", price: 850 },
  { id: "materials", label: "Montessori learning materials", price: 850 },
  { id: "technology", label: "Technology / Smart TV", price: 700 },
  { id: "training", label: "Teacher training and ongoing center support", price: 600 },
  { id: "scholarships", label: "Student scholarships", price: 600 },
] as const;

export type PartId = (typeof PARTS)[number]["id"];

export const GIFT_LIMITS = {
  /** Smallest gift, CAD. */
  min: 1,
  /** Largest gift through the online form, CAD. Larger gifts are arranged by email. */
  max: 10000,
  /** Highest value a "number of centers" stepper can reach; `max` still applies. */
  maxCenters: 10,
};

export const PRESETS = [25, 50, 100, 250];

export type GiftOption = "center" | "parts" | "any";
export type Frequency = "once" | "monthly";

export type GiftSelection = {
  option: GiftOption;
  /** center, parts */
  centers?: number;
  /** parts */
  parts?: string[];
  /** parts: an optional extra gift */
  otherAmount?: number;
  /** any */
  amount?: number;
  /** any (the other options are always one-time) */
  frequency?: Frequency;
};

export type PricedGift = {
  items: { label: string; amount: number }[];
  total: number;
  frequency: Frequency;
  errors: string[];
};

const cents = (n: unknown) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v * 100) / 100 : NaN;
};

/** Turn a selection into line items and a total, with any reason it cannot be charged. */
export function priceGift(selection: Partial<GiftSelection> | null | undefined): PricedGift {
  const s = selection ?? {};
  const errors: string[] = [];
  const items: PricedGift["items"] = [];
  let frequency: Frequency = "once";
  const centers = Math.trunc(Number(s.centers));
  const centersOk = centers >= 1 && centers <= GIFT_LIMITS.maxCenters;

  if (s.option === "center") {
    if (!centersOk) errors.push("Choose how many centers to sponsor.");
    else items.push({ label: `Sponsor ${centers} center${centers > 1 ? "s" : ""}`, amount: CENTER_PRICE * centers });
  } else if (s.option === "parts") {
    const ids = Array.isArray(s.parts) ? s.parts : [];
    const chosen = PARTS.filter((p) => ids.includes(p.id));
    const other = s.otherAmount == null ? 0 : cents(s.otherAmount);
    if (!centersOk) errors.push("Choose a number of centers.");
    if (!(other >= 0)) errors.push("Enter the other amount as a number.");
    if (chosen.length === 0 && !(other > 0)) errors.push("Pick at least one part of a center, or enter another amount.");
    if (errors.length === 0) {
      for (const p of chosen) items.push({ label: centers > 1 ? `${p.label} × ${centers}` : p.label, amount: p.price * centers });
      if (other > 0) items.push({ label: "Other amount", amount: other });
    }
  } else if (s.option === "any") {
    frequency = s.frequency === "monthly" ? "monthly" : "once";
    const amount = cents(s.amount);
    if (!(amount > 0)) errors.push("Enter an amount.");
    else items.push({ label: frequency === "monthly" ? "Monthly gift" : "One-time gift", amount });
  } else {
    errors.push("Choose how you would like to give.");
  }

  const total = Math.round(items.reduce((sum, i) => sum + i.amount, 0) * 100) / 100;
  if (errors.length === 0) {
    if (total < GIFT_LIMITS.min) errors.push(`The smallest gift is $${GIFT_LIMITS.min} CAD.`);
    if (total > GIFT_LIMITS.max)
      errors.push(`For gifts over $${GIFT_LIMITS.max.toLocaleString("en-CA")} CAD, please email us and we will help you give.`);
  }
  return { items, total, frequency, errors };
}

/** "$3,600 CAD", "$12.50 CAD". */
export function cad(n: number): string {
  const hasCents = Math.round(n * 100) % 100 !== 0;
  return `$${n.toLocaleString("en-CA", { minimumFractionDigits: hasCents ? 2 : 0, maximumFractionDigits: 2 })} CAD`;
}

/* ------------------------------------------------------------------ */
/* Donor details                                                      */
/* ------------------------------------------------------------------ */

export const PROVINCES = [
  ["AB", "Alberta"],
  ["BC", "British Columbia"],
  ["MB", "Manitoba"],
  ["NB", "New Brunswick"],
  ["NL", "Newfoundland and Labrador"],
  ["NS", "Nova Scotia"],
  ["NT", "Northwest Territories"],
  ["NU", "Nunavut"],
  ["ON", "Ontario"],
  ["PE", "Prince Edward Island"],
  ["QC", "Quebec"],
  ["SK", "Saskatchewan"],
  ["YT", "Yukon"],
] as const;

export const POSTAL_CODE = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/i;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A1A1A1 or a1a 1a1 → A1A 1A1. */
export function formatPostalCode(v: string): string {
  return v.toUpperCase().replace(/\s+/g, "").replace(/^(\w{3})(\w{3})$/, "$1 $2");
}

export type DonorInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  anonymous: boolean;
  dedicationType: "" | "honour" | "memory";
  dedicationName: string;
  message: string;
};
