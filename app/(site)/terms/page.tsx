import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { meta } from "@/lib/seo";
export const metadata = meta({ title: "Terms of use", description: "The rules for using Funora, in plain language.", path: "/terms" });
export default function Terms() { return <div className="shell"><Breadcrumbs items={[["Home", "/"], ["Terms", "/terms"]]} /><article className="prose-f text-lg"><h1 className="mb-2 text-5xl font-extrabold">Terms of use</h1><p className="text-muted">Last updated 26 December 2026</p>
<h2>Your content</h2><p>What you write and upload stays yours. You give us permission to store it and show it to the people you share it with, for as long as you keep it on Funora. Only upload photos and words you have the right to use, and ask people before publishing pictures of them.</p>
<h2>What is not allowed</h2><ul><li>Bullying, threats, stalking or pressuring someone after they have said no</li><li>Hatred towards people because of religion, caste, race, gender, sexuality, disability or nationality</li><li>Sexual content, and any content that sexualises minors</li><li>Impersonating a real person or organisation, or using made-up chats and certificates to deceive</li><li>Collecting passwords, ID numbers or payment details</li><li>Spam, scams and malware</li></ul>
<h2>Moderation</h2><p>Every shared page has a Report link. We may take down a page or suspend an account that breaks these rules. If you think we got it wrong, <Link className="link" href="/contact">contact us</Link>.</p>
<h2>For fun, not advice</h2><p>Compatibility scores and personality results are entertainment. Festival dates marked approximate should be confirmed locally.</p>
<h2>The service</h2><p>Funora is provided as it is. We work to keep it running and safe but cannot promise it will never be interrupted. Usage limits apply to keep it free: up to 200 creations and 300 photos per account.</p></article></div>; }
