import { deflateSync } from "node:zlib";
import type { Schemas } from "@kubesec/api-client";
import { lessons } from "./course.ts";
import { Binary, id } from "./http.ts";

/**
 * Sample texts for lessons and docs pages (step 21): every block of the reading set. The words
 * are placeholders (`[MATN]`); the code is a plain manifest and two everyday commands, and the
 * sample output shows only the shape of an answer. Nothing here is teaching content.
 */
type Block = Schemas["PageBlock"];

export const SAMPLE_IMAGE = id(0x2200);
export const SAMPLE_VISUAL = id(0x2201);
/** The live lesson with a recording (live.ts `LIVE.recording`): a `video` block points at it. */
const RECORDING_LESSON = id(0xb006);
/** As live.ts `RECORDING_URL`: the `embedUrl` core-api answers for that recording (D-249). */
const RECORDING_URL = "https://www.youtube.com/watch?v=abcDEF12345";

/** Placeholder words: `words(40)` is a paragraph about three lines long. */
export const words = (n: number) => Array.from({ length: n }, () => "[MATN]").join(" ");
const p = (...content: Schemas["PageInline"][]): Block => ({
  type: "richText",
  nodes: [{ kind: "p", content }],
});
const h = (level: 2 | 3, text: string, anchor: string): Block => ({
  type: "heading",
  level,
  text,
  id: anchor,
});

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  let crc = 0xffffffff;
  for (const byte of body) crc = CRC[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, body, sum]);
}
/** A plain 640×200 PNG in the page's card colour: the image block's file. */
function png(width: number, height: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, Buffer.from([17, 21, 31]))]);
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
export const sampleImage = new Binary("image/png", png(640, 200));

const manifest = [
  "apiVersion: v1",
  "kind: Pod",
  "metadata:",
  "  name: web",
  "spec:",
  "  containers:",
  "  - name: nginx",
  "    image: nginx:1.27",
  "    ports:",
  "    - containerPort: 80",
].join("\n");

/** Wider than a phone: the box scrolls, the page does not. */
const LONG_LINE =
  "kubectl get pods --all-namespaces --output=custom-columns=NAMESPACE:.metadata.namespace,NAME:.metadata.name,NODE:.spec.nodeName";

const quiz = lessons.find((lesson) => lesson.kind === "quiz");

/**
 * Every reading block, under five sections so the outline has something to follow. `quiz` is
 * left out of a docs page (a quiz belongs to a course).
 */
export function sampleBlocks({ withQuiz }: { withQuiz: boolean }): Block[] {
  return [
    h(2, "[BOʻLIM] 1: matn", "matn"),
    p(words(60)),
    p(
      "[MATN] ",
      { text: "[QALIN]", bold: true },
      " ",
      { text: "[OGʻMA]", italic: true },
      " ",
      { text: "kubectl", code: true },
      " ",
      { text: "[ICHKI HAVOLA]", href: "/courses" },
      " ",
      { text: "[TASHQI HAVOLA]", href: "https://kubernetes.io/docs/home/" },
      " ",
      { text: "[XAVFLI HAVOLA]", href: "javascript:alert(1)" },
    ),
    {
      type: "richText",
      nodes: [
        { kind: "ul", items: [["[MATN]"], ["[MATN]"]] },
        { kind: "ol", items: [["[MATN]"], ["[MATN]"]] },
      ],
    },
    h(3, "[KICHIK BOʻLIM] eslatmalar", "eslatmalar"),
    { type: "callout", variant: "note", nodes: [{ kind: "p", content: ["[MATN]"] }] },
    {
      type: "callout",
      variant: "warning",
      title: "[SARLAVHA]",
      nodes: [{ kind: "p", content: ["[MATN]"] }],
    },
    {
      type: "callout",
      variant: "security",
      title: "[SARLAVHA]",
      nodes: [{ kind: "ul", items: [["[MATN]"], ["[MATN]"]] }],
    },
    p(words(80)),
    h(2, "[BOʻLIM] 2: kod", "kod"),
    { type: "code", language: "yaml", filename: "pod.yaml", text: manifest },
    { type: "code", language: "bash", text: LONG_LINE },
    {
      type: "terminal",
      lines: [
        { kind: "command", text: "kubectl apply -f pod.yaml" },
        { kind: "output", text: "pod/web created" },
        { kind: "command", text: "kubectl get pods" },
        { kind: "output", text: "NAME   READY   STATUS    RESTARTS   AGE" },
        { kind: "output", text: "web    1/1     Running   0          [VAQT]" },
      ],
    },
    p(words(80)),
    h(2, "[BOʻLIM] 3: jadval va tablar", "jadval"),
    {
      type: "table",
      caption: "[JADVAL IZOHI]",
      header: [["[USTUN] 1"], ["[USTUN] 2"], ["[USTUN] 3"], ["[USTUN] 4"], ["[USTUN] 5"]],
      rows: [1, 2, 3].map(() => [
        [{ text: "[QIYMAT]", code: true }],
        ["[MATN] [MATN]"],
        ["[MATN] [MATN]"],
        ["[MATN] [MATN]"],
        ["[MATN] [MATN]"],
      ]),
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "kubectl",
          blocks: [
            p("[TAB 1 MATNI]"),
            { type: "code", language: "bash", text: "kubectl get pods" },
          ],
        },
        {
          label: "YAML",
          blocks: [p("[TAB 2 MATNI]"), { type: "code", language: "yaml", text: manifest }],
        },
        { label: "[TAB] 3", blocks: [p("[TAB 3 MATNI]")] },
      ],
    },
    p(words(80)),
    h(2, "[BOʻLIM] 4: amaliyot", "amaliyot"),
    ...(withQuiz && quiz
      ? [{ type: "quiz", lessonId: quiz.id, slug: quiz.slug, title: quiz.title } satisfies Block]
      : []),
    {
      type: "labLink",
      templateId: "pss-fix-privileged",
      title: "Privileged podni tuzating",
      label: "[LAB TAKLIFI]",
    },
    {
      type: "visual",
      visualId: SAMPLE_VISUAL,
      slug: "network-policy",
      title: "[VIZUAL DARS]",
    },
    { type: "video", lectureId: RECORDING_LESSON, embedUrl: RECORDING_URL },
    p(words(80)),
    h(2, "[BOʻLIM] 5: rasm", "rasm"),
    p(words(60)),
    {
      type: "image",
      mediaId: SAMPLE_IMAGE,
      mediaUrl: `/api/v1/media/${SAMPLE_IMAGE}`,
      alt: "[RASM TAVSIFI]",
      caption: "[RASM IZOHI]",
    },
    p(words(120)),
  ];
}

/** The step 19 blocks of a text, as core-api still answers them next to the new ones (D-244). */
export function legacyBlocks(blocks: Block[]): Schemas["DocBlock"][] {
  const plain = (content: Schemas["PageInline"][]): Schemas["Inline"][] =>
    content.map((part) =>
      typeof part === "string"
        ? part
        : part.code
          ? { code: part.text }
          : part.href
            ? { text: part.text, href: part.href }
            : part.text,
    );
  return blocks.flatMap((block): Schemas["DocBlock"][] => {
    switch (block.type) {
      case "heading":
        return [{ type: "h2", id: block.id ?? "", text: block.text }];
      case "code":
        return [{ type: "code", text: block.text }];
      case "richText":
        return block.nodes.flatMap((node) =>
          node.kind === "p"
            ? [{ type: "p", content: plain(node.content) }]
            : node.items.map((item) => ({ type: "p" as const, content: plain(item) })),
        );
      case "callout":
        return block.nodes.flatMap((node) =>
          node.kind === "p" ? [{ type: "callout" as const, content: plain(node.content) }] : [],
        );
      default:
        return [];
    }
  });
}
