import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { Emph } from "@/components/site/Emph";
import { DonateForm } from "@/components/site/DonateForm";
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

const ROADMAP = [
  [2027, "40", "1,200", "80"],
  [2028, "100", "3,000", "200"],
  [2029, "150", "4,500", "300"],
  [2030, "200", "6,000", "400"],
  [2031, "300", "9,000", "600"],
] as const;

export default async function DonatePage() {
  const [copy, s, { faqs, media }] = await Promise.all([getPageCopy("donate"), getSiteSettings(), getFaqs()]);
  const t = copy.t;

  return (
    <div className="pg-give">
      {faqs.length > 0 && <JsonLd data={graph(faqSchema(faqs, "/donate"))} />}

      {/* Hero: the forest band the form card overlaps */}
      <section className="gv-hero" aria-labelledby="gv-title">
        <div className="gv-cx">
          <p className="gv-eyebrow">{t("eyebrow")}</p>
          <h1 id="gv-title">
            <Emph text={t("headline")} />
          </h1>
          <p className="gv-lede">{t("lede")}</p>
          <ul className="gv-stats">
            {[
              [t("stat_1_value"), t("stat_1_label")],
              [t("stat_2_value"), t("stat_2_label")],
              [t("stat_3_value"), t("stat_3_label")],
            ]
              .filter(([v]) => v)
              .map(([v, l]) => (
                <li key={l}>
                  <strong>{v}</strong>
                  <span>{l}</span>
                </li>
              ))}
          </ul>
        </div>
      </section>

      <div className="gv-cx gv-form-wrap" id="give">
        <DonateForm contactEmail={s.email} />
      </div>

      {/* Other ways to give */}
      <section className="gv-section" aria-labelledby="gv-other">
        <div className="gv-cx">
          <h2 id="gv-other" className="gv-title">
            Other ways to give
          </h2>
          <div className="gv-cards">
            <article className="gv-info">
              <h3>Interac e-Transfer</h3>
              <p>
                Send your gift to{" "}
                <a href={`mailto:${ETRANSFER_EMAIL}`}>
                  <strong>{ETRANSFER_EMAIL}</strong>
                </a>
                .
              </p>
              <p className="gv-note">
                Please include your <strong>full name and mailing address</strong> in the transfer message so we can issue your tax receipt.
              </p>
            </article>
            <article className="gv-info">
              <h3>By cheque</h3>
              {/* PLACEHOLDER: cheque payee and mailing address. Never publish bank account numbers here. */}
              <p className="gv-placeholder">[Placeholder: cheque payee and mailing address to be added by WEFC.]</p>
            </article>
          </div>
        </div>
      </section>

      {/* Programs */}
      <section className="gv-section gv-tint" aria-labelledby="gv-programs">
        <div className="gv-cx">
          <p className="gv-eyebrow gv-eyebrow-dark">Where Bright Beginnings become Model Schools</p>
          <h2 id="gv-programs" className="gv-title">
            Our programs
          </h2>
          <p className="gv-section-lede">
            Every child in Chitral on a seamless, high-quality journey from early childhood to primary school, on a single, modernized campus.
          </p>
          <div className="gv-cards">
            <article className="gv-program">
              {/* PLACEHOLDER: program photo (a Bright Beginnings classroom), 4:3. */}
              <div className="gv-photo" role="img" aria-label="Photo placeholder: a Bright Beginnings classroom">
                Photo: Bright Beginnings center
              </div>
              <div className="gv-program-body">
                <h3>Bright Beginnings</h3>
                <p>Montessori early learning centers for ages 3 to 5, each led by a trained local woman.</p>
              </div>
            </article>
            <article className="gv-program">
              {/* PLACEHOLDER: program photo (a government model school classroom), 4:3. */}
              <div className="gv-photo" role="img" aria-label="Photo placeholder: a model school classroom">
                Photo: Model School Learning Center
              </div>
              <div className="gv-program-body">
                <h3>Government Model School Learning Centers</h3>
                <p>Modern, child-centered classrooms in government primary schools.</p>
              </div>
            </article>
          </div>
          <p className="gv-need">
            <strong>Chitral has over 52,000 children aged 3 to 5</strong>, and many have no access to quality early learning. A further 3,000
            children start in April 2027.
          </p>
        </div>
      </section>

      {/* Roadmap and how a gift helps */}
      <section className="gv-section" aria-labelledby="gv-roadmap">
        <div className="gv-cx">
          <h2 id="gv-roadmap" className="gv-title">
            Growth roadmap, 2027 to 2031
          </h2>
          <div className="gv-table" tabIndex={0} role="region" aria-labelledby="gv-roadmap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col">Centers</th>
                  <th scope="col">Students</th>
                  <th scope="col">Trained teachers</th>
                </tr>
              </thead>
              <tbody>
                {ROADMAP.map(([year, centers, students, teachers]) => (
                  <tr key={year}>
                    <th scope="row">{year}</th>
                    <td>{centers}</td>
                    <td>{students}</td>
                    <td>{teachers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="gv-title gv-title-gap">How your gift helps</h2>
          <ul className="gv-helps">
            <li>Establish new early learning centers in underserved villages</li>
            <li>Train women educators and center leaders</li>
            <li>Provide Montessori materials, technology and furniture</li>
            <li>Support student scholarships</li>
            <li>Strengthen teacher mentoring and quality assurance</li>
          </ul>
          <p className="gv-promise">
            <strong>100% of all dollars raised go toward implementation, operation, and maintenance of WEF’s projects and programs.</strong> All
            administrative expenses are paid by the Friends of the Fund.
          </p>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="gv-section gv-tint" aria-labelledby="gv-faq">
          <div className="gv-cx">
            <h2 id="gv-faq" className="gv-title">
              {t("faq_title")}
            </h2>
            <dl className="gv-faq">
              {faqs.map((f) => (
                <div key={f.question}>
                  <dt>{f.question}</dt>
                  <dd>
                    <RichText doc={f.answer} media={media} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* Mission, vision, belief */}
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
