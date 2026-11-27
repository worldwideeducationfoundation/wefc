import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { Emph } from "@/components/site/Emph";
import { DonateForm } from "@/components/site/DonateForm";
import { CENTER_PRICE, PARTS, STUDENTS_PER_CENTER, cad } from "@/lib/giving";
import { responsiveImage } from "@/lib/image";
import { faqSchema, graph } from "@/lib/schema";
import { corePageSeo, getPageCopy } from "@/server/blocks";
import { getFaqs } from "@/server/content";
import { getSiteSettings } from "@/server/settings";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await corePageSeo("donate");
  return { title: seo.title, description: seo.description, alternates: { canonical: "/donate" } };
}

/** Interac e-Transfer address for gifts outside the online form. */
const ETRANSFER_EMAIL = "wefcanada1@gmail.com";

/** Whole dollars, no currency code: "$3,600". */
const usd = (n: number) => `$${n.toLocaleString("en-CA")}`;
const PER_CHILD = Math.round(CENTER_PRICE / STUDENTS_PER_CENTER);

/** One colour per part of a center, in PARTS order. */
const PART_COLOURS = ["#14532d", "#2f7d4a", "#7fb77e", "#e8c26a", "#c4661a"];

export default async function DonatePage() {
  const [copy, s, { faqs, media }] = await Promise.all([getPageCopy("donate"), getSiteSettings(), getFaqs()]);
  const t = copy.t;

  return (
    <div className="pg-give">
      {faqs.length > 0 && <JsonLd data={graph(faqSchema(faqs, "/donate"))} />}

      {/* ---------- Hero: the ask ---------- */}
      <section className="gv-hero" aria-labelledby="gv-title">
        <div className="gv-cx gv-hero-grid">
          <div className="gv-hero-copy">
            <p className="gv-eyebrow">{t("eyebrow")}</p>
            <h1 id="gv-title">
              <Emph text={t("headline")} />
            </h1>
            <p className="gv-lede">{t("lede")}</p>

            <ol className="gv-ask" aria-label="What your gift does">
              <li>
                <strong>{usd(CENTER_PRICE)}</strong>
                <span>opens one early learning center</span>
              </li>
              <li>
                <strong>{STUDENTS_PER_CENTER}</strong>
                <span>children learn there over ten years</span>
              </li>
              <li>
                <strong>≈ {usd(PER_CHILD)}</strong>
                <span>per child for a strong start to school</span>
              </li>
            </ol>

            <div className="gv-hero-actions">
              <a className="gv-btn gv-btn-primary" href="#give">
                Give now
              </a>
              <a className="gv-btn gv-btn-ghost" href="#center-cost">
                See where the money goes
              </a>
            </div>
          </div>

          <figure className="gv-hero-media">
            <img
              {...responsiveImage({ src: "/uploads/2026/10/a371a2948a65aab559ea.webp", width: 1600 }, "(max-width: 960px) 100vw, 540px")}
              alt="Children at work with Montessori materials in a Bright Beginnings early learning center in Chitral"
              width={1600}
              height={1200}
              fetchPriority="high"
              decoding="async"
            />
            <figcaption className="gv-hero-badge">
              <strong>{cad(CENTER_PRICE)}</strong>
              <span>
                One center · {STUDENTS_PER_CENTER} children · 10 years
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- Where $3,600 goes ---------- */}
      <section className="gv-section gv-cost" id="center-cost" aria-labelledby="gv-cost-title">
        <div className="gv-cx">
          <div className="gv-section-head">
            <p className="gv-kicker">Our ask</p>
            <h2 id="gv-cost-title" className="gv-title">
              Every {usd(CENTER_PRICE)} builds a complete center
            </h2>
            <p className="gv-section-lede">
              Sponsor a whole center, or fund the part that speaks to you. Each piece is something a classroom in Chitral needs on day one.
            </p>
          </div>

          <div className="gv-bar" aria-hidden="true">
            {PARTS.map((p, i) => (
              <span key={p.id} style={{ flexGrow: p.price, background: PART_COLOURS[i] }} />
            ))}
          </div>
          <ul className="gv-parts">
            {PARTS.map((p, i) => (
              <li key={p.id}>
                <span className="gv-dot" style={{ background: PART_COLOURS[i] }} aria-hidden="true" />
                <strong>{usd(p.price)}</strong>
                <span>{p.label}</span>
              </li>
            ))}
          </ul>
          <p className="gv-cost-total">
            <span>Together</span>
            <strong>{cad(CENTER_PRICE)}</strong>
            <span>= one center for {STUDENTS_PER_CENTER} children</span>
          </p>
        </div>
      </section>

      {/* ---------- The form ---------- */}
      <section className="gv-section gv-give" aria-labelledby="gv-give-title">
        <div className="gv-cx" id="give">
          <div className="gv-section-head gv-center">
            <p className="gv-kicker">Make your gift</p>
            <h2 id="gv-give-title" className="gv-title">
              Three short steps
            </h2>
            <p className="gv-section-lede">Choose how to give, tell us about you, then pay securely with Stripe. It takes about two minutes.</p>
          </div>
          <DonateForm contactEmail={s.email} />
        </div>
      </section>

      {/* ---------- Programs ---------- */}
      <section className="gv-section gv-tint" aria-labelledby="gv-programs">
        <div className="gv-cx">
          <div className="gv-section-head">
            <p className="gv-kicker">Where Bright Beginnings become Model Schools</p>
            <h2 id="gv-programs" className="gv-title">
              What your gift supports
            </h2>
            <p className="gv-section-lede">
              Every child in Chitral on a seamless, high-quality journey from early childhood to primary school, on a single, modernized campus.
            </p>
          </div>
          <div className="gv-cards">
            <article className="gv-program">
              <img
                {...responsiveImage({ src: "/uploads/2026/10/5b6ab00fcc417d5f2806.webp", width: 1024 }, "(max-width: 720px) 100vw, 560px")}
                alt="Children learning together in a Bright Beginnings early learning center classroom in Chitral"
                width={1024}
                height={768}
                loading="lazy"
                decoding="async"
              />
              <div className="gv-program-body">
                <p className="gv-tag">Ages 3 to 5</p>
                <h3>Bright Beginnings</h3>
                <p>Montessori early learning centers, each owned and run by a trained local woman.</p>
              </div>
            </article>
            <article className="gv-program">
              <img
                {...responsiveImage({ src: "/uploads/2026/10/b76ae43d631d954d225c.webp", width: 1024 }, "(max-width: 720px) 100vw, 560px")}
                alt="A technology-enabled classroom at a government model school learning center in Chitral"
                width={1024}
                height={768}
                loading="lazy"
                decoding="async"
              />
              <div className="gv-program-body">
                <p className="gv-tag">Primary school</p>
                <h3>Government Model School Learning Centers</h3>
                <p>Modern, child-centered classrooms in government primary schools.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Other ways to give ---------- */}
      <section className="gv-section" aria-labelledby="gv-other">
        <div className="gv-cx">
          <div className="gv-section-head">
            <p className="gv-kicker">Prefer not to pay online?</p>
            <h2 id="gv-other" className="gv-title">
              Other ways to give
            </h2>
          </div>
          <div className="gv-cards">
            <article className="gv-info">
              <span className="gv-info-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 7h16v10H4zM4 7l8 6 8-6" />
                </svg>
              </span>
              <h3>Interac e-Transfer</h3>
              <p>
                Send your gift to{" "}
                <a href={`mailto:${ETRANSFER_EMAIL}`}>
                  <strong>{ETRANSFER_EMAIL}</strong>
                </a>
                .
              </p>
              <p className="gv-note">Include your full name and email address in the message so we can send your tax receipt.</p>
            </article>
            <article className="gv-info">
              <span className="gv-info-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M3 7h18v10H3zM7 13h6M7 10h3M16 13h2" />
                </svg>
              </span>
              <h3>By cheque</h3>
              {/* Never publish bank account numbers here. */}
              <p>
                Payable to <strong>Worldwide Education Fund Canada</strong>, mailed to:
              </p>
              <address className="gv-address">
                Worldwide Education Fund Canada
                <br />
                4423 Whitemud Road
                <br />
                Edmonton, Alberta T6H 5W7
              </address>
              <p className="gv-note">Include your email address so we can send your tax receipt.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Questions ---------- */}
      {faqs.length > 0 && (
        <section className="gv-section gv-tint" aria-labelledby="gv-faq">
          <div className="gv-cx gv-faq-grid">
            <div className="gv-section-head">
              <p className="gv-kicker">Questions</p>
              <h2 id="gv-faq" className="gv-title">
                {t("faq_title")}
              </h2>
              <p className="gv-section-lede">
                Anything else? Email <a href={`mailto:${s.email}`}>{s.email}</a> and a person will answer.
              </p>
            </div>
            <div className="gv-faq">
              {faqs.map((f) => (
                <details key={f.question}>
                  <summary>
                    <span>{f.question}</span>
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </summary>
                  <div className="gv-faq-answer">
                    <RichText doc={f.answer} media={media} />
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Mission, vision, belief ---------- */}
      <section className="gv-section gv-dark" aria-label="Mission, vision and belief">
        <div className="gv-cx gv-mvb">
          <div>
            <p className="gv-eyebrow">Our mission</p>
            <p>
              We invest in the potential of children and youth across underserved communities in Central and South Asia through early development
              programs, English language learning, and scholarships that open doors to opportunity and empower them to uplift their lives and
              communities.
            </p>
          </div>
          <div>
            <p className="gv-eyebrow">Our vision</p>
            <p>
              A world where every child, regardless of background, has access to quality education that empowers them to break the cycle of
              poverty and build a brighter, more prosperous future for themselves and their communities.
            </p>
          </div>
          <div>
            <p className="gv-eyebrow">Our belief</p>
            <p>
              We believe <strong>talent is universal, but opportunity is not.</strong> Every child deserves the chance to learn, grow, and thrive,
              regardless of financial means, caste, religion, or gender.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
