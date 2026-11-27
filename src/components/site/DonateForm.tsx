"use client";

import { useEffect, useRef, useState } from "react";
import {
  CENTER_PRICE,
  EMAIL,
  type Frequency,
  GIFT_LIMITS,
  type GiftOption,
  type GiftSelection,
  PARTS,
  POSTAL_CODE,
  PRESETS,
  PROVINCES,
  STUDENTS_PER_CENTER,
  cad,
  formatPostalCode,
  priceGift,
} from "@/lib/giving";

/**
 * The donation form: three ways to give, the donor's details for the tax
 * receipt, and a live "Your gift" summary (a sticky panel on desktop, a bar
 * along the bottom on phones). Submitting asks /api/donate/checkout for a
 * Stripe Checkout address and goes there.
 */

/** Reads "1,250.50" or "$40" as a number. Empty → null, anything else unreadable → NaN. */
function parseMoney(text: string): number | null {
  const t = text.replace(/[$,\s]|CAD/gi, "");
  if (t === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Number(t);
}

const DONOR_FIELDS = ["firstName", "lastName", "email", "street", "city", "province", "postalCode", "dedicationName"] as const;
type DonorField = (typeof DONOR_FIELDS)[number];
const DONOR_MESSAGES: Record<DonorField, string> = {
  firstName: "Enter your first name.",
  lastName: "Enter your last name.",
  email: "Enter an email address like name@example.com.",
  street: "Enter your street address.",
  city: "Enter your city.",
  province: "Choose your province or territory.",
  postalCode: "Enter a Canadian postal code like A1A 1A1.",
  dedicationName: "Enter the name of the person this gift is for.",
};

const STEP2_TITLE: Record<GiftOption, string> = {
  center: "Choose your centers",
  parts: "Choose what to fund",
  any: "Choose your gift",
};

/** Highest stepper value that keeps the gift within the limit. */
function maxCenters(perCenter: number, extra = 0) {
  if (!(perCenter > 0)) return GIFT_LIMITS.maxCenters;
  return Math.max(1, Math.min(GIFT_LIMITS.maxCenters, Math.floor((GIFT_LIMITS.max - extra) / perCenter)));
}

export function DonateForm({ contactEmail }: { contactEmail: string }) {
  /* ---------------- the gift ---------------- */
  const [option, setOption] = useState<GiftOption>("center");
  const [centers, setCenters] = useState(1);
  const [partCenters, setPartCenters] = useState(1);
  const [parts, setParts] = useState<string[]>([]);
  const [otherAmount, setOtherAmount] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("once");
  const [preset, setPreset] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");

  /* ---------------- the donor ---------------- */
  const [donor, setDonor] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    street: "",
    city: "",
    province: "",
    postalCode: "",
    anonymous: false,
    dedicate: false,
    dedicationType: "honour" as "honour" | "memory",
    dedicationName: "",
    message: "",
  });
  const [errors, setErrors] = useState<Partial<Record<DonorField | "otherAmount" | "customAmount" | "parts", string>>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const perCenter = PARTS.filter((p) => parts.includes(p.id)).reduce((s, p) => s + p.price, 0);
  const other = parseMoney(otherAmount);
  const centerMax = maxCenters(CENTER_PRICE);
  const partMax = maxCenters(perCenter, other && other > 0 ? other : 0);
  const partCentersShown = Math.min(partCenters, partMax);

  const custom = parseMoney(customAmount);
  const selection: GiftSelection =
    option === "center"
      ? { option, centers }
      : option === "parts"
        ? { option, centers: partCentersShown, parts, otherAmount: other ?? 0 }
        : { option, frequency, amount: custom !== null ? custom : (preset ?? 0) };

  const gift = priceGift(selection);
  const total = gift.items.length ? gift.total : 0;
  const monthly = gift.frequency === "monthly";

  // Coming back from Stripe with the Back button: unlock the button.
  useEffect(() => {
    const unlock = () => setSubmitting(false);
    window.addEventListener("pageshow", unlock);
    return () => window.removeEventListener("pageshow", unlock);
  }, []);

  useEffect(() => {
    if (!summaryOpen) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setSummaryOpen(false);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [summaryOpen]);

  /* ---------------- validation ---------------- */
  function moneyError(field: "otherAmount" | "customAmount", value: string, { allowEmpty = false, quiet = false } = {}) {
    const v = parseMoney(value);
    if (v === null) return allowEmpty ? "" : "Enter an amount.";
    if (Number.isNaN(v)) return quiet && /^[\d,.$\s]*$/.test(value) ? "" : "Enter numbers only, like 75 or 75.50.";
    if (field === "customAmount" && (v < GIFT_LIMITS.min || v > GIFT_LIMITS.max))
      return `Enter an amount from $${GIFT_LIMITS.min} to $${GIFT_LIMITS.max.toLocaleString("en-CA")} CAD.`;
    return "";
  }

  function donorError(field: DonorField, d = donor) {
    const v = String(d[field]).trim();
    let ok = v !== "";
    if (field === "email") ok = EMAIL.test(v);
    if (field === "postalCode") ok = POSTAL_CODE.test(v);
    if (field === "dedicationName") ok = !d.dedicate || v !== "";
    return ok ? "" : DONOR_MESSAGES[field];
  }

  const setError = (field: keyof typeof errors, message: string) => setErrors((e) => ({ ...e, [field]: message }));

  function updateDonor<K extends keyof typeof donor>(field: K, value: (typeof donor)[K]) {
    const next = { ...donor, [field]: value };
    setDonor(next);
    // Clear an error as soon as it is fixed.
    if ((DONOR_FIELDS as readonly string[]).includes(field) && errors[field as DonorField]) {
      setError(field as DonorField, donorError(field as DonorField, next));
    }
  }

  function blurDonor(field: DonorField) {
    let next = donor;
    if (field === "postalCode" && donor.postalCode.trim()) {
      next = { ...donor, postalCode: formatPostalCode(donor.postalCode) };
      setDonor(next);
    }
    if (String(next[field]).trim() !== "") setError(field, donorError(field, next));
  }

  /* ---------------- submit ---------------- */
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const found: typeof errors = {};
    if (option === "parts") {
      found.otherAmount = moneyError("otherAmount", otherAmount, { allowEmpty: true });
      if (!found.otherAmount && gift.errors.length) found.parts = gift.errors[0];
    } else if (option === "any") {
      if (customAmount.trim() !== "") found.customAmount = moneyError("customAmount", customAmount);
      else if (preset === null) found.customAmount = "Choose an amount or enter your own.";
    }
    for (const f of DONOR_FIELDS) found[f] = donorError(f);
    setErrors(found);

    const firstBad = (Object.keys(found) as (keyof typeof found)[]).find((k) => found[k]);
    if (firstBad || gift.errors.length) {
      setFormError(firstBad ? "Please check the highlighted fields." : gift.errors[0]);
      if (firstBad) formRef.current?.querySelector<HTMLElement>(`[data-field="${firstBad}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/donate/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selection,
          donor: {
            ...donor,
            dedicationType: donor.dedicate ? donor.dedicationType : "",
            dedicationName: donor.dedicate ? donor.dedicationName : "",
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Something went wrong. Please try again.");
      window.location.assign(data.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  /* ---------------- helpers for markup ---------------- */
  const err = (field: keyof typeof errors) => errors[field] || "";
  const invalid = (field: keyof typeof errors) => (errors[field] ? true : undefined);
  const describedBy = (field: string, extra = "") => [extra, errors[field as keyof typeof errors] ? `${field}-error` : ""].filter(Boolean).join(" ") || undefined;
  const fieldError = (field: keyof typeof errors) =>
    err(field) ? (
      <p className="gv-field-error" id={`${field}-error`}>
        {err(field)}
      </p>
    ) : null;

  const textField = (field: DonorField | "phone", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, required = true) => (
    <div className={`gv-field${field === "street" ? " gv-full" : ""}`}>
      <label htmlFor={`d-${field}`}>
        {label} {required ? <span className="gv-req" aria-hidden="true">*</span> : <span className="gv-muted">(optional)</span>}
      </label>
      <input
        id={`d-${field}`}
        data-field={field}
        value={donor[field]}
        onChange={(e) => updateDonor(field, e.target.value)}
        onBlur={field === "phone" ? undefined : () => blurDonor(field)}
        aria-invalid={field === "phone" ? undefined : invalid(field)}
        aria-required={required || undefined}
        aria-describedby={describedBy(field, props["aria-describedby"] as string)}
        {...props}
      />
      {field !== "phone" && fieldError(field)}
    </div>
  );

  const stepper = (id: string, label: string, value: number, max: number, onChange: (n: number) => void) => (
    <div className="gv-stepper-row">
      <span className="gv-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="gv-stepper" role="group" aria-labelledby={`${id}-label`}>
        <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="One fewer center">
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="One more center">
          +
        </button>
      </div>
    </div>
  );

  const capNote = (
    <p className="gv-hint">
      For gifts over ${GIFT_LIMITS.max.toLocaleString("en-CA")} CAD, please <a href={`mailto:${contactEmail}`}>email us</a> and we will help you give.
    </p>
  );

  return (
    <form ref={formRef} className="gv-layout" onSubmit={submit} noValidate>
      <div className="gv-card">
        {/* ---------- Step 1 ---------- */}
        <fieldset className="gv-step">
          <legend className="gv-step-title">
            <span className="gv-badge" aria-hidden="true">1</span> How would you like to give?
          </legend>
          <div className="gv-options">
            {(
              [
                ["center", "Sponsor a center", `${cad(CENTER_PRICE)} per center`, <path key="i" d="M3 10.5 12 4l9 6.5M5 9.5V20h14V9.5M10 20v-5h4v5" />],
                [
                  "parts",
                  "Fund part of a center",
                  `From ${cad(Math.min(...PARTS.map((p) => p.price)))}`,
                  <path key="i" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 14v6M14 17h6" />,
                ],
                ["any", "Give any amount", "One-time or monthly", <path key="i" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />],
              ] as const
            ).map(([value, name, price, icon]) => (
              <label key={value} className="gv-option">
                <input type="radio" name="option" value={value} checked={option === value} onChange={() => setOption(value)} />
                <span className="gv-option-body">
                  <span className="gv-option-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">{icon}</svg>
                  </span>
                  <span className="gv-option-name">{name}</span>
                  <span className="gv-option-price">{price}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* ---------- Step 2 ---------- */}
        <section className="gv-step" aria-labelledby="gv-step2">
          <h2 className="gv-step-title" id="gv-step2">
            <span className="gv-badge" aria-hidden="true">2</span> {STEP2_TITLE[option]}
          </h2>

          {option === "center" && (
            <div>
              {stepper("gv-centers", "Number of centers", centers, centerMax, setCenters)}
              <p className="gv-panel-total">
                Total <strong>{cad(CENTER_PRICE * centers)}</strong>
              </p>
              <p className="gv-callout">
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M12 3 4 7v5c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V7l-8-4Z" />
                </svg>
                <span>
                  <strong>{cad(CENTER_PRICE)}</strong> sets up a center that reaches <strong>{STUDENTS_PER_CENTER} students over a decade</strong>,
                  about <strong>{cad(CENTER_PRICE / STUDENTS_PER_CENTER)} per child</strong>.
                </span>
              </p>
              {centers >= centerMax && centerMax < GIFT_LIMITS.maxCenters && capNote}
            </div>
          )}

          {option === "parts" && (
            <div>
              <fieldset className="gv-checklist" aria-describedby={errors.parts ? "parts-error" : undefined}>
                <legend className="gv-label">
                  Choose what to fund <span className="gv-muted">(prices per center)</span>
                </legend>
                {PARTS.map((p, i) => (
                  <label key={p.id} className="gv-part">
                    <input
                      type="checkbox"
                      data-field={i === 0 ? "parts" : undefined}
                      checked={parts.includes(p.id)}
                      onChange={(e) => {
                        setParts((cur) => (e.target.checked ? [...cur, p.id] : cur.filter((x) => x !== p.id)));
                        setError("parts", "");
                      }}
                    />
                    <span className="gv-part-label">{p.label}</span>
                    <span className="gv-part-price">{cad(p.price)}</span>
                  </label>
                ))}
              </fieldset>
              {fieldError("parts")}
              {stepper("gv-part-centers", "Number of centers", partCentersShown, partMax, setPartCenters)}
              <div className="gv-field gv-narrow">
                <label htmlFor="gv-other">
                  Other amount <span className="gv-muted">(optional)</span>
                </label>
                <div className="gv-money">
                  <span aria-hidden="true">$</span>
                  <input
                    id="gv-other"
                    data-field="otherAmount"
                    inputMode="decimal"
                    autoComplete="off"
                    value={otherAmount}
                    onChange={(e) => {
                      setOtherAmount(e.target.value);
                      setError("otherAmount", moneyError("otherAmount", e.target.value, { allowEmpty: true, quiet: true }));
                    }}
                    aria-invalid={invalid("otherAmount")}
                    aria-describedby={describedBy("otherAmount", "gv-other-cad")}
                  />
                  <span id="gv-other-cad">CAD</span>
                </div>
                {fieldError("otherAmount")}
              </div>
              {partCentersShown >= partMax && partMax < GIFT_LIMITS.maxCenters && perCenter > 0 && capNote}
            </div>
          )}

          {option === "any" && (
            <div>
              <fieldset className="gv-segmented">
                <legend className="gv-sr">How often</legend>
                {(
                  [
                    ["once", "One time"],
                    ["monthly", "Monthly"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value}>
                    <input type="radio" name="frequency" value={value} checked={frequency === value} onChange={() => setFrequency(value)} />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="gv-presets">
                <legend className="gv-label">Choose an amount</legend>
                <div>
                  {PRESETS.map((v) => (
                    <label key={v} className="gv-preset">
                      <input
                        type="radio"
                        name="preset"
                        value={v}
                        checked={preset === v && customAmount.trim() === ""}
                        onChange={() => {
                          setPreset(v);
                          setCustomAmount("");
                          setError("customAmount", "");
                        }}
                      />
                      <span>
                        ${v}
                        <small>CAD</small>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="gv-field gv-narrow">
                <label htmlFor="gv-custom">
                  Or enter an amount <span className="gv-muted">($1 to ${GIFT_LIMITS.max.toLocaleString("en-CA")})</span>
                </label>
                <div className="gv-money">
                  <span aria-hidden="true">$</span>
                  <input
                    id="gv-custom"
                    data-field="customAmount"
                    inputMode="decimal"
                    autoComplete="off"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      if (e.target.value.trim() !== "") setPreset(null);
                      setError("customAmount", moneyError("customAmount", e.target.value, { allowEmpty: true, quiet: true }));
                    }}
                    aria-invalid={invalid("customAmount")}
                    aria-describedby={describedBy("customAmount", "gv-custom-cad")}
                  />
                  <span id="gv-custom-cad">CAD</span>
                </div>
                {fieldError("customAmount")}
              </div>
            </div>
          )}
        </section>

        {/* ---------- Step 3 ---------- */}
        <fieldset className="gv-step">
          <legend className="gv-step-title">
            <span className="gv-badge" aria-hidden="true">3</span> About you
          </legend>
          <p className="gv-step-help">We need your mailing address to issue your official tax receipt.</p>
          <div className="gv-grid">
            {textField("firstName", "First name", { autoComplete: "given-name" })}
            {textField("lastName", "Last name", { autoComplete: "family-name" })}
            <div className="gv-field">
              <label htmlFor="d-email">
                Email <span className="gv-req" aria-hidden="true">*</span>
              </label>
              <input
                id="d-email"
                data-field="email"
                type="email"
                autoComplete="email"
                value={donor.email}
                onChange={(e) => updateDonor("email", e.target.value)}
                onBlur={() => blurDonor("email")}
                aria-invalid={invalid("email")}
                aria-required
                aria-describedby={describedBy("email", "d-email-help")}
              />
              <p className="gv-hint" id="d-email-help">
                Your receipt is sent here.
              </p>
              {fieldError("email")}
            </div>
            {textField("phone", "Phone", { type: "tel", autoComplete: "tel" }, false)}
            {textField("street", "Street address", { autoComplete: "street-address" })}
            {textField("city", "City", { autoComplete: "address-level2" })}
            <div className="gv-field">
              <label htmlFor="d-province">
                Province or territory <span className="gv-req" aria-hidden="true">*</span>
              </label>
              <select
                id="d-province"
                data-field="province"
                autoComplete="address-level1"
                value={donor.province}
                onChange={(e) => updateDonor("province", e.target.value)}
                onBlur={() => blurDonor("province")}
                aria-invalid={invalid("province")}
                aria-required
                aria-describedby={describedBy("province")}
              >
                <option value="">Choose…</option>
                {PROVINCES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
              {fieldError("province")}
            </div>
            {textField("postalCode", "Postal code", { autoComplete: "postal-code", maxLength: 7, placeholder: "A1A 1A1" })}
            <div className="gv-field">
              <label htmlFor="d-country">Country</label>
              <input id="d-country" value="Canada" readOnly aria-describedby="d-country-help" />
              <p className="gv-hint" id="d-country-help">
                Canadian tax receipts need a Canadian address.
              </p>
            </div>
          </div>

          <label className="gv-check">
            <input type="checkbox" checked={donor.anonymous} onChange={(e) => updateDonor("anonymous", e.target.checked)} />
            <span>I’d like my gift to be anonymous on public recognition</span>
          </label>
          <label className="gv-check">
            <input
              type="checkbox"
              checked={donor.dedicate}
              aria-controls="gv-dedication"
              aria-expanded={donor.dedicate}
              onChange={(e) => {
                updateDonor("dedicate", e.target.checked);
                if (!e.target.checked) setError("dedicationName", "");
              }}
            />
            <span>Dedicate this gift in honour or in memory of someone</span>
          </label>
          {donor.dedicate && (
            <div id="gv-dedication" className="gv-dedication">
              <fieldset className="gv-segmented gv-segmented-sm">
                <legend className="gv-sr">Dedication type</legend>
                {(
                  [
                    ["honour", "In honour of"],
                    ["memory", "In memory of"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="dedicationType"
                      value={value}
                      checked={donor.dedicationType === value}
                      onChange={() => updateDonor("dedicationType", value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
              {textField("dedicationName", "Their name")}
            </div>
          )}
          <div className="gv-field">
            <label htmlFor="d-message">
              Message to the team <span className="gv-muted">(optional)</span>
            </label>
            <textarea id="d-message" rows={3} maxLength={500} value={donor.message} onChange={(e) => updateDonor("message", e.target.value)} />
          </div>
        </fieldset>
      </div>

      {/* ---------- Your gift ---------- */}
      <aside className={`gv-summary${summaryOpen ? " is-open" : ""}`} aria-labelledby="gv-summary-title">
        <div className="gv-summary-inner">
          <button type="button" className="gv-summary-toggle" aria-expanded={summaryOpen} aria-controls="gv-summary-details" onClick={() => setSummaryOpen((o) => !o)}>
            <span className="gv-summary-label" id="gv-summary-title">
              Your gift
            </span>
            <span className="gv-summary-compact">
              {cad(total)}
              {monthly && " / month"}
            </span>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
              <path d="m6 15 6-6 6 6" />
            </svg>
            <span className="gv-sr">{summaryOpen ? "Hide" : "Show"} gift details</span>
          </button>

          <div id="gv-summary-details" className="gv-summary-details">
            <ul className="gv-summary-items" aria-live="polite">
              {gift.items.length ? (
                gift.items.map((i) => (
                  <li key={i.label}>
                    <span>{i.label}</span>
                    <span>{cad(i.amount)}</span>
                  </li>
                ))
              ) : (
                <li className="gv-empty">{option === "parts" ? "Choose what to fund" : "Choose an amount"}</li>
              )}
            </ul>
            <p className="gv-summary-frequency">{monthly ? "Monthly gift · charged every month until you cancel" : "One-time gift"}</p>
            <div className="gv-summary-total">
              <span>Total</span>
              <strong aria-live="polite">
                {cad(total)}
                {monthly && <small> / month</small>}
              </strong>
            </div>
          </div>

          <button type="submit" className="gv-pay" aria-disabled={submitting || undefined}>
            {submitting ? "Opening secure payment…" : "Continue to secure payment"}
          </button>
          <p className="gv-form-error" role="alert">
            {formError}
          </p>
          <p className="gv-secure">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Secure payment powered by Stripe
          </p>
          <p className="gv-fine">
            Worldwide Education Fund Canada is a registered Canadian charity, #709257208 RR 0001. Official donation receipts for income tax
            purposes will be issued for eligible gifts. No goods or services are provided in exchange for this contribution.
          </p>
        </div>
      </aside>
    </form>
  );
}
