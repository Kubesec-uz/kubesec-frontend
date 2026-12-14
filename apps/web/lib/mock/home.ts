/** Main.dc.html: the companies table preview and the CTF top-3 preview. */

export type HomeTeam = { abbr: string; name: string; color: string; course: string };

export const homeTeams: HomeTeam[] = [
  {
    abbr: "PE",
    name: "Platforma muhandisligi",
    color: "var(--color-accent)",
    course: "Pod Security",
  },
  { abbr: "SO", name: "SecOps", color: "var(--color-green-light)", course: "CKS tayyorgarlik" },
  { abbr: "DV", name: "DevOps jamoasi", color: "var(--color-warning)", course: "Supply chain" },
  {
    abbr: "IN",
    name: "Infratuzilma",
    color: "var(--color-accent-hover)",
    course: "RBAC va tarmoq",
  },
];

/** Top three of the CTF board; names and scores are placeholders in the design. */
export const homeBoard = [1, 2, 3] as const;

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

/** Home demo: question 3 of 8 in the hero. */
export const heroQuiz = {
  options: ["privileged", "baseline", "restricted"],
  correct: "baseline",
};
