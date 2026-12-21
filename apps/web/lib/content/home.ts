/** Main.dc.html: static marketing content (companies table, testimonials, sample question). */

/**
 * The sample teams of the companies table. Their names and courses are catalogue texts
 * (`home.business.sample.<key>`), so each language shows its own sample.
 */
export const homeTeams = [
  { key: "pe", abbr: "PE", color: "var(--color-accent)" },
  { key: "so", abbr: "SO", color: "var(--color-green-light)" },
  { key: "dv", abbr: "DV", color: "var(--color-warning)" },
  { key: "in", abbr: "IN", color: "var(--color-accent-hover)" },
] as const;

/**
 * Figures the design leaves as "[N]" until the owner gives the real ones. The messages take them
 * as arguments (`{n}`), so a real number later changes only this file (formatted with
 * `formatNumber`), not the three catalogues.
 */
export const homeFigures = {
  /** The hero's demo learner: KUBE points, weekly rank, course progress (%). */
  demoKube: "[N]",
  demoRank: "[N]",
  demoProgress: "[N]",
  /** The social-proof strip: learners and the average rating. */
  students: "[N]",
  rating: "[N]",
  /** The companies table: members per team. */
  teamMembers: "[N]",
} as const;

/** Testimonial slots; the design has three placeholders and no real reviews. */
export const homeQuotes = [1, 2, 3] as const;

/** Decorative avatar stack in the social-proof strip. */
export const proofAvatars = [
  "var(--color-line-accent)",
  "var(--color-brand)",
  "#0E7A4F",
  "var(--color-green)",
];

/** Topics listed in the social-proof strip. */
export const proofTopics = [
  "RBAC",
  "NetworkPolicy",
  "Pod Security",
  "Trivy",
  "Vault",
  "Falco",
  "CKS",
];
