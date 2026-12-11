import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageDefinitions, type PageKey } from "@/lib/public-pages";
import { SearchForm } from "./search-form";
import { EmptyOpportunities } from "./empty-opportunities";
const content: Record<string, { heading: string; text: string }[]> = {
  about: [
    {
      heading: "More access. More possibility.",
      text: "OPPORVANTA makes opportunities and development resources easier to discover, understand and access. Our focus is international, with particular attention to Africa and emerging markets, including Rwanda.",
    },
    {
      heading: "Independent by design",
      text: "We are not an employer, recruitment agency, scholarship provider or university. We do not guarantee employment, funding or admission, and do not imply partnerships with listed organizations.",
    },
  ],
  privacy: [
    {
      heading: "The current website",
      text: "Accounts store your email, password securely through Supabase Auth, full name, optional country and bio, and assigned roles. You can update your profile or permanently delete your account from My Account. Newsletter subscriptions, document uploads and application tracking have not launched. Search keywords are included in the page URL; do not enter sensitive information.",
    },
    {
      heading: "Third-party services",
      text: "Website hosting may process technical request information to deliver and secure the site. Fonts are loaded from Google Fonts. External websites have their own privacy policies. Account information is stored in the owner’s Supabase project. Published contributions and security audit records may remain after account deletion; personal workspace records and private documents are removed.",
    },
  ],
  terms: [
    {
      heading: "Use of information",
      text: "OPPORVANTA is an independent information and development platform. Information is provided for general guidance, not as an offer of employment, funding or admission. Review the official provider’s requirements and terms before applying.",
    },
    {
      heading: "Your responsibility",
      text: "Applications must be made through the original provider’s official platform. Do not misuse this website, impersonate others or attempt unauthorized access. These terms will be updated when additional services launch.",
    },
  ],
  disclaimer: [
    {
      heading: "Apply at the original source",
      text: "OPPORVANTA does not submit applications on your behalf. Always confirm eligibility, deadlines, benefits and instructions on the official provider’s website.",
    },
    {
      heading: "No promised outcomes",
      text: "A source review is not a guarantee of an offer, admission, employment or funding. We do not imply endorsement or partnership with any organization without permission. Be cautious of suspicious payment requests and impersonation.",
    },
  ],
  contact: [
    {
      heading: "Contact details are not yet published",
      text: "An official contact channel will be listed here once it is confirmed. No contact form is collecting information in this release.",
    },
  ],
  report: [
    {
      heading: "Reporting is not yet available",
      text: "The reporting service will launch with opportunity discovery. If you encounter suspicious content on an external website, use that provider’s official reporting channel. Never share passwords or send money to an unconfirmed contact.",
    },
  ],
  submission: [
    {
      heading: "Submissions are not open yet",
      text: "The organization portal will open in a later phase. Every submission will require an official source and review before publication. No submissions are collected in this release.",
    },
  ],
  account: [
    {
      heading: "Accounts are coming in a later phase",
      text: "Sign in and registration will launch after secure account services are configured and tested. You can browse all current public pages without an account.",
    },
  ],
  resources: [
    {
      heading: "No resources published yet",
      text: "Official institution entries and source-check information will appear when the resources directory launches. No organization is presented as a partner or endorsed provider.",
    },
  ],
  learning: [
    {
      heading: "Learning resources are being prepared",
      text: "Courses, digital skills resources and practical learning roadmaps will be published in the learning phase. Fees, certificate costs and durations will only be listed when confirmed.",
    },
  ],
  career: [
    {
      heading: "Career guidance is being prepared",
      text: "CV preparation, cover letters, interviews, scholarship applications and career planning resources will be published in the career development phase. There are no downloads available in this release.",
    },
  ],
};
export function PublicPage({ pageKey, query = "" }: { pageKey: PageKey; query?: string }) {
  const page = pageDefinitions[pageKey];
  return (
    <>
      <section className="page-intro">
        <div className="site-container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>{page.title}</span>
          </div>
          <span className="eyebrow">{page.eyebrow}</span>
          <h1>{page.title}</h1>
          <p>{page.description}</p>
        </div>
      </section>
      <section className="site-container page-content">
        {page.kind === "opportunities" ? (
          <>
            <SearchForm initialQuery={query} />
            <div className="results-heading">
              <span>0 published opportunities</span>
              {query && (
                <Button variant="link" asChild>
                  <Link to="/opportunities" search={{ q: "" }}>
                    Clear search
                  </Link>
                </Button>
              )}
            </div>
            <EmptyOpportunities query={query} />
            <p className="source-note">
              <ShieldCheck size={17} /> Always review the original source and apply through the
              official provider.
            </p>
          </>
        ) : page.kind === "help" ? (
          <div className="prose-content">
            {[
              {
                heading: "Do I need an account to browse?",
                text: "No. Public browsing is open to everyone.",
              },
              {
                heading: "Does OPPORVANTA provide scholarships or jobs?",
                text: "No. OPPORVANTA is an independent information platform, not a provider. Applications always go through the original provider.",
              },
              {
                heading: "Why are there no listings yet?",
                text: "This is the foundation release. Real listings will be added after the opportunity publishing and review services are ready.",
              },
              {
                heading: "Can I save or track applications?",
                text: "Not yet. These services will be introduced in the user workspace phase.",
              },
            ].map((item) => (
              <details key={item.heading}>
                <summary>{item.heading}</summary>
                <p>{item.text}</p>
              </details>
            ))}
          </div>
        ) : (
          <div className="prose-content">
            {(content[page.kind] ?? []).map((item) => (
              <article key={item.heading}>
                <h2>{item.heading}</h2>
                <p>{item.text}</p>
              </article>
            ))}
            <Button asChild variant="outline">
              <Link to="/opportunities">
                Browse public opportunities <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
        {["resources", "learning", "career"].includes(page.kind) && (
          <div className="source-note">
            <BookOpen size={18} /> No demonstration records or unconfirmed provider details are
            displayed.
          </div>
        )}
      </section>
    </>
  );
}
