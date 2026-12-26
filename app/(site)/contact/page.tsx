import { ContactForm } from "@/components/forms/auth-forms";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { meta } from "@/lib/seo";
export const metadata = meta({ title: "Contact Funora", description: "Questions, corrections, ideas and reports. Write to the Funora team.", path: "/contact" });
export default function Contact() { return <div className="shell max-w-3xl"><Breadcrumbs items={[["Home", "/"], ["Contact", "/contact"]]} /><h1 className="text-[clamp(2.4rem,6vw,3.8rem)] font-extrabold">Write to us</h1><p className="mb-8 mt-3 text-lg">Ideas, corrections and questions are welcome. To report a page, use the Report link at the bottom of that page so we can find it quickly.</p><ContactForm /></div>; }
