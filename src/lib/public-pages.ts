export const categories = [
  { name: "Jobs", slug: "jobs", description: "Take the next step in your career." },
  { name: "Scholarships", slug: "scholarships", description: "Find a pathway to your education." },
  { name: "Internships", slug: "internships", description: "Turn your knowledge into experience." },
  {
    name: "Fellowships",
    slug: "fellowships",
    description: "Grow through research and leadership.",
  },
  { name: "Grants", slug: "grants", description: "Explore funding for your next idea." },
  {
    name: "Competitions",
    slug: "other-opportunities",
    description: "Put your ideas and skills to the test.",
  },
  {
    name: "Training",
    slug: "other-opportunities",
    description: "Build practical, in-demand skills.",
  },
  {
    name: "Volunteering",
    slug: "other-opportunities",
    description: "Make a difference and gain experience.",
  },
  {
    name: "Research",
    slug: "other-opportunities",
    description: "Contribute to knowledge and discovery.",
  },
  {
    name: "Entrepreneurship",
    slug: "other-opportunities",
    description: "Explore pathways to build a business.",
  },
] as const;
export const pageDefinitions = {
  opportunities: {
    title: "Find Opportunities",
    eyebrow: "YOUR NEXT CHAPTER",
    description: "Explore pathways into education, employment, research and entrepreneurship.",
    kind: "opportunities",
  },
  jobs: {
    title: "Jobs",
    eyebrow: "GROW YOUR CAREER",
    description:
      "Discover employment opportunities and review the original provider’s requirements.",
    kind: "opportunities",
  },
  scholarships: {
    title: "Scholarships",
    eyebrow: "INVEST IN YOUR EDUCATION",
    description: "Explore scholarship pathways for study and professional growth.",
    kind: "opportunities",
  },
  internships: {
    title: "Internships",
    eyebrow: "LEARN THROUGH EXPERIENCE",
    description: "Explore practical experience and early-career development pathways.",
    kind: "opportunities",
  },
  fellowships: {
    title: "Fellowships",
    eyebrow: "EXPAND YOUR POSSIBILITIES",
    description: "Explore research, leadership and professional fellowship pathways.",
    kind: "opportunities",
  },
  grants: {
    title: "Grants",
    eyebrow: "MOVE YOUR IDEAS FORWARD",
    description: "Explore funding pathways for projects, research and entrepreneurship.",
    kind: "opportunities",
  },
  "other-opportunities": {
    title: "Other Opportunities",
    eyebrow: "MORE WAYS TO GROW",
    description:
      "Competitions, training, volunteering, apprenticeships, conferences, research and innovation programs.",
    kind: "opportunities",
  },
  resources: {
    title: "Official Resources",
    eyebrow: "START WITH THE SOURCE",
    description:
      "A directory for discovering official institutions and their education, employment and development resources.",
    kind: "resources",
  },
  learning: {
    title: "Learning & Digital Skills",
    eyebrow: "KEEP MOVING FORWARD",
    description:
      "Build practical skills for a changing world, from programming and data to design and digital entrepreneurship.",
    kind: "learning",
  },
  career: {
    title: "Career Centre",
    eyebrow: "PREPARE WITH PURPOSE",
    description: "Build confidence for your next application, interview or career decision.",
    kind: "career",
  },
  about: {
    title: "About OPPORVANTA",
    eyebrow: "OPPORTUNITY SHOULD BE ACCESSIBLE",
    description:
      "An independent platform for opportunity discovery, education and career development.",
    kind: "about",
  },
  contact: {
    title: "Contact",
    eyebrow: "LET’S CONNECT",
    description: "Questions, feedback and concerns about OPPORVANTA.",
    kind: "contact",
  },
  privacy: {
    title: "Privacy Policy",
    eyebrow: "YOUR PRIVACY MATTERS",
    description: "How your information is handled in the current public website.",
    kind: "privacy",
  },
  terms: {
    title: "Terms and Conditions",
    eyebrow: "CLEAR EXPECTATIONS",
    description: "The terms for using OPPORVANTA’s public information website.",
    kind: "terms",
  },
  disclaimer: {
    title: "Disclaimer",
    eyebrow: "INFORMATION, NOT A GUARANTEE",
    description: "Understand the role and limits of an independent information platform.",
    kind: "disclaimer",
  },
  help: {
    title: "Help & FAQ",
    eyebrow: "A LITTLE CLARITY",
    description: "Answers to common questions about OPPORVANTA.",
    kind: "help",
  },
  "report-an-issue": {
    title: "Report an Issue",
    eyebrow: "TRUST COMES FIRST",
    description:
      "Help protect the community from inaccurate information and suspicious opportunities.",
    kind: "report",
  },
  "submit-opportunity": {
    title: "Submit an Opportunity",
    eyebrow: "OPEN A DOOR FOR SOMEONE",
    description: "Opportunity submissions will be reviewed before publication.",
    kind: "submission",
  },
  "sign-in": {
    title: "Sign In",
    eyebrow: "YOUR OPPORVANTA WORKSPACE",
    description: "Account access is not yet available.",
    kind: "account",
  },
  register: {
    title: "Register",
    eyebrow: "YOUR NEXT CHAPTER",
    description: "Registration is not yet available. Public browsing remains open to everyone.",
    kind: "account",
  },
  dashboard: {
    title: "My Dashboard",
    eyebrow: "YOUR PERSONAL WORKSPACE",
    description: "Saved opportunities and application tracking will be available in a later phase.",
    kind: "account",
  },
} as const;
export type PageKey = keyof typeof pageDefinitions;
export function pageHead(key: PageKey) {
  const page = pageDefinitions[key];
  return {
    meta: [
      { title: `${page.title} | OPPORVANTA` },
      { name: "description", content: page.description },
      { property: "og:title", content: `${page.title} | OPPORVANTA` },
      { property: "og:description", content: page.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
