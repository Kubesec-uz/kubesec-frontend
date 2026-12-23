import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { groupPageBlocks, isSafeHref, PageBlocks, type PageBlock } from "../src";
import { expectNoAxeViolations } from "./axe";

const labels = { photo: "Rasm" };

type About = {
  eyebrow: string;
  title: string;
  lead: string;
  values: { title: string; text: string }[];
  teamTitle: string;
  photo: string;
  memberName: string;
  memberRole: string;
};

const about = (locale: string) =>
  (
    JSON.parse(
      readFileSync(join(__dirname, "../../../apps/web/messages", `${locale}.json`), "utf8"),
    ) as { about: About }
  ).about;

/** The blocks the API seeds from the messages (contract 2.8). */
const seed = (t: About): PageBlock[] => [
  { type: "hero", eyebrow: t.eyebrow, title: t.title, lead: t.lead },
  { type: "cards", items: t.values },
  { type: "heading", level: 2, text: t.teamTitle },
  ...[1, 2, 3, 4].map((): PageBlock => ({
    type: "teamMember",
    name: t.memberName,
    role: t.memberRole,
  })),
];

const card = "rounded-card border border-line bg-card p-6";

/** The content sections of apps/web/app/[locale]/(public)/about/page.tsx before step 20. */
function AboutBefore({ t }: { t: About }) {
  return (
    <div className="flex flex-col gap-[72px]">
      <section className="flex max-w-[820px] flex-col gap-4">
        <span className="text-13 text-accent font-mono">{t.eyebrow}</span>
        <h1 className="font-heading text-52 text-fg max-sm:text-40 m-0 leading-[1.1] font-bold">
          {t.title}
        </h1>
        <p className="text-18 text-subtle m-0 leading-[1.7]">{t.lead}</p>
      </section>

      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-5 p-0">
        {t.values.map((value) => (
          <li key={value.title} className={`flex flex-col gap-2.5 ${card}`}>
            <h2 className="font-heading text-20 text-fg m-0 font-semibold">{value.title}</h2>
            <p className="text-15 text-subtle m-0 leading-[1.6]">{value.text}</p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="team" className="flex flex-col gap-6">
        <h2 id="team" className="font-heading text-32 text-fg m-0 font-bold">
          {t.teamTitle}
        </h2>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-5 p-0">
          {[1, 2, 3, 4].map((slot) => (
            <li key={slot} className={`flex flex-col items-center gap-3 text-center ${card}`}>
              <span className="bg-line-accent text-12 text-accent-pale flex size-24 items-center justify-center rounded-full">
                {t.photo}
              </span>
              <span className="text-17 text-fg font-semibold">{t.memberName}</span>
              <span className="text-14 text-subtle">{t.memberRole}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

describe("PageBlocks", () => {
  it.each(["uz", "ru", "en"])("draws today's About page from its blocks (%s)", async (locale) => {
    const t = about(locale);
    const before = render(<AboutBefore t={t} />).container.innerHTML;
    const { container } = render(<PageBlocks blocks={seed(t)} labels={{ photo: t.photo }} />);
    // Only the anchor of the team title differs: it is the place of the block now.
    expect(container.innerHTML.replaceAll("page-block-2", "team")).toBe(before);
    await expectNoAxeViolations(container);
  });

  it("draws nothing for an empty page", () => {
    const { container } = render(<PageBlocks blocks={[]} labels={labels} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders markup in a text as text", () => {
    const html = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    const { container } = render(
      <PageBlocks
        labels={labels}
        blocks={[
          { type: "hero", title: html, lead: html, eyebrow: html },
          { type: "richText", nodes: [{ kind: "p", content: [html, { text: html, bold: true }] }] },
          { type: "cards", title: html, items: [{ title: html, text: html }] },
          { type: "stats", items: [{ value: html, label: html }] },
          { type: "teamMember", name: html, role: html, bio: html },
        ]}
      />,
    );
    expect(container.querySelector("img, script")).toBeNull();
    expect(container.querySelectorAll("[onerror]").length).toBe(0);
    expect(screen.getAllByText(html).length).toBeGreaterThan(10);
  });

  it("links only to safe addresses", () => {
    render(
      <PageBlocks
        labels={labels}
        blocks={[
          {
            type: "richText",
            nodes: [
              {
                kind: "p",
                content: [
                  { text: "yomon", href: "javascript:alert(1)" },
                  { text: "boshqa-sayt", href: "//evil.example" },
                  { text: "tashqi", href: "https://example.com/a" },
                  { text: "ichki", href: "/courses" },
                  { text: "pochta", href: "mailto:a@example.com" },
                ],
              },
            ],
          },
          {
            type: "teamMember",
            name: "A",
            role: "B",
            links: [
              { label: "data", href: "data:text/html,x" },
              { label: "GitHub", href: "https://github.com/example" },
            ],
          },
          { type: "cta", title: "T", buttonLabel: "Bosing", href: "vbscript:x" },
          { type: "cta", title: "T2", buttonLabel: "Kurslar", href: "/courses" },
        ]}
      />,
    );
    expect(screen.getByText("yomon").closest("a")).toBeNull();
    expect(screen.getByText("boshqa-sayt").closest("a")).toBeNull();
    expect(screen.queryByText("data")).toBeNull();
    expect(screen.queryByText("Bosing")).toBeNull();
    expect(screen.getByRole("link", { name: "tashqi" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getByRole("link", { name: "ichki" })).toHaveAttribute("href", "/courses");
    expect(screen.getByRole("link", { name: "pochta" })).not.toHaveAttribute("rel");
    expect(screen.getByRole("link", { name: "GitHub" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kurslar" })).toHaveAttribute("href", "/courses");
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toMatch(/^(javascript|data|vbscript):/);
    }
  });

  it("draws every block type accessibly", async () => {
    const { container } = render(
      <PageBlocks
        lang="uz"
        labels={labels}
        mediaUrl={(id) => `/api/v1/media/${id}`}
        blocks={[
          { type: "hero", title: "Sarlavha" },
          { type: "heading", level: 2, text: "Ikkinchi" },
          {
            type: "richText",
            nodes: [
              {
                kind: "p",
                content: ["Oddiy ", { text: "qalin", bold: true }, { text: "kod", code: true }],
              },
              { kind: "ul", items: [["bir"], [{ text: "ikki", italic: true }]] },
              { kind: "ol", items: [["uch"]] },
            ],
          },
          { type: "heading", level: 3, text: "Uchinchi" },
          { type: "image", mediaId: "m1", alt: "Klaster sxemasi", caption: "Izoh" },
          { type: "cards", title: "Qadriyatlar", items: [{ title: "Bir", text: "Matn" }] },
          { type: "stats", items: [{ value: "50", label: "lab" }] },
          {
            type: "teamMember",
            name: "[ISM FAMILIYA]",
            role: "[LAVOZIM]",
            photoMediaId: "p1",
            photoAlt: "Portret",
          },
          {
            type: "cta",
            title: "Boshlang",
            text: "Matn",
            buttonLabel: "Kurslar",
            href: "/courses",
          },
        ]}
      />,
    );
    expect(container.firstElementChild).toHaveAttribute("lang", "uz");
    expect(screen.getByRole("heading", { level: 1, name: "Sarlavha" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Uchinchi" })).toBeInTheDocument();
    // Under a titled cards block the cards are third-level headings.
    expect(screen.getByRole("heading", { level: 3, name: "Bir" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Klaster sxemasi" })).toHaveAttribute(
      "src",
      "/api/v1/media/m1",
    );
    expect(screen.getByRole("img", { name: "Portret" })).toHaveAttribute("src", "/api/v1/media/p1");
    expect(screen.getByText("qalin").tagName).toBe("STRONG");
    expect(screen.getByText("ikki").tagName).toBe("EM");
    expect(screen.getByText("kod").tagName).toBe("CODE");
    expect(screen.getByText("lab").tagName).toBe("DT");
    expect(screen.queryByText("Rasm")).toBeNull();
    await expectNoAxeViolations(container);
  });

  it("takes the block's own address when the app gives none, and can draw the hero as h2", () => {
    render(
      <PageBlocks
        labels={labels}
        heroLevel={2}
        blocks={[
          { type: "hero", title: "Sarlavha" },
          { type: "image", mediaId: "m2", mediaUrl: "/api/v1/media/m2", alt: "Tayyor" },
          { type: "teamMember", name: "A", role: "B", photoUrl: "/api/v1/media/x" },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Sarlavha" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Tayyor" })).toHaveAttribute("src", "/api/v1/media/m2");
    // An address without the photo's id is not a photo.
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("leaves out an image whose address is not known", () => {
    render(<PageBlocks labels={labels} blocks={[{ type: "image", mediaId: "m1", alt: "Yoʻq" }]} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("groupPageBlocks", () => {
  const member: PageBlock = { type: "teamMember", name: "A", role: "B" };
  const heading: PageBlock = { type: "heading", level: 2, text: "Jamoa" };
  const text: PageBlock = { type: "richText", nodes: [] };

  it("gives the heading before team members to their grid", () => {
    expect(groupPageBlocks([text, heading, member, member, text, member])).toEqual([
      { kind: "prose", index: 0, blocks: [text] },
      { kind: "team", index: 1, heading, members: [member, member] },
      { kind: "prose", index: 4, blocks: [text] },
      { kind: "team", index: 5, members: [member] },
    ]);
  });

  it("keeps a heading that is followed by text in the text column", () => {
    expect(groupPageBlocks([heading, text, member])).toEqual([
      { kind: "prose", index: 0, blocks: [heading, text] },
      { kind: "team", index: 2, members: [member] },
    ]);
  });
});

describe("isSafeHref", () => {
  it("accepts what the API accepts", () => {
    for (const href of ["https://a.uz", "http://a.uz", "mailto:a@b.uz", "#contact", "/uz/about"]) {
      expect(isSafeHref(href)).toBe(true);
    }
  });

  it("refuses scripts, other schemes, protocol-relative and odd characters", () => {
    for (const href of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      " javascript:alert(1)",
      "data:text/html,x",
      "//evil.example",
      "/\\evil.example",
      "https://a.uz/\u0000",
      "/a\nb",
      "ftp://a.uz",
      "about",
      "",
    ]) {
      expect(isSafeHref(href)).toBe(false);
    }
  });
});
