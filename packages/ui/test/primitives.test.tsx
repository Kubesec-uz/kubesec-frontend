import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ActivityHeatmap,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  buttonVariants,
  CertificateCard,
  EmptyState,
  IconButton,
  LogoMark,
  NotificationItem,
  Pagination,
  PricingCard,
  ProgressBar,
  StarRating,
  StepProgress,
  Tag,
  toActivityLevel,
} from "../src";
import { expectNoAxeViolations } from "./axe";

describe("Button", () => {
  it("is a real button that does not submit by default", () => {
    render(<Button>Bepul boshlash</Button>);
    expect(screen.getByRole("button", { name: "Bepul boshlash" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("keeps an explicit submit type", () => {
    render(<Button type="submit">Saqlash</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("renders its child as the element with asChild", () => {
    render(
      <Button asChild variant="outline">
        <a href="/courses">Kurslar</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Kurslar" });
    expect(link).not.toHaveAttribute("type");
    expect(link.className).toContain("border-line-stronger");
    expect(link.className).toContain("rounded-pill");
  });

  it("applies each variant", () => {
    expect(buttonVariants({ variant: "gradient" })).toContain("bg-gradient-cta");
    expect(buttonVariants({ variant: "danger-solid" })).toContain("bg-danger-solid");
    expect(buttonVariants({ variant: "light" })).toContain("text-base");
    expect(buttonVariants({ variant: "light", size: "md" })).toContain("text-15");
    expect(buttonVariants({ shape: "rounded" })).toContain("rounded-input");
  });
});

describe("IconButton", () => {
  it("has an accessible name", () => {
    render(<IconButton aria-label="Bildirishnomalar">🔔</IconButton>);
    expect(screen.getByRole("button", { name: "Bildirishnomalar" })).toBeInTheDocument();
  });
});

describe("Badge and Tag", () => {
  it("combines tone and variant", () => {
    render(
      <>
        <Badge tone="green">Faol</Badge>
        <Badge tone="danger" variant="solid" size="sm">
          Bloklangan
        </Badge>
        <Tag variant="solid" fill="red">
          Yangi
        </Tag>
      </>,
    );
    expect(screen.getByText("Faol").className).toContain("bg-success-soft");
    expect(screen.getByText("Bloklangan").className).toContain("bg-danger-solid");
    expect(screen.getByText("Yangi")).toHaveStyle({ backgroundColor: "rgb(255, 0, 0)" });
  });
});

describe("Avatar", () => {
  it("shows initials on brand blue and is named when standalone", () => {
    render(<Avatar initials="JA" label="Profil" size={96} />);
    const avatar = screen.getByRole("img", { name: "Profil" });
    expect(avatar).toHaveTextContent("JA");
    expect(avatar.className).toContain("bg-brand");
  });

  it("is hidden from assistive tech without a label", () => {
    const { container } = render(<Avatar initials="JA" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("LogoMark", () => {
  it("gives each instance unique gradient ids", () => {
    const { container } = render(
      <>
        <LogoMark />
        <LogoMark />
      </>,
    );
    const ids = [...container.querySelectorAll("linearGradient")].map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Progress", () => {
  it("exposes the value", () => {
    render(<ProgressBar value={34} label="Kurs progressi" />);
    const bar = screen.getByRole("progressbar", { name: "Kurs progressi" });
    expect(bar).toHaveAttribute("aria-valuenow", "34");
  });

  it("clamps out-of-range values", () => {
    render(<ProgressBar value={140} label="x" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  });

  it("rounds the fill end only when asked (admin cluster bars)", () => {
    const { container } = render(
      <>
        <ProgressBar value={40} label="a" fill="success" roundedFill />
        <ProgressBar value={40} label="b" fill="warning" />
      </>,
    );
    const [a, b] = [...container.querySelectorAll('[role="progressbar"] > div')];
    expect(a).toHaveClass("bg-green-light", "rounded-pill");
    expect(b).toHaveClass("bg-warning");
    expect(b).not.toHaveClass("rounded-pill");
  });

  it("reports the current step", () => {
    render(<StepProgress label="Savollar" steps={["done", "done", "current", "todo"]} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
  });
});

describe("Breadcrumb", () => {
  it("marks the last item as the current page", () => {
    render(
      <Breadcrumb
        label="Sahifa yoʻli"
        items={[{ label: "Kurslar", href: "/courses" }, { label: "Pod Security Standards" }]}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Sahifa yoʻli" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kurslar" })).toHaveAttribute("href", "/courses");
    expect(screen.getByText("Pod Security Standards")).toHaveAttribute("aria-current", "page");
  });
});

describe("Pagination", () => {
  const renderLink = (
    page: number,
    children: React.ReactNode,
    props: { className: string; "aria-current"?: "page"; "aria-label"?: string },
  ) => (
    <a key={`${page}-${String(children)}`} href={`?page=${page}`} {...props}>
      {children}
    </a>
  );

  it("disables previous on the first page and marks the current page", () => {
    render(
      <Pagination
        page={1}
        pageCount={3}
        renderLink={renderLink}
        previousLabel="Oldingi"
        nextLabel="Keyingi"
        pageLabel={(n) => `${n}-sahifa`}
        label="Sahifalar"
      />,
    );
    expect(screen.queryByRole("link", { name: /Oldingi/ })).toBeNull();
    expect(screen.getByText(/Oldingi/)).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: "1-sahifa" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Keyingi/ })).toHaveAttribute("href", "?page=2");
  });

  it("rings only the current page", () => {
    render(
      <Pagination
        page={2}
        pageCount={3}
        renderLink={renderLink}
        previousLabel="Oldingi"
        nextLabel="Keyingi"
        pageLabel={(n) => `${n}-sahifa`}
        label="Sahifalar"
      />,
    );
    expect(screen.getByRole("link", { name: "2-sahifa" })).toHaveClass("rounded-full");
    expect(screen.getByRole("link", { name: "1-sahifa" })).not.toHaveClass("rounded-full");
    expect(screen.getByRole("link", { name: "3-sahifa" })).not.toHaveClass("rounded-full");
  });
});

describe("Content blocks", () => {
  it("lets a certificate card title be a level-2 heading", () => {
    render(
      <CertificateCard
        headingLevel={2}
        title="Pod Security Standards"
        meta="ID: [SERT-ID] · [SANA]"
        verifiedLabel="Tasdiqlangan"
        actions={null}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Pod Security Standards" })).toBeTruthy();
  });

  it("renders pricing features as a list", () => {
    render(
      <PricingCard
        name="Pro"
        price="[NARX] / oy"
        features={["Barcha kurslar", "Cheksiz labʼlar"]}
        action={<a href="/checkout">Proʼga oʻtish</a>}
        featured
        featuredLabel="Tavsiya etiladi"
      />,
    );
    expect(screen.getByRole("heading", { name: "Pro" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Tavsiya etiladi")).toBeInTheDocument();
  });

  it("announces the empty state", () => {
    render(<EmptyState title="Hech narsa topilmadi" command="kubectl get courses" />);
    expect(screen.getByRole("status")).toHaveTextContent("Hech narsa topilmadi");
  });

  it("names the unread dot", () => {
    render(
      <ul>
        <NotificationItem
          title="Imtihon eslatmasi"
          description="x"
          date="[SANA]"
          unread
          unreadLabel="Oʻqilmagan"
        />
      </ul>,
    );
    expect(screen.getByRole("img", { name: "Oʻqilmagan" })).toBeInTheDocument();
  });

  it("gives decorative glyph groups a text alternative", () => {
    render(
      <>
        <StarRating label="5 dan 5" />
        <ActivityHeatmap levels={[0, 1, 2, 3, 4]} label="Dekabr 2026 faolligi" />
      </>,
    );
    expect(screen.getByRole("img", { name: "5 dan 5" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Dekabr 2026 faolligi" }).children).toHaveLength(5);
  });

  it("draws the five activity levels in the five heat colours", () => {
    render(<ActivityHeatmap levels={[0, 1, 2, 3, 4]} label="Faollik" />);
    const cells = [...screen.getByRole("img", { name: "Faollik" }).children];
    expect(cells.map((cell) => [...cell.classList].find((c) => c.startsWith("bg-")))).toEqual([
      "bg-heat-0",
      "bg-heat-1",
      "bg-heat-2",
      "bg-heat-3",
      "bg-heat-4",
    ]);
    expect([-1, 0, 2.4, 4, 9].map(toActivityLevel)).toEqual([0, 0, 2, 4, 4]);
  });
});

describe("axe", () => {
  it("finds no violations in a mix of static components", async () => {
    const { container } = render(
      <main>
        <Button>Bepul boshlash</Button>
        <IconButton aria-label="Bildirishnomalar">🔔</IconButton>
        <Badge tone="blue">Pro</Badge>
        <ProgressBar value={50} label="Kurs progressi" />
        <Avatar initials="JA" label="Profil" />
        <Breadcrumb
          label="Sahifa yoʻli"
          items={[{ label: "Kurslar", href: "/courses" }, { label: "Pod" }]}
        />
      </main>,
    );
    await expectNoAxeViolations(container);
  });
});
