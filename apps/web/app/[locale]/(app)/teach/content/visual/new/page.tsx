import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { TeacherVisualCreate } from "@/components/teach/visual-editor";
import { Link } from "@/i18n/navigation";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("teach.content.visual");
  return { title: t("create") };
}

/**
 * /teach/content/visual/new: a new visual lesson of the teacher, by its slug (D-19.85). The
 * editor opens next; nothing is published until an administrator has reviewed it.
 */
export default async function NewTeacherVisualPage() {
  if (!(await teacherSession())) return <TeachersOnly />;
  const [t, te] = await Promise.all([
    getTranslations("teach.content.visual"),
    getTranslations("teach.editor"),
  ]);
  return (
    <TeachShell
      active="content"
      // The form below has its own heading ("new visual lesson"); the page is named by the list.
      title={t("title")}
      subtitle={
        <Link href={routes.teachContent} className="hover:text-fg touch-target">
          {te("back")}
        </Link>
      }
    >
      <TeacherVisualCreate />
    </TeachShell>
  );
}
