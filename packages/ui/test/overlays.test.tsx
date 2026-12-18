import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  dismissToast,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  toast,
  Toaster,
} from "../src";

function StopDialog({ dismissible }: { dismissible?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Labni toʻxtatish</Button>
      </DialogTrigger>
      <DialogContent dismissible={dismissible}>
        <DialogTitle>Labni toʻxtatasizmi?</DialogTitle>
        <DialogDescription>Muhit oʻchiriladi.</DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Bekor qilish</Button>
          </DialogClose>
          <Button variant="danger-solid">Ha, toʻxtatish</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("moves focus in (to Bekor qilish), closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<StopDialog />);
    const trigger = screen.getByRole("button", { name: "Labni toʻxtatish" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("md:motion-dialog");
    expect(dialog.className).toContain("max-md:motion-sheet");
    expect(screen.getByRole("button", { name: "Bekor qilish" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("a dangerous dialog stays open on a click beside it, but Esc still closes it", async () => {
    const user = userEvent.setup();
    render(<StopDialog dismissible={false} />);
    await user.click(screen.getByRole("button", { name: "Labni toʻxtatish" }));
    fireEvent.pointerDown(document.body);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("the mobile sheet closes when its handle is pulled down, and springs back after a short pull", async () => {
    const user = userEvent.setup();
    render(<StopDialog />);
    const trigger = screen.getByRole("button", { name: "Labni toʻxtatish" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog");
    const handle = dialog.firstElementChild as HTMLElement;
    HTMLElement.prototype.setPointerCapture ??= () => {};

    const now = vi.spyOn(performance, "now");
    // A slow 40px pull springs back.
    now.mockReturnValue(0);
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 140, pointerId: 1 });
    expect(dialog.style.transform).toBe("translateY(40px)");
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 140, pointerId: 1 });
    expect(dialog.style.transform).toBe("");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // A slow pull past 96px closes it.
    now.mockReturnValue(2000);
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    now.mockReturnValue(3000);
    fireEvent.pointerUp(handle, { clientY: 260, pointerId: 1 });
    now.mockRestore();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });
});

describe("DropdownMenu", () => {
  it("animates from its side and gives focus back to the trigger on Esc", async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Kurslarim</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Hammasi</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole("button", { name: /Kurslarim/ });
    await user.click(trigger);
    expect(screen.getByRole("menu")).toHaveClass("motion-popover");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger).toHaveFocus();
  });
});

describe("Toaster", () => {
  afterEach(() => {
    // Close what a test left open so the next starts with an empty stack.
    act(() => {
      for (const el of document.querySelectorAll<HTMLElement>("[data-flip]"))
        dismissToast(Number(el.dataset.flip));
    });
  });

  const renderToaster = () => render(<Toaster label="Bildirishnomalar" closeLabel="Yopish" />);

  it("shows a success toast with a 5 s line, an error without one", () => {
    renderToaster();
    act(() => {
      toast({
        tone: "success",
        title: "Kursga yozildingiz",
        description: "Birinchi dars ochildi.",
      });
      toast({ tone: "error", title: "Saqlab boʻlmadi" });
    });
    const success = screen.getByText("Kursga yozildingiz").closest("li")!;
    const error = screen.getByText("Saqlab boʻlmadi").closest("li")!;
    expect(success.className).toContain("border-line-success");
    expect(success.querySelector<HTMLElement>(".motion-drain")!.style.animationDuration).toBe(
      "5000ms",
    );
    expect(error.className).toContain("border-line-danger");
    expect(error.querySelector(".motion-drain")).toBeNull();
  });

  it("keeps at most three open: a fourth makes the oldest leave", () => {
    renderToaster();
    act(() => {
      for (const n of [1, 2, 3, 4]) toast({ tone: "info", title: `Xabar ${n}` });
    });
    expect(screen.queryByText("Xabar 1")).toBeNull();
    for (const n of [2, 3, 4]) expect(screen.getByText(`Xabar ${n}`)).toBeInTheDocument();
  });

  it("closes with its button and pauses the line with Radix's timer", async () => {
    const user = userEvent.setup();
    renderToaster();
    act(() => void toast({ tone: "info", title: "Havola nusxalandi" }));
    const list = screen.getByRole("region", { name: "Bildirishnomalar (F8)" }).querySelector("ol")!;
    act(() => void list.dispatchEvent(new CustomEvent("toast.viewportPause")));
    expect(list).toHaveAttribute("data-paused");
    act(() => void list.dispatchEvent(new CustomEvent("toast.viewportResume")));
    expect(list).not.toHaveAttribute("data-paused");
    await user.click(screen.getByRole("button", { name: "Yopish" }));
    await waitFor(() => expect(screen.queryByText("Havola nusxalandi")).toBeNull());
  });

  it("runs an action button", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    renderToaster();
    act(
      () =>
        void toast({
          tone: "error",
          title: "Saqlab boʻlmadi",
          action: { label: "Qayta urinish", onClick: retry },
        }),
    );
    await user.click(screen.getByRole("button", { name: "Qayta urinish" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
