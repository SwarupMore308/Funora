import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { getCatalog } from "@/lib/catalog";
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const cats = (await getCatalog()).categories.map(({ key, name, short, motifs, theme }) => ({ key, name, short, motifs, theme }));
  return <><Header categories={cats} /><main id="main">{children}</main><Footer categories={cats} /></>;
}
