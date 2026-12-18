/**
 * Web Culture → Projects: live things we've built, shown on webculture.au/projects. Each one has its own page at
 * /projects/<slug>. Pure data — add a project here and it appears in the list, the menu-free sitemap and its page.
 */

export interface AgencyProject {
  slug: string;
  name: string;
  /** one line on the card */ blurb: string;
  /** the page's big heading */ title: string;
  lede: string;
  metaTitle: string;
  metaDescription: string;
  tags: string[];
  /** what it does, in plain words */ features: { title: string; text: string }[];
  /** how it's built (for the curious) */ built: string[];
  status: "Live" | "Beta";
}

export const PROJECTS: AgencyProject[] = [
  {
    slug: "measure-kit",
    name: "Measure Kit",
    blurb: "Set-out calculators for builders and glaziers: stud spacing, glass balustrade panels and spigots, whole-deck balustrade plans, and deck and pergola planners with priced materials lists.",
    title: "Measure Kit: set-out tools for site",
    lede: "Type in a measurement and get the layout, with every mark measured from where your tape is hooked. Draw a deck side by side, add posts, and get the glass, gaps and spigot positions for every space. Sign in with your email to save jobs.",
    metaTitle: "Measure Kit — Stud Spacing, Glass Balustrade & Deck Calculator",
    metaDescription: "Free set-out tools: even stud spacing with tape marks, best-fit glass balustrade panels with spigot positions, a deck balustrade planner, and a deck planner for bearers, joists, decking and materials.",
    tags: ["Web app", "Calculator", "Saves to EventureOS", "Works on phones"],
    features: [
      { title: "Stud Spacer", text: "Even stud centres for any gap at 300, 450 or 600 maximum, or a set number. Marks are measured from the end of the frame, the inside face or the stud centre, whichever your tape is on." },
      { title: "Glass Balustrade", text: "The best panel sizes for a run, either all one size with even gaps or two sizes for tighter gaps, plus where every spigot goes." },
      { title: "Balustrade Plan", text: "Build the deck side by side with corners, walls and posts. Each space between posts gets its own best-fit glass, and the cut list totals the whole job." },
      { title: "Deck Planner", text: "Bearers, posts and joists sized and spaced from published span tables (H3 treated pine or F17 hardwood), every decking row with staggered joins, a height check, and a materials list you can price item by item." },
      { title: "Pergola Planner", text: "Flat, skillion, gable and Dutch gable roofs in corrugated steel, polycarbonate or insulated panel. Rafters, beams, ridge and posts in timber or DuraGal steel are sized from published span tables for your wind class, with a fewest-posts option, fascia or top-plate riser mounting, a side view with post heights, and a priced materials list." },
      { title: "Saved jobs", text: "Contractors sign in with a one-time email code and their jobs are kept in their own account, ready on site or back in the office." },
    ],
    built: [
      "Runs inside the Web Culture site, built on EventureOS (Next.js and Supabase).",
      "Jobs are stored per person with row-level security, so nobody else can read them.",
      "Drawings are generated live as scale SVG, so they stay sharp on any screen.",
    ],
    status: "Beta",
  },
];

export const projectBySlug = (slug: string) => PROJECTS.find((p) => p.slug === slug) ?? null;
