import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  CheckboxOption,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  LessonListItem,
  ModuleAccordion,
  ModuleItem,
  OtpInput,
  QuizOption,
  QuizOptions,
  RadioOption,
  RadioOptionGroup,
  SegmentedControl,
  SegmentedControlItem,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  VideoPlayer,
  TerminalPanel,
} from "../src";
import { createMockShellSocket } from "../src/components/terminal/mock-socket";
import { expectNoAxeViolations } from "./axe";

describe("Tabs", () => {
  it("moves between tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a" variant="nav">
        <TabsList aria-label="Kabinet">
          <TabsTrigger value="a">MENING OʻQISHLARIM</TabsTrigger>
          <TabsTrigger value="b">BARCHA KURSLAR</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A</TabsContent>
        <TabsContent value="b">B</TabsContent>
      </Tabs>,
    );
    const [first, second] = screen.getAllByRole("tab");
    expect(first).toHaveAttribute("aria-selected", "true");
    await user.click(first!);
    await user.keyboard("{ArrowRight}");
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("B");
    expect(second!.className).toContain("data-[state=active]:text-accent");
  });
});

describe("SegmentedControl", () => {
  it("is single-choice and never empty", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl aria-label="Davr" defaultValue="Hafta" onValueChange={onChange}>
        <SegmentedControlItem value="Hafta">Hafta</SegmentedControlItem>
        <SegmentedControlItem value="Oy">Oy</SegmentedControlItem>
      </SegmentedControl>,
    );
    const week = screen.getByRole("radio", { name: "Hafta" });
    const month = screen.getByRole("radio", { name: "Oy" });
    await user.click(month);
    expect(onChange).toHaveBeenLastCalledWith("Oy");
    expect(month).toHaveAttribute("data-state", "on");
    // Clicking the active option does not clear it.
    await user.click(month);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(week).toHaveAttribute("data-state", "off");
  });
});

describe("Switch", () => {
  it("toggles with click and Space", async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Lab va imtihon eslatmalari" />);
    const sw = screen.getByRole("switch", { name: "Lab va imtihon eslatmalari" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await user.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    await user.keyboard(" ");
    expect(sw).toHaveAttribute("aria-checked", "false");
  });
});

describe("CheckboxOption", () => {
  it("toggles from its label", async () => {
    const user = userEvent.setup();
    render(<CheckboxOption label="CKS" />);
    const box = screen.getByRole("checkbox", { name: "CKS" });
    await user.click(screen.getByText("CKS"));
    expect(box).toHaveAttribute("aria-checked", "true");
  });
});

describe("RadioOption", () => {
  it("keeps one option selected", async () => {
    const user = userEvent.setup();
    render(
      <RadioOptionGroup aria-label="Tarif">
        <RadioOption value="free" label="Bepul" />
        <RadioOption value="pro" label="Pro" />
      </RadioOptionGroup>,
    );
    await user.click(screen.getByText("Bepul"));
    await user.click(screen.getByText("Pro"));
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Bepul" })).toHaveAttribute("aria-checked", "false");
  });
});

describe("ModuleAccordion", () => {
  it("opens one module at a time and can close it", async () => {
    const user = userEvent.setup();
    render(
      <ModuleAccordion defaultValue="m1">
        <ModuleItem value="m1" title="1. Kirish" meta="3 ta dars">
          <LessonListItem kind="video" title="Pod hujum yuzasi" duration="06:41" />
        </ModuleItem>
        <ModuleItem value="m2" title="2. securityContext" meta="3 ta dars">
          <LessonListItem kind="lab" title="Lab 01" duration="lab" />
        </ModuleItem>
      </ModuleAccordion>,
    );
    const [one, two] = screen.getAllByRole("button");
    expect(one).toHaveAttribute("aria-expanded", "true");
    await user.click(two!);
    expect(two).toHaveAttribute("aria-expanded", "true");
    expect(one).toHaveAttribute("aria-expanded", "false");
    await user.click(two!);
    expect(two).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the current sidebar lesson", () => {
    render(
      <LessonListItem
        variant="sidebar"
        kind="video"
        title="enforce, audit, warn"
        duration="05:56"
        current
        done
        doneLabel="Tugatilgan"
        asChild
      >
        <a href="/learn/x">dars</a>
      </LessonListItem>,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveTextContent("Tugatilgan");
  });
});

describe("Dialog", () => {
  it("opens, traps focus, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Labni toʻxtatish</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Labni toʻxtatasizmi?</DialogTitle>
          <DialogDescription>Klaster oʻchiriladi.</DialogDescription>
          <DialogClose asChild>
            <Button>Bekor qilish</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Labni toʻxtatish" }));
    const dialog = screen.getByRole("dialog", { name: "Labni toʻxtatasizmi?" });
    expect(dialog).toHaveAccessibleDescription("Klaster oʻchiriladi.");
    await expectNoAxeViolations(dialog);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Labni toʻxtatish" })).toHaveFocus();
  });

  it("opened without a trigger, gives the focus back to what had it", async () => {
    const user = userEvent.setup();
    function Asking() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Chiqish</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogTitle>Saqlanmagan oʻzgarishlar</DialogTitle>
              <DialogDescription>Chiqasizmi?</DialogDescription>
              <DialogClose asChild>
                <Button>Bekor qilish</Button>
              </DialogClose>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    render(<Asking />);
    await user.click(screen.getByRole("button", { name: "Chiqish" }));
    expect(screen.getByRole("button", { name: "Bekor qilish" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Chiqish" })).toHaveFocus();
  });
});

describe("DropdownMenu", () => {
  it("opens from the keyboard and lists the items", async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Kurslarim</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Kurslarim</DropdownMenuItem>
          <DropdownMenuItem>Lablar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole("button", { name: /Kurslarim/ });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
  });
});

describe("DropdownMenuTrigger", () => {
  it("can drop the arrow for a named icon-like trigger", () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger look="bare" indicator={false} aria-label="Amallar: [ISM]">
          •••
        </DropdownMenuTrigger>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole("button", { name: "Amallar: [ISM]" });
    expect(trigger).toHaveTextContent(/^•••$/);
  });
});

describe("QuizOptions", () => {
  it("is a radio group", async () => {
    const user = userEvent.setup();
    render(
      <QuizOptions aria-label="Javob">
        <QuizOption value="privileged">privileged</QuizOption>
        <QuizOption value="baseline" result="correct">
          baseline
        </QuizOption>
      </QuizOptions>,
    );
    const baseline = screen.getByRole("radio", { name: "baseline" });
    await user.click(baseline);
    expect(baseline).toHaveAttribute("aria-checked", "true");
    expect(baseline.className).toContain("data-[state=checked]:border-green");
  });
});

describe("OtpInput", () => {
  function Harness({ onDone }: { onDone?: (v: string) => void }) {
    const [value, setValue] = useState("");
    return (
      <OtpInput
        value={value}
        onChange={(v) => {
          setValue(v);
          onDone?.(v);
        }}
        digitLabel="Kod raqami"
      />
    );
  }

  it("moves forward on input and back on Backspace", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const boxes = screen.getAllByRole("textbox");
    expect(boxes).toHaveLength(6);
    expect(boxes[0]).toHaveAccessibleName("Kod raqami 1/6");
    await user.click(boxes[0]!);
    await user.keyboard("12");
    expect(boxes[0]).toHaveValue("1");
    expect(boxes[1]).toHaveValue("2");
    expect(boxes[2]).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(boxes[1]).toHaveValue("");
    expect(boxes[1]).toHaveFocus();
  });

  it("ignores letters and fills all boxes on paste", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    render(<Harness onDone={onDone} />);
    const boxes = screen.getAllByRole("textbox");
    await user.click(boxes[0]!);
    await user.keyboard("a");
    expect(boxes[0]).toHaveValue("");
    await user.paste("12-34 56");
    expect(onDone).toHaveBeenLastCalledWith("123456");
    expect(boxes[5]).toHaveValue("6");
  });
});

describe("TerminalPanel", () => {
  it("has a labelled tab list with arrow-key navigation", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [active, setActive] = useState("t1");
      return (
        <TerminalPanel
          label="Terminallar"
          tabs={[
            { id: "t1", label: "Terminal 1" },
            { id: "t2", label: "Terminal 2" },
          ]}
          activeTab={active}
          onTabChange={setActive}
          onAddTab={() => {}}
          addTabLabel="Yangi terminal"
        >
          body
        </TerminalPanel>
      );
    }
    const { container } = render(<Harness />);
    expect(screen.getByRole("tablist", { name: "Terminallar" })).toBeInTheDocument();
    const [one, two] = screen.getAllByRole("tab");
    expect(one).toHaveAttribute("tabindex", "0");
    expect(two).toHaveAttribute("tabindex", "-1");
    one!.focus();
    await user.keyboard("{ArrowRight}");
    expect(two).toHaveFocus();
    expect(two).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Terminal 2" })).toHaveTextContent("body");
    expect(screen.getByRole("button", { name: "Yangi terminal" })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});

describe("createMockShellSocket", () => {
  it("replays a history transcript when it opens", () => {
    vi.useFakeTimers();
    const socket = createMockShellSocket({
      prompt: "$ ",
      commands: { "kubectl label ns a x=y": "namespace/a labeled" },
      history: [{ command: "kubectl label ns a x=y", display: "kubectl label ns a \\\n    x=y" }],
      latency: 10,
    });
    const out: string[] = [];
    socket.addEventListener("message", (e) => out.push(e.data));
    act(() => {
      vi.advanceTimersByTime(10);
    });
    const text = out.join("");
    expect(text).toContain("kubectl label ns a \\\r\n    x=y\r\n");
    expect(text).toContain("namespace/a labeled");
    // One prompt before the replayed command and a fresh one after its output.
    expect(text.split("$ ")).toHaveLength(3);
    vi.useRealTimers();
  });

  it("echoes input and answers known commands", () => {
    vi.useFakeTimers();
    const socket = createMockShellSocket({
      prompt: "$ ",
      commands: { "kubectl get ns": "team-a   Active" },
      latency: 10,
    });
    const out: string[] = [];
    socket.addEventListener("message", (e) => out.push(e.data));
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(socket.readyState).toBe(1);
    socket.send("kubectl get ns\r");
    socket.send("foo\r");
    const text = out.join("");
    expect(text).toContain("kubectl get ns");
    expect(text).toContain("team-a   Active\r\n");
    expect(text).toContain("foo: command not found");
    socket.close();
    expect(socket.readyState).toBe(3);
    vi.useRealTimers();
  });
});

describe("VideoPlayer", () => {
  it("shows the static design state and disables controls without a source", () => {
    render(
      <VideoPlayer
        title="Pod Security Admission"
        placeholder={{ position: "00:24", duration: "[MM:SS]", progress: 8 }}
        labels={{
          play: "Ijro etish",
          pause: "Pauza",
          progress: "Video progressi",
          speed: "Tezlik",
          captions: "Subtitrlar",
          fullscreen: "To'liq ekran",
        }}
      />,
    );
    expect(screen.getByText("Pod Security Admission")).toBeInTheDocument();
    expect(screen.getByText("00:24 / [MM:SS]")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ijro etish" })).toBeDisabled();
    expect(screen.getByRole("progressbar", { name: "Video progressi" })).toHaveAttribute(
      "aria-valuenow",
      "8",
    );
  });

  it("loads nothing of the video before it is played and shows the saved position", () => {
    const { container } = render(
      <VideoPlayer
        title="Pod Security Admission"
        src="/dev-hls/lesson.m3u8"
        placeholder={{ position: "00:24", duration: "05:00", progress: 8 }}
        labels={{
          play: "Ijro etish",
          pause: "Pauza",
          progress: "Video progressi",
          speed: "Tezlik",
          captions: "Subtitrlar",
          fullscreen: "To'liq ekran",
        }}
      />,
    );
    expect(container.querySelector("video")).toHaveAttribute("preload", "none");
    expect(screen.getByText("00:24 / 05:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ijro etish" })).toBeEnabled();
    expect(screen.getByRole("progressbar", { name: "Video progressi" })).toHaveAttribute(
      "aria-valuenow",
      "8",
    );
  });

  it("takes the duration from the video without crashing on a queued state update", () => {
    const { container } = render(
      <VideoPlayer
        title="Pod Security Admission"
        src="/dev-hls/lesson.m3u8"
        placeholder={{ position: "00:24", duration: "[MM:SS]", progress: 8 }}
        labels={{
          play: "Ijro etish",
          pause: "Pauza",
          progress: "Video progressi",
          speed: "Tezlik",
          captions: "Subtitrlar",
          fullscreen: "To'liq ekran",
        }}
      />,
    );
    const video = container.querySelector("video")!;
    Object.defineProperty(video, "duration", { value: 125 });
    // With another update queued (the speed click), React runs the duration updater later,
    // after it has cleared the event's `currentTarget`.
    act(() => {
      screen.getByRole("button", { name: "Tezlik 1x" }).click();
      video.dispatchEvent(new Event("durationchange"));
    });
    expect(screen.getByText("00:00 / 02:05")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tezlik 1.25x" })).toBeInTheDocument();
  });
});
