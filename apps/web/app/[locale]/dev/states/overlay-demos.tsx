"use client";

import {
  BellIcon,
  Button,
  CatalogCourseCard,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  DrawerContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  IconButton,
  Skeleton,
  SkeletonGroup,
  Spinner,
  Tooltip,
  toast,
  type ToastTone,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import * as m from "@/lib/mock/showcase";
import { routes } from "@/lib/routes";
import { Demo } from "./board";

const TOASTS: Record<ToastTone, { title: string; description: string }> = {
  success: { title: "Saqlandi", description: "Profil maʼlumotlari yangilandi." },
  info: { title: "Havola nusxalandi", description: "Endi uni ulashishingiz mumkin." },
  warning: { title: "Sessiya tugayapti", description: "5 daqiqa qoldi." },
  error: { title: "Saqlab boʻlmadi", description: "Server bilan aloqa yoʻq." },
};

/** Dialogs, the drawer, menus, the tooltip and toasts: open and close them. */
export function OverlayDemos() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Demo label="Dialog: scales in; focus moves in, Esc closes, focus returns (below 768 px: a sheet)">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="danger-outline" size="md">
              Labni toʻxtatish
            </Button>
          </DialogTrigger>
          <DialogContent dismissible={false}>
            <DialogTitle>Labni toʻxtatasizmi?</DialogTitle>
            <DialogDescription>Klaster oʻchiriladi, ishingiz saqlanmaydi.</DialogDescription>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="md">
                  Bekor qilish
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="danger-solid" size="md" shape="rounded">
                  Ha, toʻxtatish
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <DropdownMenu>
          <DropdownMenuTrigger look="chip">Amallar</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => setAsking(true)}>Oʻchirish…</DropdownMenuItem>
            <DropdownMenuItem>Nomini oʻzgartirish</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Dialog open={asking} onOpenChange={setAsking}>
          <DialogContent>
            <DialogTitle>Opened from a menu item</DialogTitle>
            <DialogDescription>
              No trigger: on close the focus goes back to what had it when this opened.
            </DialogDescription>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="md">
                  Bekor qilish
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="md">
              Menyu (drawer)
            </Button>
          </DialogTrigger>
          <DrawerContent aria-describedby={undefined} className="gap-1 p-4">
            <DialogTitle className="mb-2">Menyu</DialogTitle>
            {["Kurslar", "Lablar", "Hujjatlar", "Maqolalar"].map((item) => (
              <DialogClose key={item} asChild>
                <a href="#overlays" className="text-15 text-body rounded-input px-3 py-2.5">
                  {item}
                </a>
              </DialogClose>
            ))}
          </DrawerContent>
        </Dialog>
        <DropdownMenu>
          <DropdownMenuTrigger>{m.dropdowns.courses[0]}</DropdownMenuTrigger>
          <DropdownMenuContent>
            {m.dropdowns.courses.map((course) => (
              <DropdownMenuItem key={course}>{course}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Tooltip content="Bildirishnomalar">
          <IconButton aria-label="Bildirishnomalar">
            <BellIcon />
          </IconButton>
        </Tooltip>
      </Demo>
      <Demo label="Toasts: stack (at most three), pause on hover, success and info close after 5 s with a draining line">
        {(Object.keys(TOASTS) as ToastTone[]).map((tone) => (
          <Button
            key={tone}
            variant="outline"
            size="sm"
            onClick={() => toast({ tone, ...TOASTS[tone] })}
          >
            {tone}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            (["info", "success", "warning", "error"] as const).forEach((tone) =>
              toast({ tone, ...TOASTS[tone] }),
            )
          }
        >
          four at once
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            toast({
              tone: "error",
              title: "Yozilib boʻlmadi",
              description: "Kursga yozilish bekor qilindi.",
              action: { label: "Qayta urinish", onClick: () => undefined },
            })
          }
        >
          rollback (optimistic)
        </Button>
      </Demo>
    </>
  );
}

/** The route bar, skeletons that turn into the real thing, empty and error states. */
export function LoadingDemos() {
  const [n, setN] = useState(0);
  const [loading, setLoading] = useState(false);
  return (
    <>
      <Demo label="Route change: a thin bar at the top and a short fade of the content">
        <Link href={`/dev/states?visit=${n + 1}#loading`} onClick={() => setN(n + 1)}>
          This page again (visit {n + 1})
        </Link>
        <Link href={routes.courses}>Kurslar</Link>
        <Spinner />
      </Demo>
      <Demo
        label="Skeleton → content: the skeleton has the card's size, so nothing moves"
        className="grid grid-cols-[repeat(auto-fill,minmax(260px,320px))] gap-5"
      >
        {loading ? (
          <SkeletonGroup label="Yuklanmoqda" className="flex flex-col gap-3">
            <Skeleton className="h-[148px] w-full rounded-lg" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </SkeletonGroup>
        ) : (
          <LoadedCard />
        )}
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1800);
          }}
        >
          Load again
        </Button>
      </Demo>
      <Demo
        label="Empty and error states, each with an action"
        className="grid gap-5 md:grid-cols-2"
      >
        <EmptyState
          command="kubectl get courses --selector=daraja=3"
          title="Hech narsa topilmadi"
          description="Filtrlarni oʻzgartirib koʻring."
          action={
            <Button variant="outline" size="md">
              Filtrlarni tozalash
            </Button>
          }
        />
        <EmptyState
          command="kubectl get page"
          title="Sahifani ochib boʻlmadi"
          description="Server bilan aloqa yoʻq yoki ichki xatolik yuz berdi."
          action={<Button size="md">Qayta urinish</Button>}
        />
      </Demo>
    </>
  );
}

function LoadedCard() {
  const t = useTranslations("common");
  const course = m.catalogCourses[1] ?? m.catalogCourses[0]!;
  return (
    <CatalogCourseCard
      className="motion-fade"
      href={routes.courses}
      title={course.title}
      code={course.code}
      tag={course.tag}
      tagColor={course.tagColor}
      cover={course.cover}
      level={course.level}
      levelLabel={t(`levels.${course.level}`)}
      hours={t("hours", { n: "[N]" })}
      description={course.description}
      author="[MUALLIF]"
      moreLabel={t("more")}
    />
  );
}
