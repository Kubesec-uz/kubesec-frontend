import { EmptyState } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof EmptyState>, "title"> & {
  /** Defaults to the approved "Hech narsa topilmadi". */
  title?: ComponentProps<typeof EmptyState>["title"];
};

/** EmptyState with the app's default title; pages may pass their own title/description. */
export function EmptyResults({ title, ...props }: Props) {
  const t = useTranslations("empty");
  return <EmptyState title={title ?? t("title")} {...props} />;
}
