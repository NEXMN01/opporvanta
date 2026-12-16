import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  GraduationCap,
  Laptop,
  Globe2,
  HandCoins,
  Trophy,
  BookOpen,
  HeartHandshake,
  FlaskConical,
  Rocket,
  ShieldCheck,
  Compass,
  FileCheck2,
  Send,
  ChartNoAxesCombined,
  Mail,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { SearchForm } from "@/components/public/search-form";
import { EmptyOpportunities } from "@/components/public/empty-opportunities";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { fetchPublishedOpportunities } from "@/lib/public-data";
import { categories } from "@/lib/public-pages";
import students from "@/assets/students.jpg.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OPPORVANTA | Discover Opportunities. Build Your Future." },
      {
        name: "description",
        content:
          "Discover education and career opportunities, practical skills and trusted resources with OPPORVANTA, an independent international information platform.",
      },
      { property: "og:title", content: "OPPORVANTA | Discover Opportunities. Build Your Future." },
      {
        property: "og:description",
        content:
          "Explore opportunities, develop your skills and access trusted resources for your next chapter.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});
const icons = [
  BriefcaseBusiness,
  GraduationCap,
  Laptop,
  Globe2,
  HandCoins,
  Trophy,
  BookOpen,
  HeartHandshake,
  FlaskConical,
  Rocket,
];
function Home() {
  const q = useQuery({ queryKey: ["public-opportunities"], queryFn: fetchPublishedOpportunities });
  const items = q.data ?? [];
  const latest = items.slice(0, 6);
  const featured = items.filter((i) => i.featured).slice(0, 3);
  return (
    <>
      <section className="home-hero">
        <img
          className="hero-image"
          src={students.url}
          alt="Students working and sharing ideas together at a table"
          fetchPriority="high"
        />
        <div className="hero-shade" />
        <div className="site-container hero-content">
          <span className="hero-eyebrow">
            <span /> A WORLD OF POSSIBILITIES
          </span>
          <h1>
            Discover Opportunities.
            <br />
            <span>Build Your Future.</span>
          </h1>
          <p>
            Explore opportunities, develop your skills and access trusted
            <br className="desktop-break" /> resources to advance your education and career.
          </p>
          <SearchForm />
          <div className="hero-actions">
            <Button variant="hero" asChild>
              <Link to="/opportunities">
                Browse Opportunities <ArrowUpRight />
              </Link>
            </Button>
            <Button variant="heroLink" asChild>
              <Link to="/learning">
                Explore Learning Resources <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="hero-trust">
            <span>
              <Globe2 size={16} /> Worldwide opportunities
            </span>
            <span>
              <ShieldCheck size={16} /> Original sources. Informed choices.
            </span>
          </div>
        </div>
        <div className="hero-caption">Every next chapter starts with a possibility.</div>
      </section>
      <section className="category-section site-container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIND YOUR PATH</span>
            <h2>One platform. Many possibilities.</h2>
            <p>Explore the opportunities that match your ambitions.</p>
          </div>
          <Link to="/opportunities" className="text-link">
            All opportunities <ArrowRight size={17} />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => {
            const Icon = icons[index] ?? BriefcaseBusiness;
            return (
              <a className="category-card" href={`/${category.slug}`} key={category.name}>
                <span className={`category-icon tone-${index % 4}`}>
                  <Icon size={23} />
                </span>
                <h3>{category.name}</h3>
                <span className="category-arrow">
                  <ArrowUpRight size={16} />
                </span>
              </a>
            );
          })}
        </div>
      </section>
      <section className="latest-section">
        <div className="site-container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">TAKE THE NEXT STEP</span>
              <h2>Latest opportunities</h2>
              <p>New possibilities for your education, career and ideas.</p>
            </div>
            <Link to="/opportunities" className="text-link">
              View all opportunities <ArrowRight size={17} />
            </Link>
          </div>
          <div className="category-tabs">
            <Link to="/opportunities" className="selected">
              All opportunities
            </Link>
            <Link to="/jobs">Jobs</Link>
            <Link to="/scholarships">Scholarships</Link>
            <Link to="/internships">Internships</Link>
            <Link to="/fellowships">Fellowships</Link>
            <Link to="/grants">Grants</Link>
          </div>
          {q.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading opportunities…</p>
          ) : latest.length === 0 ? (
            <EmptyOpportunities />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {latest.map((item) => (
                <OpportunityCard key={item.id} item={item} />
              ))}
            </div>
          )}
          <div className="featured-heading">
            <h3>Featured opportunities</h3>
            <span>Selected with care. Sponsored listings will be labelled.</span>
          </div>
          {q.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : featured.length === 0 ? (
            <EmptyOpportunities featured />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {featured.map((item) => (
                <OpportunityCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="site-container growth-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">GO BEYOND DISCOVERY</span>
            <h2>Find your opportunity. Get ready for it.</h2>
            <p>Trusted information and practical preparation for what comes next.</p>
          </div>
        </div>
        <div className="growth-grid">
          {[
            {
              icon: ShieldCheck,
              title: "Start with trusted sources",
              text: "Find official institutions and explore information at its original source.",
              to: "/resources",
              link: "Official Resources",
              tone: "resource",
            },
            {
              icon: BookOpen,
              title: "Build skills that open doors",
              text: "Explore learning pathways, digital skills and practical development resources.",
              to: "/learning",
              link: "Learning & Digital Skills",
              tone: "learning",
            },
            {
              icon: BriefcaseBusiness,
              title: "Prepare for your next chapter",
              text: "Discover guidance for your CV, applications, interviews and career planning.",
              to: "/career",
              link: "Career Centre",
              tone: "career",
            },
          ].map((item) => (
            <article key={item.to} className={`growth-item ${item.tone}`}>
              <item.icon size={30} />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <Link to={item.to} className="text-link">
                {item.link}
                <ArrowRight size={17} />
              </Link>
            </article>
          ))}
        </div>
      </section>
      <section className="how-section">
        <div className="site-container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">A CLEAR PATH FORWARD</span>
              <h2>Your future, one step at a time.</h2>
            </div>
          </div>
          <div className="steps-grid">
            {[
              {
                icon: Compass,
                title: "Discover",
                text: "Explore opportunities that interest you.",
              },
              {
                icon: FileCheck2,
                title: "Review",
                text: "Check requirements and the official source.",
              },
              {
                icon: BookOpen,
                title: "Prepare",
                text: "Build your skills and application materials.",
              },
              { icon: Send, title: "Apply", text: "Apply through the official provider." },
              {
                icon: ChartNoAxesCombined,
                title: "Track",
                text: "Keep a personal record of your progress.",
              },
            ].map((step, i) => (
              <div className="step" key={step.title}>
                <span className="step-number">0{i + 1}</span>
                <step.icon size={23} />
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
          <p className="source-note">
            OPPORVANTA never submits applications on your behalf or guarantees employment, funding
            or admission.
          </p>
        </div>
      </section>
      <section className="newsletter-section site-container">
        <div className="newsletter-icon">
          <Mail size={32} />
        </div>
        <div>
          <span className="eyebrow">STAY IN THE LOOP</span>
          <h2>A little inspiration for your next chapter.</h2>
          <p>
            Opportunity updates and learning resources. Newsletter subscriptions are not open yet.
          </p>
        </div>
        <span className="newsletter-status">COMING IN A LATER PHASE</span>
      </section>
    </>
  );
}
