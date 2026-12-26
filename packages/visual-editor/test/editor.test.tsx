import type { Schemas } from "@kubesec/api-client";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
// The admin's English texts: the one full set of the editor's words in this repository.
import en from "../../../apps/admin/messages/en.json";
import {
  VisualCreate,
  VisualEditor,
  type VisualEditorActions,
  type VisualEditorMessages,
  type VisualEditorParts,
} from "../src";
import { addNode, emptyDocument } from "../src/logic";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const texts: VisualEditorMessages = {
  ...en.visuals,
  languages: en.translations.languages,
  saving: en.form.saving,
  richText: en.pages.richText,
};

const Panel = ({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) => (
  <section aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    {children}
  </section>
);
/** An app without the staff's dialog for a reason, as a teacher's is. */
const parts: VisualEditorParts = {
  Panel,
  Failure: ({ result }) => (result && !result.ok ? <p role="alert">{result.error}</p> : null),
  ConfirmDialog: ({ open, title }) => (open ? <div role="dialog" aria-label={title} /> : null),
  UnsavedGuard: () => null,
};
const staffParts: VisualEditorParts = {
  ...parts,
  ReasonDialog: ({ open, title }) => (open ? <div role="dialog" aria-label={title} /> : null),
};

const never = () => Promise.reject(new Error("not called in these tests"));
/** What `/api/v1/teach/visual-lessons` offers: no publish, no return, no import. */
const teacher: VisualEditorActions = {
  save: never,
  validate: never,
  reload: never,
  discard: never,
  submit: never,
  restore: never,
  exportFile: never,
};
const staff: VisualEditorActions = { ...teacher, publish: never, returnDraft: never };

const present = { present: true, missing: [] };
const revision = (state: "draft" | "submitted"): Schemas["VisualRevision"] => ({
  id: "0190b2f4-0000-7000-8000-000000000001",
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
  state,
  languages: { uz: present, ru: present, en: present },
  data: (addNode(emptyDocument(), "pod")?.data ??
    emptyDocument()) as unknown as Schemas["VisualData"],
});

const editor = (
  actions: VisualEditorActions,
  state: "draft" | "submitted",
  with_: VisualEditorParts = parts,
) =>
  render(
    <VisualEditor
      id="0190b2f4-0000-7000-8000-000000000000"
      slug="a-lesson"
      working={revision(state)}
      published={null}
      revisions={[]}
      viewedId={null}
      actions={actions}
      hrefs={{ lesson: "/teach/visual/1", revision: (id) => `/teach/visual/1?revision=${id}` }}
      localeNames={{ uz: "Oʻzbekcha", ru: "Русский", en: "English" }}
      texts={texts}
      parts={with_}
    />,
  );

const button = (name: string) => screen.queryByRole("button", { name });

describe("the editor with a teacher's actions", () => {
  it("has no publish and no return, in review or not; the rest stays", () => {
    const view = editor(teacher, "submitted");
    expect(button("Publish")).toBeNull();
    expect(button("Return to author")).toBeNull();
    for (const name of ["Check", "Save draft", "Discard draft", "Export YAML", "Export JSON"]) {
      expect(button(name)).toBeInTheDocument();
    }
    expect(screen.getByTestId("visual-state")).toHaveTextContent("In review");
    view.unmount();

    editor(teacher, "draft");
    expect(button("Publish")).toBeNull();
    expect(button("Return to author")).toBeNull();
    expect(button("Send to review")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Publishing history" })).toBeInTheDocument();
  });

  it("has both for staff once the draft is in review", () => {
    editor(staff, "submitted", staffParts);
    expect(button("Publish")).toBeInTheDocument();
    expect(button("Return to author")).toBeInTheDocument();
    expect(button("Send to review")).toBeNull();
  });

  it("draws every text from what the app passed", () => {
    const { container } = editor(teacher, "draft");
    // A key shown instead of its text would be a dotted name.
    expect(container.textContent).not.toMatch(/\b[a-z]+\.[a-z]+[A-Z]\w*\b/);
    expect(within(container).getByRole("group", { name: "Language of the texts" })).toBeVisible();
  });
});

describe("the forms that make a visual lesson", () => {
  const create = (importFile?: () => Promise<never>) =>
    render(
      <VisualCreate
        create={never}
        importFile={importFile}
        lessonHref={(id) => `/teach/visual/${id}`}
        texts={texts}
        parts={parts}
      />,
    );

  it("have no import without its action", () => {
    create();
    expect(screen.getByRole("heading", { name: "New visual lesson" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Import from a file" })).toBeNull();
    expect(button("Import")).toBeNull();
  });

  it("have the import for staff", () => {
    create(never);
    expect(screen.getByRole("heading", { name: "Import from a file" })).toBeInTheDocument();
    expect(button("Import")).toBeInTheDocument();
  });
});
