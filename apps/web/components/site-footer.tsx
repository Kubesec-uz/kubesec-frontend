import { PublicFooter } from "@kubesec/ui";
import { getFooterProps } from "@/lib/navigation";

export async function SiteFooter() {
  return <PublicFooter {...await getFooterProps()} />;
}
