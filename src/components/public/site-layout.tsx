import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Globe2, Menu, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/opporvanta-logo.png.asset.json";
import { useAuth } from "@/hooks/use-auth";
import { categories } from "@/lib/public-pages";
const navigation = [
  { label: "Official Resources", to: "/resources" },
  { label: "Learning & Skills", to: "/learning" },
  { label: "Career Centre", to: "/career" },
] as const;
export function SiteLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { session, loading } = useAuth();
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="top-strip">
        <div className="site-container flex items-center justify-between">
          <span>Discover Opportunities. Build Your Future.</span>
          <span className="flex items-center gap-2">
            <Globe2 size={13} /> Global opportunities. Local impact.
          </span>
        </div>
      </div>
      <header className="site-header">
        <div className="site-container header-inner">
          <Link to="/" className="brand" aria-label="OPPORVANTA home">
            <img src={logo.url} alt="" />
            <span className="wordmark">
              OPPORVANTA<small>OPPORTUNITY. GROWTH. POSSIBILITY.</small>
            </span>
          </Link>
          <nav aria-label="Main navigation" className="desktop-nav">
            <Link to="/" className={location.pathname === "/" ? "nav-link active" : "nav-link"}>
              Home
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="nav-dropdown">
                  Find Opportunities <ChevronDown size={13} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem asChild>
                  <Link to="/opportunities">All Opportunities</Link>
                </DropdownMenuItem>
                {categories.slice(0, 5).map((c) => (
                  <DropdownMenuItem key={c.name} asChild>
                    <a href={`/${c.slug}`}>{c.name}</a>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem asChild>
                  <Link to="/other-opportunities">Other Opportunities</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={location.pathname === item.to ? "nav-link active" : "nav-link"}
              >
                {item.label}
              </Link>
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="nav-dropdown">
                  More <ChevronDown size={13} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem asChild>
                  <Link to="/about">About</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/contact">Contact</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/submit-opportunity">Submit an Opportunity</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/dashboard">My Dashboard</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
          <div className="header-actions">
            <Button variant="ghost" size="icon" asChild title="Find opportunities">
              <Link to="/opportunities" aria-label="Find opportunities">
                <Search />
              </Link>
            </Button>
            <Button variant="ghost" asChild className="signin-link">
              <Link to={session ? "/dashboard" : "/sign-in"}>
                {session ? "My account" : "Sign In"}
              </Link>
            </Button>
            {!session && !loading && (
              <Button asChild className="register-link">
                <Link to="/register">
                  Register <ArrowUpRight />
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="mobile-toggle"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {open && (
          <nav
            className="mobile-nav site-container"
            aria-label="Mobile navigation"
            onClick={() => setOpen(false)}
          >
            <Link to="/">Home</Link>
            <Link to="/opportunities">Find Opportunities</Link>
            {categories.slice(0, 5).map((c) => (
              <a key={c.slug} href={`/${c.slug}`}>
                {c.name}
              </a>
            ))}
            <Link to="/other-opportunities">Other Opportunities</Link>
            {navigation.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/submit-opportunity">Submit an Opportunity</Link>
            <Link to={session ? "/dashboard" : "/sign-in"}>
              {session ? "My account" : "Sign In"}
            </Link>
            {!session && <Link to="/register">Register</Link>}
            <Link to="/dashboard">My Dashboard</Link>
          </nav>
        )}
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="site-container footer-grid">
          <div>
            <Link to="/" className="brand">
              <img src={logo.url} alt="" />
              <span className="wordmark">OPPORVANTA</span>
            </Link>
            <p>
              Discover Opportunities.
              <br />
              Build Your Future.
            </p>
            <p className="footer-description">
              Independent information. Practical skills.
              <br />
              More possibilities for your future.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <Link to="/opportunities">Find Opportunities</Link>
            <Link to="/resources">Official Resources</Link>
            <Link to="/learning">Learning & Digital Skills</Link>
            <Link to="/career">Career Centre</Link>
          </div>
          <div>
            <h3>OPPORVANTA</h3>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/submit-opportunity">Submit an Opportunity</Link>
            <Link to="/help">Help & FAQ</Link>
          </div>
          <div>
            <h3>Trust & Transparency</h3>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms and Conditions</Link>
            <Link to="/disclaimer">Disclaimer</Link>
            <Link to="/report-an-issue">Report an Issue</Link>
          </div>
        </div>
        <div className="site-container footer-bottom">
          <span>© {new Date().getFullYear()} OPPORVANTA. All rights reserved.</span>
          <span>Applications are made through the official provider.</span>
        </div>
      </footer>
    </>
  );
}
