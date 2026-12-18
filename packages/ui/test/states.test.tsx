import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  CopyButton,
  Field,
  Input,
  ModuleAccordion,
  ModuleItem,
  ProgressBar,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../src";

/** jsdom has no Web Animations API: record the calls instead. */
const animate = vi.fn();
beforeEach(() => {
  animate.mockReset();
  Element.prototype.animate = animate as unknown as Element["animate"];
});
afterEach(() => {
  // @ts-expect-error -- restore jsdom's missing API
  delete Element.prototype.animate;
  vi.unstubAllGlobals();
});

function reduceMotion() {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("reduce"),
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
}

describe("Button loading", () => {
  it("shows a spinner, stays focusable and ignores clicks and submits", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const { rerender } = render(
      <form onSubmit={(e) => onSubmit(e.nativeEvent as SubmitEvent)}>
        <input aria-label="Ism" />
        <Button type="submit" loading={false} onClick={onClick}>
          Saqlash
        </Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Saqlash" });
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(
      <form onSubmit={(e) => onSubmit(e.nativeEvent as SubmitEvent)}>
        <input aria-label="Ism" />
        <Button type="submit" loading onClick={onClick}>
          Saqlash
        </Button>
      </form>,
    );
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    // The label stays in the button (transparent), so the width and the name do not change.
    expect(button).toHaveAccessibleName("Saqlash");
    expect(button.querySelector(".motion-spin")).not.toBeNull();

    button.focus();
    await user.click(button);
    await user.type(screen.getByRole("textbox"), "{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    button.focus();
    expect(button).toHaveFocus();
  });

  it("swaps to the loading text in the same grid cell", () => {
    const { rerender } = render(
      <Button loading={false} loadingText="Saqlanmoqda…">
        Saqlash
      </Button>,
    );
    const button = screen.getByRole("button");
    // Both labels are always in the markup: the cell is as wide as the wider one.
    expect(button).toHaveTextContent("SaqlashSaqlanmoqda…");
    // The hidden loading label holds the spinner's place with an empty box: no spinner turns.
    expect(button.querySelector(".motion-spin")).toBeNull();
    rerender(
      <Button loading loadingText="Saqlanmoqda…">
        Saqlash
      </Button>,
    );
    const [label, busy] = Array.from(button.querySelectorAll(".row-start-1"));
    expect(label).toHaveClass("invisible");
    expect(busy).not.toHaveClass("invisible");
    expect(busy).toHaveTextContent("Saqlanmoqda…");
    expect(busy!.querySelector(".motion-spin")).not.toBeNull();
  });

  it("leaves buttons that never load unchanged", () => {
    render(<Button>Bepul boshlash</Button>);
    expect(screen.getByRole("button").innerHTML).toBe("Bepul boshlash");
  });
});

describe("Field states", () => {
  it("turns invalid, announces the error and shakes the control once per new error", () => {
    const { rerender } = render(
      <Field label="Email">
        <Input name="email" />
      </Field>,
    );
    expect(animate).not.toHaveBeenCalled();
    rerender(
      <Field label="Email" error="Email notoʻgʻri">
        <Input name="email" />
      </Field>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Email notoʻgʻri");
    expect(screen.getByRole("textbox").closest("label")).toHaveAttribute("data-invalid");
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.contexts[0]).toBe(screen.getByRole("textbox"));
    // A re-render with the same error does not shake again; a different error does.
    rerender(
      <Field label="Email" error="Email notoʻgʻri">
        <Input name="email" />
      </Field>,
    );
    expect(animate).toHaveBeenCalledTimes(1);
    rerender(
      <Field label="Email" error="Bu email band">
        <Input name="email" />
      </Field>,
    );
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it("does not shake with reduced motion", () => {
    reduceMotion();
    render(
      <Field label="Email" error="Email notoʻgʻri">
        <Input name="email" />
      </Field>,
    );
    expect(animate).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("shows a success line with a check", () => {
    render(
      <Field label="Sinf kodi" success="Sinf topildi: K8s-21">
        <Input name="code" />
      </Field>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("✓Sinf topildi: K8s-21");
    expect(screen.getByRole("textbox").closest("label")).toHaveAttribute("data-valid");
  });
});

describe("CopyButton", () => {
  it("copies and says Nusxalandi for two seconds", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const onCopied = vi.fn();
    render(
      <CopyButton
        text={() => "https://kubesec.uz/verify/KS-1"}
        label="Nusxalash"
        copiedLabel="Nusxalandi"
        onCopied={onCopied}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Nusxalash" }));
    });
    expect(writeText).toHaveBeenCalledWith("https://kubesec.uz/verify/KS-1");
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Nusxalandi");
    expect(screen.getByRole("button")).toHaveAttribute("data-copied");
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(screen.getByRole("button")).not.toHaveAttribute("data-copied");
    vi.useRealTimers();
  });
});

describe("Tabs motion", () => {
  it("draws one sliding line after hydration and fades panels only after a switch", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Kurslar">
          <TabsTrigger value="a">Barchasi</TabsTrigger>
          <TabsTrigger value="b">Labs</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A</TabsContent>
        <TabsContent value="b">B</TabsContent>
      </Tabs>,
    );
    const list = screen.getByRole("tablist");
    const line = list.querySelector<HTMLElement>("[aria-hidden=true]")!;
    expect(list).toHaveAttribute("data-indicator");
    expect(line.hidden).toBe(false);
    // The first placement does not animate.
    expect(line.style.transition).toBe("none");
    expect(screen.getByRole("tabpanel")).not.toHaveClass("motion-fade");

    await user.click(screen.getByRole("tab", { name: "Labs" }));
    expect(line.style.transition).toContain("transform");
    expect(screen.getByRole("tabpanel")).toHaveClass("motion-fade");
  });
});

describe("ModuleAccordion motion", () => {
  it("fades lessons in only after the user opens a module", async () => {
    const user = userEvent.setup();
    render(
      <ModuleAccordion defaultValue="m1">
        <ModuleItem value="m1" title="1. Kirish" meta="3 ta dars">
          <p>Birinchi</p>
        </ModuleItem>
        <ModuleItem value="m2" title="2. securityContext" meta="3 ta dars">
          <p>Ikkinchi</p>
        </ModuleItem>
      </ModuleAccordion>,
    );
    expect(screen.getByText("Birinchi").parentElement).not.toHaveClass("motion-fade");
    await user.click(screen.getByRole("button", { name: /securityContext/ }));
    expect(screen.getByText("Ikkinchi").parentElement).toHaveClass("motion-fade");
  });
});

describe("ProgressBar motion", () => {
  it("scales from the old value to the new one", () => {
    const { rerender } = render(<ProgressBar value={20} label="Kurs progressi" />);
    expect(animate).not.toHaveBeenCalled();
    rerender(<ProgressBar value={40} label="Kurs progressi" />);
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.calls[0]![0]).toEqual([
      { transform: "scaleX(0.5)" },
      { transform: "scaleX(1)" },
    ]);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
  });
});
