import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Newspaper } from "@/components/newspaper/newspaper";
import { getNewspaperData } from "@/lib/data/newspaper";
import { parseDesign } from "@/lib/design";
import { getLocale } from "@/lib/i18n-server";
import { isValidPdfPass, PDF_PASS_COOKIE } from "@/lib/pdf-pass";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TemplateId } from "@/lib/types";
import { isUuid } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Sadece PDF'i hazırlayan sunucu açabilir (lib/pdf-pass.ts); başka herkes için sayfa yok.
export default async function ArchivePage({ params }: PageProps<"/arsiv/[id]">) {
  const { id } = await params;
  const pass = (await cookies()).get(PDF_PASS_COOKIE)?.value;
  if (!isUuid(id) || !isValidPdfPass(pass, id)) notFound();

  const admin = createAdminClient();
  const { data: issue, error } = await admin
    .from("issues")
    .select("id, group_id, number, title, published_at, deadline_at, template, design, groups ( name )")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!issue) notFound();

  const data = await getNewspaperData(issue, (issue.groups as unknown as { name: string } | null)?.name ?? "", admin);
  if (!data.stats.answers && !data.stats.votes) return <main />;
  return (
    <main>
      <Newspaper data={data} template={issue.template as TemplateId} design={parseDesign(issue.design)} locale={await getLocale()} />
    </main>
  );
}
