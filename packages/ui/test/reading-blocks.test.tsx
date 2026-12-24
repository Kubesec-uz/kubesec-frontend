import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  headingAnchor,
  headingIds,
  PageBlocks,
  pageOutline,
  ReadingBlocks,
  terminalCommands,
  type PageBlock,
  type PageTerminalBlock,
  type ReadingLabels,
} from "../src";
import { expectNoAxeViolations } from "./axe";

const labels: ReadingLabels = {
  copy: "Nusxalash",
  copied: "Nusxalandi",
  copyCode: "Kodni nusxalash",
  copyCommands: "Buyruqlarni nusxalash",
  terminal: "Terminal",
  table: "Jadval",
  headingLink: "Boʻlimga havola",
  callout: { note: "Eslatma", warning: "Ogohlantirish", security: "Xavfsizlik" },
  quiz: "Test",
  quizOpen: "Testni ochish",
  lab: "Lab",
  labOpen: "Labni ochish",
  visual: "Vizual dars",
  visualOpen: "Vizual darsni ochish",
  video: "Video",
  videoOpen: "Videoni ochish",
};

const html = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
const p = (...content: (string | { text: string; href?: string })[]): PageBlock => ({
  type: "richText",
  nodes: [{ kind: "p", content }],
});
const draw = (blocks: PageBlock[], more: Partial<Parameters<typeof ReadingBlocks>[0]> = {}) =>
  render(<ReadingBlocks blocks={blocks} labels={labels} {...more} />);

/** The clipboard of the test: what the last copy button wrote. */
function clipboard() {
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  return { user, writeText };
}

afterEach(() => vi.restoreAllMocks());

describe("anchors", () => {
  it("are made from the text when a heading has none", () => {
    expect(headingAnchor("Oddiy Pod manifesti")).toBe("oddiy-pod-manifesti");
    expect(headingAnchor("  RBAC & ServiceAccount!  ")).toBe("rbac-serviceaccount");
    expect(headingAnchor("Что такое Pod?")).toBe("pod");
    expect(headingAnchor("Безопасность")).toBe("section");
    expect(headingAnchor("a".repeat(120))).toHaveLength(80);
  });

  it("keep the API's id, replace an invalid one and never repeat", () => {
    const blocks: PageBlock[] = [
      { type: "heading", level: 2, text: "Birinchi", id: "kirish" },
      { type: "heading", level: 3, text: "Kirish" },
      { type: "heading", level: 2, text: "Yomon", id: "Bad Id" },
      { type: "heading", level: 7, text: "Kirish", id: null },
      {
        type: "tabs",
        tabs: [{ label: "a", blocks: [{ type: "heading", level: 2, text: "Ichki" }] }],
      },
    ];
    expect([...headingIds(blocks).values()]).toEqual(["kirish", "kirish-2", "yomon", "kirish-3"]);
    expect(pageOutline(blocks)).toEqual([
      { id: "kirish", level: 2, text: "Birinchi" },
      { id: "kirish-2", level: 3, text: "Kirish" },
      { id: "yomon", level: 2, text: "Yomon" },
      { id: "kirish-3", level: 2, text: "Kirish" },
    ]);
  });
});

describe("ReadingBlocks", () => {
  it("draws nothing for an empty text", () => {
    expect(draw([]).container).toBeEmptyDOMElement();
  });

  it("heading: h2 and h3 with their anchors and a link to each", () => {
    draw([
      { type: "heading", level: 2, text: "Tuzilish", id: "tuzilish" },
      { type: "heading", level: 3, text: "Maydonlar", id: "maydonlar" },
    ]);
    const h2 = screen.getByRole("heading", { level: 2, name: "Tuzilish" });
    expect(h2).toHaveAttribute("id", "tuzilish");
    expect(screen.getByRole("heading", { level: 3, name: "Maydonlar" })).toHaveAttribute(
      "id",
      "maydonlar",
    );
    expect(screen.getByRole("link", { name: "Boʻlimga havola: Tuzilish" })).toHaveAttribute(
      "href",
      "#tuzilish",
    );
    // The link is beside the heading, so the heading's name is its text alone.
    expect(h2.querySelector("a")).toBeNull();
  });

  it("richText: paragraphs, lists and formatting; markup stays text", () => {
    const { container } = draw([
      {
        type: "richText",
        nodes: [
          {
            kind: "p",
            content: [
              html,
              { text: "qalin", bold: true },
              { text: "kod", code: true },
              { text: "ogʻma", italic: true },
            ],
          },
          { kind: "ul", items: [["bir"], ["ikki"]] },
          { kind: "ol", items: [["uch"]] },
        ],
      },
    ]);
    expect(container.querySelector("img, script")).toBeNull();
    expect(screen.getByText(html, { exact: false })).toBeInTheDocument();
    expect(screen.getByText("qalin").tagName).toBe("STRONG");
    expect(screen.getByText("kod").tagName).toBe("CODE");
    expect(screen.getByText("ogʻma").tagName).toBe("EM");
    expect(container.querySelectorAll("ul li")).toHaveLength(2);
    expect(container.querySelectorAll("ol li")).toHaveLength(1);
  });

  it("links only to safe addresses", () => {
    draw([
      p(
        { text: "yomon", href: "javascript:alert(1)" },
        { text: "boshqa-sayt", href: "//evil.example" },
        { text: "tashqi", href: "https://example.com/a" },
        { text: "langar", href: "#tuzilish" },
      ),
    ]);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "https://example.com/a",
      "#tuzilish",
    ]);
    expect(screen.getByText("yomon").closest("a")).toBeNull();
    expect(screen.getByRole("link", { name: "tashqi" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  it("code: the text as written, its language and file name, and a copy button", async () => {
    const { user, writeText } = clipboard();
    const text = "apiVersion: v1\nkind: Pod\nmetadata:\n  name: web\n" + html;
    const { container } = draw([{ type: "code", language: "yaml", text, filename: "pod.yaml" }]);
    const pre = container.querySelector("pre")!;
    expect(pre.textContent).toBe(text);
    expect(pre.querySelector("img, script")).toBeNull();
    // Reachable by keyboard, to scroll a long line.
    expect(pre).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("pod.yaml")).toBeInTheDocument();
    expect(screen.getByText("yaml")).toBeInTheDocument();
    const copy = screen.getByRole("button", { name: "Kodni nusxalash" });
    const width = copy.textContent;
    await user.click(copy);
    expect(writeText).toHaveBeenCalledWith(text);
    expect(await screen.findByText("Nusxalandi")).toHaveAttribute("aria-live", "polite");
    // The label stays in the button (hidden), so its width does not change.
    expect(copy.textContent).toContain(width);
  });

  it("terminal: the prompt is not selected and the copy takes the commands only", async () => {
    const { user, writeText } = clipboard();
    const block: PageTerminalBlock = {
      type: "terminal",
      prompt: "#",
      lines: [
        { kind: "command", text: "kubectl get pods" },
        { kind: "output", text: "NAME   READY   STATUS" },
        { kind: "output", text: "" },
        { kind: "command", text: "kubectl get ns" },
      ],
    };
    expect(terminalCommands(block)).toBe("kubectl get pods\nkubectl get ns");
    const { container } = draw([block]);
    const commands = container.querySelectorAll('[data-line="command"]');
    expect(commands).toHaveLength(2);
    const prompt = commands[0]!.querySelector("span")!;
    expect(prompt).toHaveTextContent("#");
    expect(prompt).toHaveAttribute("aria-hidden", "true");
    expect(prompt.className).toContain("select-none");
    expect(container.querySelectorAll('[data-line="output"]')).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Buyruqlarni nusxalash" }));
    expect(writeText).toHaveBeenCalledWith("kubectl get pods\nkubectl get ns");
  });

  it("terminal: the prompt is $ when none is given", () => {
    const { container } = draw([{ type: "terminal", lines: [{ kind: "command", text: "ls" }] }]);
    expect(container.querySelector('[data-line="command"]')).toHaveTextContent("$ ls");
  });

  it.each([
    ["note", "Eslatma"],
    ["warning", "Ogohlantirish"],
    ["security", "Xavfsizlik"],
  ] as const)("callout %s: its kind in words, its title and its text", (variant, name) => {
    draw([
      { type: "callout", variant, title: "Sarlavha", nodes: [{ kind: "p", content: ["Matn"] }] },
    ]);
    const note = screen.getByRole("note");
    expect(note).toHaveAttribute("data-variant", variant);
    expect(within(note).getByText(name)).toBeInTheDocument();
    expect(within(note).getByText("Sarlavha")).toBeInTheDocument();
    expect(within(note).getByText("Matn")).toBeInTheDocument();
  });

  it("image: from the app's address, with its text and caption; none without an address", () => {
    const image: PageBlock = { type: "image", mediaId: "m1", alt: "Sxema", caption: "1-rasm" };
    const { unmount } = draw([image], { mediaUrl: (id) => `/media/${id}` });
    const img = screen.getByRole("img", { name: "Sxema" });
    expect(img).toHaveAttribute("src", "/media/m1");
    // Its box has a shape before the file loads, so the text below does not move.
    expect(img.parentElement!.className).toContain("aspect-video");
    expect(screen.getByText("1-rasm")).toBeInTheDocument();
    unmount();
    draw([image]);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("table: column headers, cells and a box of its own that scrolls", () => {
    draw([
      {
        type: "table",
        caption: "Rejimlar",
        header: [["Rejim"], ["Natija"]],
        rows: [
          [["enforce"], [{ text: "rad etadi", bold: true }]],
          [["warn"], [html]],
        ],
      },
    ]);
    const region = screen.getByRole("region", { name: "Rejimlar" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region.className).toContain("overflow-x-auto");
    expect(
      within(region)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Rejim", "Natija"]);
    expect(within(region).getAllByRole("row")).toHaveLength(3);
    expect(within(region).getByText("rad etadi").tagName).toBe("STRONG");
    expect(region.querySelector("img, script")).toBeNull();
  });

  it("table: named by the page's word when it has no caption", () => {
    draw([{ type: "table", header: [["A"]], rows: [[["1"]]] }]);
    expect(screen.getByRole("region", { name: "Jadval" })).toBeInTheDocument();
  });

  it("tabs: arrow keys move and open, one tab is in the Tab order, panels stay in the page", async () => {
    const user = userEvent.setup();
    const { container } = draw([
      {
        type: "tabs",
        tabs: [
          { label: "kubectl", blocks: [p("Birinchi panel")] },
          { label: "YAML", blocks: [{ type: "code", language: "yaml", text: "kind: Pod" }] },
          {
            label: "Helm",
            blocks: [p("Uchinchi panel"), { type: "tabs", tabs: [{ label: "ichki", blocks: [] }] }],
          },
        ],
      },
    ]);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["kubectl", "YAML", "Helm"]);
    const selected = () => tabs.map((tab) => tab.getAttribute("aria-selected"));
    const order = () => tabs.map((tab) => tab.getAttribute("tabindex"));
    expect(selected()).toEqual(["true", "false", "false"]);
    expect(order()).toEqual(["0", "-1", "-1"]);
    // jsdom applies no style sheet, so the open panel is found by its state.
    const panel = () =>
      container.querySelector<HTMLElement>('[role="tabpanel"][data-state="active"]')!;
    expect(panel()).toHaveTextContent("Birinchi panel");
    expect(panel()).toHaveAccessibleName("kubectl");
    expect(panel().className).not.toContain("hidden");

    await user.click(tabs[0]!);
    await user.keyboard("{ArrowRight}");
    expect(tabs[1]).toHaveFocus();
    expect(selected()).toEqual(["false", "true", "false"]);
    expect(order()).toEqual(["-1", "0", "-1"]);
    expect(panel()).toHaveTextContent("kind: Pod");
    await user.keyboard("{End}");
    expect(tabs[2]).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(tabs[0]).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(tabs[2]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(selected()).toEqual(["true", "false", "false"]);
    // Tab leaves the strip for the open panel.
    await user.tab();
    expect(panel()).toHaveFocus();

    // Hidden panels are still there (for printing); tabs inside tabs are not drawn.
    const hidden = container.querySelectorAll('[role="tabpanel"][data-state="inactive"]');
    expect(hidden).toHaveLength(2);
    for (const element of hidden) expect(element.className).toMatch(/(^| )hidden( |$)/);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it("quiz, lab and video cards: a title and a link where the app gives an address", () => {
    draw(
      [
        { type: "quiz", lessonId: "q1", slug: "modul-testi", title: "Modul testi" },
        { type: "labLink", templateId: "pss-fix", title: "Lab nomi", label: "Oʻzingiz sinang" },
        { type: "labLink", templateId: "boshqa-lab" },
        { type: "video", lectureId: "l1" },
      ],
      {
        links: {
          quiz: (block) => `/learn/kurs/${block.slug}`,
          lab: (block) => (block.templateId === "pss-fix" ? "/play" : undefined),
          video: (block) => `/live/${block.lectureId}`,
        },
      },
    );
    expect(screen.getByText("Modul testi")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Testni ochish" })).toHaveAttribute(
      "href",
      "/learn/kurs/modul-testi",
    );
    // The author's label wins over the lab's title; without either, the lab's id.
    expect(screen.getByText("Oʻzingiz sinang")).toBeInTheDocument();
    expect(screen.getByText("boshqa-lab")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Labni ochish" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Videoni ochish" })).toHaveAttribute(
      "href",
      "/live/l1",
    );
  });

  it("a card's address is checked like any link", () => {
    draw([{ type: "quiz", lessonId: "q1", title: "Test" }], {
      links: { quiz: () => "javascript:alert(1)" },
    });
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("visual: a card with a link until a renderer is given", () => {
    const block: PageBlock = {
      type: "visual",
      visualId: "v1",
      slug: "network-policy",
      title: "NetworkPolicy",
    };
    const { unmount, container } = draw([block], { links: { visual: (b) => `/visual/${b.slug}` } });
    expect(container.querySelector('[data-block="visual"]')).not.toBeNull();
    expect(screen.getByText("NetworkPolicy")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vizual darsni ochish" })).toHaveAttribute(
      "href",
      "/visual/network-policy",
    );
    unmount();
    draw([block], { renderVisual: (b) => <svg role="img" aria-label={b.title ?? ""} /> });
    expect(screen.getByRole("img", { name: "NetworkPolicy" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("video: framed only when the app knows the player, and only over https", () => {
    const videoEmbed = (url: string) => `${url}?embed`;
    const { container, unmount } = draw(
      [{ type: "video", url: "https://video.example/v/1", embedUrl: "https://video.example/v/1" }],
      { videoEmbed },
    );
    const frame = container.querySelector("iframe")!;
    expect(frame).toHaveAttribute("src", "https://video.example/v/1?embed");
    expect(frame).toHaveAttribute("title", "Video");
    // The box has its shape before the frame loads.
    expect(frame.parentElement!.className).toContain("aspect-video");
    unmount();
    const plain = draw([{ type: "video", embedUrl: "http://video.example/v/1" }], { videoEmbed });
    expect(plain.container.querySelector("iframe")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    plain.unmount();
    draw([{ type: "video", embedUrl: "https://video.example/v/2" }], { videoEmbed: () => null });
    expect(screen.getByRole("link", { name: "Videoni ochish" })).toHaveAttribute(
      "href",
      "https://video.example/v/2",
    );
  });

  it("leaves out blocks of the About page's set and says the content's language", () => {
    const { container } = draw([{ type: "hero", title: "Sarlavha" }, p("Matn")], { lang: "uz" });
    expect(screen.queryByText("Sarlavha")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("lang", "uz");
  });

  it("every block together has no accessibility violations", async () => {
    const { container } = draw(
      [
        { type: "heading", level: 2, text: "Tuzilish", id: "tuzilish" },
        p("Matn ", { text: "havola", href: "/courses" }),
        { type: "code", language: "bash", text: "kubectl get pods" },
        {
          type: "terminal",
          lines: [
            { kind: "command", text: "ls" },
            { kind: "output", text: "a" },
          ],
        },
        { type: "callout", variant: "security", nodes: [{ kind: "p", content: ["Matn"] }] },
        { type: "image", mediaId: "m1", alt: "Sxema" },
        { type: "table", header: [["A"], ["B"]], rows: [[["1"], ["2"]]] },
        {
          type: "tabs",
          tabs: [
            { label: "A", blocks: [p("a")] },
            { label: "B", blocks: [p("b")] },
          ],
        },
        { type: "quiz", lessonId: "q", slug: "q", title: "Test" },
        { type: "labLink", templateId: "lab", title: "Lab" },
        { type: "visual", visualId: "v", slug: "v", title: "Vizual" },
        { type: "video", lectureId: "l" },
      ],
      {
        mediaUrl: (id) => `/media/${id}`,
        links: { quiz: () => "/q", lab: () => "/l", visual: () => "/v", video: () => "/live/l" },
      },
    );
    for (const type of [
      "heading",
      "code",
      "terminal",
      "callout",
      "table",
      "tabs",
      "quiz",
      "labLink",
      "visual",
      "video",
    ]) {
      expect(container.querySelector(`[data-block="${type}"]`), type).not.toBeNull();
    }
    await expectNoAxeViolations(container);
  });
});

describe("PageBlocks with reading blocks", () => {
  const blocks: PageBlock[] = [
    { type: "heading", level: 2, text: "Sarlavha" },
    p("Matn"),
    { type: "code", language: "bash", text: "kubectl get pods" },
  ];

  it("leaves them out without the reading labels", () => {
    const { container } = render(<PageBlocks blocks={blocks} labels={{ photo: "Rasm" }} />);
    expect(screen.getByText("Matn")).toBeInTheDocument();
    expect(container.querySelector("pre")).toBeNull();
  });

  it("draws them with the labels", () => {
    const { container } = render(
      <PageBlocks blocks={blocks} labels={{ photo: "Rasm", reading: labels }} />,
    );
    expect(container.querySelector("pre")).toHaveTextContent("kubectl get pods");
    // The About page's heading has no anchor link.
    expect(screen.queryByRole("link")).toBeNull();
  });
});
