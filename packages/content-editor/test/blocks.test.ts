import type { Schemas } from "@kubesec/api-client";
import type { PageBlock as RenderedBlock } from "@kubesec/ui/page-blocks";
import { describe, expect, it } from "vitest";
type PageBlock = Schemas["PageBlock"];
type PageRichTextNode = Schemas["PageNode"];

import {
  applyTool,
  blocksWithIssues,
  checkPage,
  emptyBlock,
  freeKey,
  fromEditor,
  isBlank,
  issuesFromPointers,
  LIMITS,
  moveBlock,
  PAGE_TYPES,
  READING_TYPES,
  removeBlock,
  replaceBlock,
  richTextToSource,
  sourceToRichText,
  toEditor,
  adoptAnchors,
  checkBlocks,
  issuesInTab,
  transcriptToLines,
  withColumn,
  withoutColumn,
  withoutRow,
  withRow,
  type Edit,
  type EditorBlock,
} from "../src/blocks";

describe("rich text", () => {
  const nodes: PageRichTextNode[] = [
    {
      kind: "p",
      content: [
        "Oddiy matn, ",
        { text: "qalin", bold: true },
        " va ",
        { text: "kursiv", italic: true },
        ", ",
        { text: "kubectl get pods", code: true },
        ", ",
        { text: "havola", href: "https://kubesec.uz/docs" },
        ".",
      ],
    },
    { kind: "ul", items: [["bir"], [{ text: "ikki", bold: true, italic: true }, " davomi"]] },
    { kind: "ol", items: [["birinchi"], [{ text: "ikkinchi", href: "/courses", bold: true }]] },
  ];

  it("is written as text with a little Markdown", () => {
    expect(richTextToSource(nodes)).toBe(
      [
        "Oddiy matn, **qalin** va _kursiv_, `kubectl get pods`, [havola](https://kubesec.uz/docs).",
        "- bir\n- **_ikki_** davomi",
        "1. birinchi\n2. [**ikkinchi**](/courses)",
      ].join("\n\n"),
    );
  });

  it("comes back as it was stored", () => {
    expect(sourceToRichText(richTextToSource(nodes))).toEqual(nodes);
  });

  it("keeps signs that are text, not formatting", () => {
    const tricky: PageRichTextNode[] = [
      {
        kind: "p",
        content: ["- bu roʻyxat emas, 2 * 3 * 4, _kube_system_ va my_var, [qavs] \\ `"],
      },
      { kind: "p", content: ["1. bu ham roʻyxat emas"] },
      {
        kind: "p",
        content: [
          { text: "a_b `c` \\", code: true },
          { text: "x", italic: true },
          " y",
          { text: "**", bold: true },
          { text: "z", bold: true, italic: true, code: true, href: "https://a.uz/x_y_(1) 2" },
        ],
      },
      { kind: "ul", items: [["- ichida"], ["1. raqam"]] },
    ];
    const back = sourceToRichText(richTextToSource(tricky));
    // The address comes back with its space and brackets encoded; the rest is the same.
    expect(back).toEqual(
      JSON.parse(JSON.stringify(tricky).replace("x_y_(1) 2", "x_y_%281%29%202")) as unknown,
    );
  });

  it("reads formatting inside formatting", () => {
    expect(sourceToRichText("**qalin _va kursiv_ `kod`** [_x_ y](#a)")).toEqual([
      {
        kind: "p",
        content: [
          { text: "qalin ", bold: true },
          { text: "va kursiv", bold: true, italic: true },
          { text: " ", bold: true },
          { text: "kod", bold: true, code: true },
          " ",
          { text: "x", italic: true, href: "#a" },
          { text: " y", href: "#a" },
        ],
      },
    ]);
  });

  it("leaves a sign that never closes as text", () => {
    expect(sourceToRichText("a ** b _ c ` d [e] f [g](h i)")).toEqual([
      { kind: "p", content: ["a ** b _ c ` d [e] f [g](h i)"] },
    ]);
    expect(sourceToRichText("kube_system")).toEqual([{ kind: "p", content: ["kube_system"] }]);
  });

  it("takes an underscore inside a word as a letter", () => {
    const names = "kube_system va pod_security_policy, a_b_c, 1_000_000";
    expect(sourceToRichText(names)).toEqual([{ kind: "p", content: [names] }]);
    // Written back without a backslash: nothing in it could be read as italics.
    expect(richTextToSource([{ kind: "p", content: [names] }])).toBe(names);
    expect(sourceToRichText("_kube_system_ va _oʻzbekcha_, (_qavs ichida_).")).toEqual([
      {
        kind: "p",
        content: [
          { text: "kube_system", italic: true },
          " va ",
          { text: "oʻzbekcha", italic: true },
          ", (",
          { text: "qavs ichida", italic: true },
          ").",
        ],
      },
    ]);
    expect(sourceToRichText("snake_case_ va _yarim")).toEqual([
      { kind: "p", content: ["snake_case_ va _yarim"] },
    ]);
  });

  it("keeps the text when half a word is italic, which underscores cannot say", () => {
    const half: PageRichTextNode[] = [
      { kind: "p", content: ["yarim", { text: "kursiv", italic: true, bold: true }, " soʻz"] },
    ];
    expect(richTextToSource(half)).toBe("yarim**kursiv** soʻz");
  });

  it("reads lines, lists and empty lines", () => {
    expect(
      sourceToRichText("Bir\r\nikki\r\n\r\n\r\n- a\n-   b\n1. c\n7. d\nMatn\n- e\n\n-\n   \n"),
    ).toEqual([
      { kind: "p", content: ["Bir ikki"] },
      { kind: "ul", items: [["a"], ["b"]] },
      { kind: "ol", items: [["c"], ["d"]] },
      { kind: "p", content: ["Matn"] },
      { kind: "ul", items: [["e"]] },
      { kind: "p", content: ["-"] },
    ]);
    expect(sourceToRichText(" \n\n ")).toEqual([]);
  });

  it("never produces markup: a tag stays text", () => {
    expect(sourceToRichText("<script>alert(1)</script> [x](javascript:alert(1))")).toEqual([
      {
        kind: "p",
        content: ["<script>alert(1)</script> ", { text: "x", href: "javascript:alert(1" }, ")"],
      },
    ]);
  });
});

describe("blocks of a page", () => {
  const blocks: PageBlock[] = [
    { type: "hero", eyebrow: "// biz haqimizda", title: "Sarlavha", lead: "Kirish" },
    { type: "heading", level: 3, text: "Jamoa" },
    { type: "richText", nodes: [{ kind: "p", content: ["Matn ", { text: "qalin", bold: true }] }] },
    {
      type: "image",
      mediaId: "0b6f3c1e-0000-4000-8000-000000000001",
      alt: "Sxema",
      caption: "Izoh",
    },
    {
      type: "teamMember",
      name: "[ISM FAMILIYA]",
      role: "[LAVOZIM]",
      bio: "Bio",
      photoMediaId: "0b6f3c1e-0000-4000-8000-000000000002",
      photoAlt: "Portret",
      links: [{ label: "GitHub", href: "https://github.com/example" }],
    },
    { type: "cards", title: "Qadriyatlar", items: [{ title: "Bir", text: "Matn" }] },
    { type: "stats", items: [{ value: "50", label: "lab" }] },
    { type: "cta", title: "Boshlang", text: "Matn", buttonLabel: "Kurslar", href: "/courses" },
  ];

  it("go through the form unchanged", () => {
    expect(fromEditor(toEditor(blocks))).toEqual(blocks);
  });

  it("are what the renderer takes", () => {
    // The form answers the API's blocks; those of a page are the ones the renderer knows.
    const rendered = fromEditor(toEditor(blocks)).filter(
      (block): block is PageBlock & RenderedBlock => PAGE_TYPES.includes(block.type),
    );
    expect(rendered).toHaveLength(blocks.length);
  });

  it("drop the addresses the API adds to its answers", () => {
    const answered: PageBlock[] = [
      { type: "image", mediaId: "m", mediaUrl: "/api/v1/media/m", alt: "Sxema" },
      {
        type: "teamMember",
        name: "A",
        role: "B",
        photoMediaId: "p",
        photoUrl: "/x",
        photoAlt: "P",
      },
    ];
    expect(fromEditor(toEditor(answered))).toEqual([
      { type: "image", mediaId: "m", alt: "Sxema" },
      { type: "teamMember", name: "A", role: "B", photoMediaId: "p", photoAlt: "P" },
    ]);
  });

  it("leave out empty optional fields and trim texts", () => {
    const minimal: PageBlock[] = [
      { type: "hero", title: "Sarlavha" },
      { type: "image", mediaId: "m", alt: "Sxema" },
      { type: "teamMember", name: "A", role: "B" },
      { type: "cards", items: [{ title: "Bir", text: "Matn" }] },
      { type: "cta", title: "T", buttonLabel: "B", href: "#contact" },
    ];
    const form = toEditor(minimal);
    expect(fromEditor(form)).toEqual(minimal);
    // Optional fields that the API answers as null are empty fields too.
    expect(toEditor([{ type: "hero", title: "S", eyebrow: null, lead: null }])[0]).toEqual({
      key: "b0",
      type: "hero",
      eyebrow: "",
      title: "S",
      lead: "",
    });
    expect(
      fromEditor([{ key: "k", type: "hero", eyebrow: "  ", title: "  Sarlavha ", lead: " a " }]),
    ).toEqual([{ type: "hero", title: "Sarlavha", lead: "a" }]);
  });

  it("send a photo's alt text only with a photo", () => {
    const member: EditorBlock = {
      ...emptyBlock("teamMember", "k"),
      type: "teamMember",
      name: "A",
      role: "B",
      bio: "",
      photoMediaId: "",
      photoAlt: "Eski rasm",
      links: [],
    };
    expect(fromEditor([member])).toEqual([{ type: "teamMember", name: "A", role: "B" }]);
  });

  it("are never sent with the form's own key", () => {
    for (const block of fromEditor(toEditor(blocks))) expect(block).not.toHaveProperty("key");
  });

  it("start empty for every type", () => {
    for (const type of [
      "hero",
      "heading",
      "richText",
      "image",
      "teamMember",
      "cards",
      "stats",
      "cta",
    ] as const) {
      const block = emptyBlock(type, "k");
      expect(block.type).toBe(type);
      expect(isBlank(block)).toBe(true);
    }
    expect(isBlank({ key: "k", type: "heading", level: 2, text: "x", id: "" })).toBe(false);
  });
});

describe("the block list", () => {
  const list = ["a", "b", "c"];

  it("moves a block one place", () => {
    expect(moveBlock(list, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveBlock(list, 2, -1)).toEqual(["a", "c", "b"]);
    expect(list).toEqual(["a", "b", "c"]);
  });

  it("stays the same at either end", () => {
    expect(moveBlock(list, 0, -1)).toBe(list);
    expect(moveBlock(list, 2, 1)).toBe(list);
    expect(moveBlock(list, 5, -1)).toBe(list);
  });

  it("removes and replaces", () => {
    expect(removeBlock(list, 1)).toEqual(["a", "c"]);
    expect(replaceBlock(list, 1, "x")).toEqual(["a", "x", "c"]);
  });

  it("names a new block with a key that is free", () => {
    expect(freeKey([])).toBe("n0");
    expect(freeKey([{ key: "b0" }, { key: "n2" }, { key: "n3" }])).toBe("n4");
  });
});

describe("checkPage", () => {
  const page = (blocks: EditorBlock[], title = "Biz haqimizda") => ({
    title,
    description: "",
    blocks,
  });
  const block = <T extends EditorBlock["type"]>(type: T, fields: object): EditorBlock =>
    ({ ...emptyBlock(type, "k"), ...fields }) as EditorBlock;

  it("accepts a complete page", () => {
    expect(
      checkPage(
        page([
          block("hero", { title: "Sarlavha" }),
          block("richText", { source: "Matn [havola](/courses)" }),
          block("image", { mediaId: "m", alt: "Sxema" }),
          block("teamMember", { name: "A", role: "B" }),
          block("cards", { items: [{ title: "Bir", text: "Matn" }] }),
          block("stats", { items: [{ value: "50", label: "lab" }] }),
          block("cta", { title: "T", buttonLabel: "B", href: "mailto:a@example.com" }),
        ]),
      ),
    ).toEqual([]);
  });

  it("needs a title and at least one block", () => {
    expect(checkPage(page([], " "))).toEqual([
      { block: null, field: "title", problem: "required" },
      { block: null, field: "blocks", problem: "none" },
    ]);
  });

  it("needs alt text for an image and for a member's photo", () => {
    expect(
      checkPage(
        page([
          block("image", { mediaId: "m", alt: "  " }),
          block("image", { alt: "Sxema" }),
          block("teamMember", { name: "A", role: "B", photoMediaId: "p" }),
          block("teamMember", { name: "A", role: "B" }),
        ]),
      ),
    ).toEqual([
      { block: 0, field: "alt", problem: "required" },
      { block: 1, field: "mediaId", problem: "required" },
      { block: 2, field: "photoAlt", problem: "required" },
    ]);
  });

  it("refuses unsafe addresses everywhere", () => {
    expect(
      checkPage(
        page([
          block("cta", { title: "T", buttonLabel: "B", href: "javascript:alert(1)" }),
          block("richText", { source: "[x](javascript:alert) [y](//evil.example)" }),
          block("teamMember", {
            name: "A",
            role: "B",
            links: [
              { label: "ok", href: "https://example.com" },
              { label: "", href: "data:text/html,x" },
            ],
          }),
        ]),
      ),
    ).toEqual([
      { block: 0, field: "href", problem: "unsafeHref" },
      { block: 1, field: "source", problem: "unsafeHref" },
      { block: 2, field: "links.1.label", problem: "required" },
      { block: 2, field: "links.1.href", problem: "unsafeHref" },
    ]);
  });

  it("knows the limits of the contract", () => {
    const long = (n: number) => "a".repeat(n + 1);
    expect(
      checkPage({
        title: long(LIMITS.pageTitle),
        description: long(LIMITS.pageDescription),
        blocks: [
          block("hero", { title: long(LIMITS.title), eyebrow: long(LIMITS.eyebrow) }),
          block("cards", { items: Array.from({ length: 13 }, () => ({ title: "a", text: "b" })) }),
          block("stats", { items: [] }),
          block("stats", { items: [{ value: long(LIMITS.statValue), label: "" }] }),
          block("richText", { source: "" }),
          block("richText", { source: long(LIMITS.inlineText) }),
          block("teamMember", {
            name: "A",
            role: "B",
            links: Array.from({ length: 6 }, () => ({ label: "a", href: "#a" })),
          }),
        ],
      }),
    ).toEqual([
      { block: null, field: "title", problem: "tooLong" },
      { block: null, field: "description", problem: "tooLong" },
      { block: 0, field: "eyebrow", problem: "tooLong" },
      { block: 0, field: "title", problem: "tooLong" },
      { block: 1, field: "items", problem: "tooMany" },
      { block: 2, field: "items", problem: "none" },
      { block: 3, field: "items.0.value", problem: "tooLong" },
      { block: 3, field: "items.0.label", problem: "required" },
      { block: 4, field: "source", problem: "none" },
      { block: 5, field: "source", problem: "tooLong" },
      { block: 6, field: "links", problem: "tooMany" },
    ]);
  });

  it("counts letters, not UTF-16 units", () => {
    const title = "😀".repeat(LIMITS.title);
    expect(checkPage(page([block("hero", { title })]))).toEqual([]);
  });
});

describe("the rich text toolbar", () => {
  const at = (value: string, selected: string) => {
    const start = value.indexOf(selected);
    return { value, start, end: start + selected.length };
  };
  const selected = (edit: Edit) => edit.value.slice(edit.start, edit.end);

  it("wraps the selection and keeps it selected", () => {
    const bold = applyTool("bold", at("bir ikki uch", "ikki"));
    expect(bold.value).toBe("bir **ikki** uch");
    expect(selected(bold)).toBe("ikki");
    expect(applyTool("italic", at("bir ikki", "ikki")).value).toBe("bir _ikki_");
    expect(applyTool("code", at("bir ikki", "ikki")).value).toBe("bir `ikki`");
    expect(applyTool("link", at("bir ikki", "ikki")).value).toBe("bir [ikki](https://)");
  });

  it("puts the cursor between the signs when nothing is selected", () => {
    expect(applyTool("bold", { value: "ab", start: 1, end: 1 })).toEqual({
      value: "a****b",
      start: 3,
      end: 3,
    });
  });

  it("turns the selected lines into a list", () => {
    const list = applyTool("ul", at("kirish\nbir\nikki\noxiri", "r\nik"));
    expect(list.value).toBe("kirish\n- bir\n- ikki\noxiri");
    expect(selected(list)).toBe("- bir\n- ikki");
    const numbered = applyTool("ol", { ...list });
    expect(numbered.value).toBe("kirish\n1. bir\n2. ikki\noxiri");
    expect(sourceToRichText(numbered.value)).toEqual([
      { kind: "p", content: ["kirish"] },
      { kind: "ol", items: [["bir"], ["ikki"]] },
      { kind: "p", content: ["oxiri"] },
    ]);
  });

  it("marks the line of the cursor", () => {
    expect(applyTool("ul", { value: "bir\nikki", start: 5, end: 5 }).value).toBe("bir\n- ikki");
    expect(applyTool("ul", { value: "", start: 0, end: 0 }).value).toBe("- ");
  });
});

describe("what the API refused", () => {
  it("is shown at the block and field its JSON pointer names", () => {
    expect(
      issuesFromPointers([
        "/title",
        "/blocks/0/href",
        "/blocks/2/items/1/title",
        "/blocks/3/nodes/0/content/2/href",
        "/blocks/3/nodes/1/items/0/0",
        "/blocks/4/links/0/href",
        "/blocks/5",
        "/blocks",
      ]),
    ).toEqual([
      { block: null, field: "title", problem: "invalid" },
      { block: 0, field: "href", problem: "invalid" },
      { block: 2, field: "items.1.title", problem: "invalid" },
      { block: 3, field: "source", problem: "invalid" },
      { block: 4, field: "links.0.href", problem: "invalid" },
      { block: 5, field: "type", problem: "invalid" },
      { block: null, field: "blocks", problem: "invalid" },
    ]);
  });

  it("lists the blocks that have a finding", () => {
    expect(
      blocksWithIssues([
        { block: 3, field: "a", problem: "required" },
        { block: null, field: "title", problem: "required" },
        { block: 1, field: "a", problem: "required" },
        { block: 3, field: "b", problem: "tooLong" },
      ]),
    ).toEqual([1, 3]);
  });
});

describe("the blocks of a lesson or docs page", () => {
  const VISUAL = "00000000-0000-7000-8000-00000000a001";
  const blocks: PageBlock[] = [
    { type: "heading", level: 2, text: "NetworkPolicy", id: "networkpolicy" },
    { type: "richText", nodes: [{ kind: "p", content: ["Matn"] }] },
    { type: "code", language: "yaml", text: "a:\n\tb: 1\n  c: 2\n", filename: "policy.yaml" },
    {
      type: "terminal",
      prompt: "#",
      lines: [
        { kind: "command", text: "kubectl get pods" },
        { kind: "output", text: "NAME   READY" },
      ],
    },
    {
      type: "callout",
      variant: "security",
      title: "Diqqat",
      nodes: [{ kind: "p", content: ["Bir ", { text: "ikki", bold: true }] }],
    },
    {
      type: "table",
      caption: "Izoh",
      header: [["A"], [{ text: "B", code: true }]],
      rows: [[["1"], []]],
    },
    {
      type: "tabs",
      tabs: [
        { label: "Bir", blocks: [{ type: "heading", level: 3, text: "Ichki", id: "ichki" }] },
        { label: "Ikki", blocks: [{ type: "code", language: "bash", text: "ls" }] },
      ],
    },
    { type: "quiz", lessonId: "00000000-0000-7000-8000-000000000005" },
    { type: "labLink", templateId: "pss-fix-privileged", label: "Labni boshlash" },
    { type: "visual", visualId: VISUAL },
    { type: "video", lectureId: "00000000-0000-7000-8000-000000000041" },
    { type: "video", url: "https://video.example/1" },
  ];

  it("go through the form unchanged, every type", () => {
    expect(new Set(blocks.map((block) => block.type))).toEqual(
      new Set(READING_TYPES.filter((type) => type !== "image")),
    );
    expect(fromEditor(toEditor(blocks))).toEqual(blocks);
  });

  it("keep the tabs, the indentation and the line ends of code", () => {
    const [code] = fromEditor([
      {
        key: "a",
        type: "code",
        language: "go",
        text: "\tif x {\r\n\t\treturn\n\t}\n",
        filename: "",
      },
    ]);
    expect(code).toEqual({ type: "code", language: "go", text: "\tif x {\n\t\treturn\n\t}\n" });
  });

  it("start empty for every type, and a tab's keys are its block's", () => {
    for (const type of READING_TYPES) {
      const block = emptyBlock(type, "k");
      expect(block.type).toBe(type);
      expect(isBlank(block)).toBe(true);
    }
    const tabs = emptyBlock("tabs", "n3");
    expect(tabs.type === "tabs" && tabs.tabs.map((tab) => tab.key)).toEqual(["n3t0", "n3t1"]);
    expect(freeKey([{ key: "x-n0" }], "x-")).toBe("x-n1");
  });

  it("reads a pasted terminal session: prompt lines are commands", () => {
    expect(transcriptToLines("$ kubectl get pods\r\nNAME   READY\n\n$ exit\n\n")).toEqual([
      { kind: "command", text: "kubectl get pods" },
      { kind: "output", text: "NAME   READY" },
      { kind: "output", text: "" },
      { kind: "command", text: "exit" },
    ]);
    expect(transcriptToLines("# id\n$ not a command here", "#")).toEqual([
      { kind: "command", text: "id" },
      { kind: "output", text: "$ not a command here" },
    ]);
    expect(transcriptToLines("")).toEqual([]);
  });

  it("adds and removes rows and columns of a table", () => {
    const table = { header: ["a", "b"], rows: [["1", "2"]] };
    expect(withColumn(table)).toEqual({ header: ["a", "b", ""], rows: [["1", "2", ""]] });
    expect(withoutColumn(table, 0)).toEqual({ header: ["b"], rows: [["2"]] });
    expect(withRow(table).rows).toEqual([
      ["1", "2"],
      ["", ""],
    ]);
    expect(withoutRow(withRow(table), 0).rows).toEqual([["", ""]]);
  });

  it("takes the anchors the API made, and never changes one that is set", () => {
    const form = toEditor([
      { type: "heading", level: 2, text: "Bir" },
      { type: "heading", level: 2, text: "Ikki", id: "mine" },
      {
        type: "tabs",
        tabs: [{ label: "A", blocks: [{ type: "heading", level: 3, text: "Uch" }] }],
      },
    ]);
    const adopted = adoptAnchors(form, [
      { type: "heading", level: 2, text: "Bir", id: "bir" },
      { type: "heading", level: 2, text: "Ikki", id: "ikki" },
      {
        type: "tabs",
        tabs: [{ label: "A", blocks: [{ type: "heading", level: 3, text: "Uch", id: "uch" }] }],
      },
    ]);
    expect(fromEditor(adopted)).toEqual([
      { type: "heading", level: 2, text: "Bir", id: "bir" },
      { type: "heading", level: 2, text: "Ikki", id: "mine" },
      {
        type: "tabs",
        tabs: [{ label: "A", blocks: [{ type: "heading", level: 3, text: "Uch", id: "uch" }] }],
      },
    ]);
  });

  it("checks what the contract limits, also inside tabs", () => {
    expect(checkBlocks(toEditor(blocks), { max: LIMITS.contentBlocks })).toEqual([]);
    expect(checkBlocks([], { min: 0 })).toEqual([]);
    expect(checkBlocks([])).toEqual([{ block: null, field: "blocks", problem: "none" }]);
    const found = checkBlocks(
      toEditor([
        { type: "heading", level: 2, text: "A", id: "Not An Anchor" },
        { type: "heading", level: 2, text: "B", id: "same" },
        { type: "code", language: "bash", text: "" },
        { type: "terminal", lines: [] },
        { type: "table", header: [], rows: [] },
        {
          type: "tabs",
          tabs: [
            {
              label: "",
              blocks: [
                { type: "heading", level: 3, text: "C", id: "same" },
                { type: "visual", visualId: "not-an-id" },
              ],
            },
          ],
        },
        { type: "quiz", lessonId: "" },
        { type: "labLink", templateId: "" },
        { type: "video", url: "http://video.example/1" },
        { type: "video" },
      ]),
    );
    expect(found).toEqual([
      { block: 0, field: "id", problem: "anchor" },
      { block: 2, field: "text", problem: "required" },
      { block: 3, field: "lines", problem: "none" },
      { block: 4, field: "header", problem: "none" },
      { block: 4, field: "rows", problem: "none" },
      { block: 5, field: "tabs", problem: "none" },
      { block: 5, field: "tabs.0.label", problem: "required" },
      { block: 5, field: "tabs.0.blocks.0.id", problem: "duplicate" },
      { block: 5, field: "tabs.0.blocks.1.visualId", problem: "uuid" },
      { block: 6, field: "lessonId", problem: "required" },
      { block: 7, field: "templateId", problem: "required" },
      { block: 8, field: "url", problem: "https" },
      { block: 9, field: "lectureId", problem: "required" },
    ]);
  });

  it("shows what the API refused at the field, also inside a tab", () => {
    const issues = issuesFromPointers([
      "/blocks/13/visualId",
      "/blocks/2/id",
      "/blocks/4/nodes/0/content/1/href",
      "/blocks/5/header/1/0/href",
      "/blocks/5/rows/3/2/0",
      "/blocks/6/lines/4/text",
      "/blocks/7/tabs/1/label",
      "/blocks/7/tabs/1/blocks/0/nodes/2/content/0",
      "/blocks/7/tabs/1/blocks/2/templateId",
      "/blocks/7/tabs/0/blocks/1",
    ]);
    expect(issues).toEqual([
      { block: 13, field: "visualId", problem: "invalid" },
      { block: 2, field: "id", problem: "invalid" },
      { block: 4, field: "source", problem: "invalid" },
      { block: 5, field: "header.1", problem: "invalid" },
      { block: 5, field: "rows.3.2", problem: "invalid" },
      { block: 6, field: "lines.4.text", problem: "invalid" },
      { block: 7, field: "tabs.1.label", problem: "invalid" },
      { block: 7, field: "tabs.1.blocks.0.source", problem: "invalid" },
      { block: 7, field: "tabs.1.blocks.2.templateId", problem: "invalid" },
      { block: 7, field: "tabs.0.blocks.1.type", problem: "invalid" },
    ]);
    expect(issuesInTab(issues, 7, 1)).toEqual([
      { block: 0, field: "source", problem: "invalid" },
      { block: 2, field: "templateId", problem: "invalid" },
    ]);
    expect(issuesInTab(issues, 7, 0)).toEqual([{ block: 1, field: "type", problem: "invalid" }]);
    expect(blocksWithIssues(issues)).toEqual([2, 4, 5, 6, 7, 13]);
  });
});
