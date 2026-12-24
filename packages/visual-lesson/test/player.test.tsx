import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { resolveLesson } from "../src/document.ts";
import { VisualPlayer } from "../src/player.tsx";
import { readLesson } from "./files.ts";
import { LABELS } from "./labels.ts";

const { slug, data } = readLesson("network-policy");
const lesson = resolveLesson(slug, data, "en", { labTitle: "NetworkPolicy: default-deny" });
const total = lesson.steps.length;

const player = () => screen.getByRole("region", { name: "Visual lesson" });
const stepNumber = () => Number(player().getAttribute("data-step")) + 1;
const pill = (number: number) =>
  within(screen.getByRole("navigation", { name: "Steps" })).getAllByRole("button")[number - 1]!;

describe("VisualPlayer", () => {
  it("shows the first step: its number, title, text, points, code and the goals", () => {
    render(<VisualPlayer lesson={lesson} labels={LABELS} />);
    const first = lesson.steps[0]!;
    expect(screen.getByText(`Step 1 of ${total}`)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: first.title })).toBeInTheDocument();
    expect(screen.getByText(first.points[0]!)).toBeInTheDocument();
    expect(screen.getByLabelText("Code")).toHaveTextContent(first.code!.text);
    expect(screen.getByRole("heading", { level: 3, name: "What you will learn" })).toBeVisible();
    expect(
      screen.getByRole("img", { name: `Picture: ${first.title}` }),
    ).toHaveAccessibleDescription(first.description);
    expect(pill(1)).toHaveAttribute("aria-current", "step");
    expect(pill(1)).toHaveAccessibleName(`1 ${first.short}`);
    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
  });

  it("moves with the arrow keys, Home and End while the focus is in the player", async () => {
    const user = userEvent.setup();
    render(<VisualPlayer lesson={lesson} labels={LABELS} />);
    pill(1).focus();
    await user.keyboard("{ArrowRight}");
    expect(stepNumber()).toBe(2);
    expect(pill(2)).toHaveAttribute("aria-current", "step");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(stepNumber()).toBe(4);
    await user.keyboard("{ArrowLeft}");
    expect(stepNumber()).toBe(3);
    await user.keyboard("{End}");
    expect(stepNumber()).toBe(total);
    await user.keyboard("{ArrowRight}");
    expect(stepNumber()).toBe(total);
    await user.keyboard("{Home}");
    expect(stepNumber()).toBe(1);
    await user.keyboard("{ArrowLeft}");
    expect(stepNumber()).toBe(1);
  });

  it("leaves the keys alone outside the player, while typing and with a modifier", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">outside</button>
        <VisualPlayer lesson={lesson} labels={LABELS} />
      </>,
    );
    screen.getByRole("button", { name: "outside" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(stepNumber()).toBe(1);

    const field = document.createElement("input");
    player().append(field);
    field.focus();
    await user.keyboard("{ArrowRight}{End}");
    expect(stepNumber()).toBe(1);
    field.remove();

    // The code box scrolls with the arrows.
    screen.getByLabelText("Code").focus();
    await user.keyboard("{ArrowRight}");
    expect(stepNumber()).toBe(1);

    pill(1).focus();
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(stepNumber()).toBe(1);
  });

  it("announces the title and the description of a step when it changes", async () => {
    const user = userEvent.setup();
    const { container } = render(<VisualPlayer lesson={lesson} labels={LABELS} />);
    const live = container.querySelector("[aria-live='polite']")!;
    expect(live).toHaveTextContent("");
    await user.click(screen.getByRole("button", { name: /Next step/ }));
    const second = lesson.steps[1]!;
    expect(live).toHaveTextContent(`Step 2 of ${total}. ${second.title}. ${second.description}`);
    expect(screen.getByRole("img")).toHaveAccessibleDescription(second.description);
    await user.click(pill(4));
    expect(live).toHaveTextContent(lesson.steps[3]!.description);
    expect(screen.getByRole("img")).toHaveAccessibleDescription(lesson.steps[3]!.description);
  });

  it("fills the goals as the steps are reached and keeps them when going back", async () => {
    const user = userEvent.setup();
    const { container } = render(<VisualPlayer lesson={lesson} labels={LABELS} />);
    const done = () => container.querySelectorAll("[data-goals] li[data-learned='true']").length;
    expect(done()).toBe(0);
    await user.click(pill(4));
    expect(done()).toBe(Math.floor((lesson.goals.length * 4) / total));
    expect(screen.getByText(`${done()} of ${lesson.goals.length} learned`)).toBeInTheDocument();
    await user.click(pill(1));
    expect(done()).toBe(Math.floor((lesson.goals.length * 4) / total));
    await user.click(pill(total));
    expect(done()).toBe(lesson.goals.length);
  });

  it("shows the lab card on the last step and reports completion once", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn(() => Promise.resolve(true));
    const { container } = render(
      <VisualPlayer lesson={lesson} labels={LABELS} onComplete={onComplete} labHref="/play" />,
    );
    expect(container.querySelector("[data-lab-card]")).toBeNull();
    await user.click(pill(total - 1));
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /Next step/ }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    const lab = screen.getByRole("link", { name: /Lab: NetworkPolicy: default-deny/ });
    expect(lab).toHaveAttribute("href", "/play");
    expect(await screen.findByText("Lesson completed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next step/ })).toBeDisabled();
    // Leaving the last step and coming back does not report again.
    await user.click(pill(1));
    expect(container.querySelector("[data-lab-card]")).toBeNull();
    await user.keyboard("{End}");
    await user.click(pill(2));
    await user.click(pill(total));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("does not report a lesson that already counts, and has no lab card without a lab", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const { container } = render(
      <VisualPlayer
        lesson={{ ...lesson, labTemplate: null }}
        labels={LABELS}
        completed
        onComplete={onComplete}
      />,
    );
    await user.click(pill(total));
    expect(onComplete).not.toHaveBeenCalled();
    expect(container.querySelector("[data-lab-card]")).toBeNull();
    expect(screen.getByText("Lesson completed")).toBeInTheDocument();
  });

  it("says when the report failed and sends it again on request", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    render(
      <VisualPlayer
        lesson={lesson}
        labels={LABELS}
        onComplete={onComplete}
        initialStep={total - 2}
      />,
    );
    await user.click(screen.getByRole("button", { name: /Next step/ }));
    expect(await screen.findByText("Could not save")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Lesson completed")).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("copies the code of the step", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<VisualPlayer lesson={lesson} labels={LABELS} />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(writeText).toHaveBeenCalledWith(lesson.steps[0]!.code!.text);
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    await act(async () => {});
  });

  it("keeps two players on one page apart", () => {
    render(
      <>
        <VisualPlayer lesson={lesson} labels={{ ...LABELS, player: "First" }} />
        <VisualPlayer lesson={lesson} labels={{ ...LABELS, player: "Second" }} />
      </>,
    );
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });
});
