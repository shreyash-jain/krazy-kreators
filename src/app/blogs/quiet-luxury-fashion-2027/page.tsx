import QuietLuxury2027Client from "./QuietLuxury2027Client";
import { FAQS } from "./faqs";
import { getBlogLikeCount, getComments } from "@/lib/blogApi";
import { headers } from "next/headers";
import BlogViewTracker from "@/components/BlogViewTracker";

export const dynamic = "force-dynamic";
export const runtime = "edge";

const SLUG = "quiet-luxury-fashion-2027";
const URL = `https://www.krazykreators.com/blogs/${SLUG}`;
const TITLE = "Quiet Luxury Fashion 2027: Premium Clothing Without Logos";
const HEADLINE = "Quiet Luxury Fashion 2027: Creating Premium Clothing Without Loud Logos";
const DESCRIPTION = "Quiet luxury fashion 2027: how to choose fabrics, fit, finishing and colour, plan a capsule and manufacture premium clothing without loud logos.";
const HERO = "https://www.krazykreators.com/blog/quiet-luxury-fashion-2027-hero.jpg";

export const metadata = {
    title: `${TITLE} | Krazy Kreators`,
    description: DESCRIPTION,
    keywords: ["quiet luxury fashion 2027", "quiet luxury clothing", "minimalist premium clothing", "premium clothing manufacturing", "luxury basics", "high quality fabrics for clothing"],
    alternates: { canonical: URL },
    openGraph: {
        type: "article",
        url: URL,
        title: TITLE,
        description: DESCRIPTION,
        siteName: "Krazy Kreators",
        images: [HERO],
    },
    twitter: {
        card: "summary_large_image",
        title: TITLE,
        description: DESCRIPTION,
        images: [HERO],
    },
};

const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: HEADLINE,
    description: DESCRIPTION,
    image: HERO,
    datePublished: "2026-12-04",
    dateModified: "2026-12-04",
    author: { "@type": "Organization", name: "Krazy Kreators", url: "https://www.krazykreators.com" },
    publisher: {
        "@type": "Organization",
        name: "Krazy Kreators",
        url: "https://www.krazykreators.com",
        logo: { "@type": "ImageObject", url: "https://www.krazykreators.com/brands/logo.svg" },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": URL },
    articleSection: "Manufacturing",
    keywords: "quiet luxury fashion 2027, quiet luxury clothing, minimalist premium clothing, premium clothing manufacturing, luxury basics, high quality fabrics for clothing",
};

const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
};

export default async function Page() {
    const h = await headers();
    const host = h.get("host") ?? "localhost:3000";
    const protocol = host.startsWith("localhost") ? "http" : "https";
    const baseUrl = `${protocol}://${host}`;

    const [initialLikeCount, initialComments] = await Promise.all([
        getBlogLikeCount(SLUG, { baseUrl }),
        getComments(SLUG, { baseUrl }),
    ]);

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
            <BlogViewTracker slug={SLUG} />
            <QuietLuxury2027Client
                initialLikeCount={initialLikeCount}
                initialComments={initialComments}
            />
        </>
    );
}
