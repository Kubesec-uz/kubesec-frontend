import type { Schemas } from "@kubesec/api-client";

/**
 * About.dc.html team cards: four placeholders until real people are confirmed. The placeholder
 * texts are catalogue keys (`about.memberName`, `about.memberRole`), so each language has its own.
 */
export const aboutTeam = [1, 2, 3, 4] as const;

/** The About texts of the catalogue (`about` in messages/*.json) that the page is made of. */
export type AboutTexts = {
  eyebrow: string;
  title: string;
  lead: string;
  values: { title: string; text: string }[];
  teamTitle: string;
  memberName: string;
  memberRole: string;
};

/**
 * The page as blocks, from the catalogue: what is shown while the API has no `about` page (an
 * empty database, or the API does not answer). core-api seeds the same blocks (backend contract
 * 2.8), so the page looks the same either way.
 */
export function aboutBlocks(t: AboutTexts): Schemas["PageBlock"][] {
  return [
    { type: "hero", eyebrow: t.eyebrow, title: t.title, lead: t.lead },
    { type: "cards", items: t.values },
    { type: "heading", level: 2, text: t.teamTitle },
    ...aboutTeam.map((): Schemas["PageBlock"] => ({
      type: "teamMember",
      name: t.memberName,
      role: t.memberRole,
    })),
  ];
}
