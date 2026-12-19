import StartBrand2027Client from "./StartBrand2027Client";
import { FAQS } from "./faqs";
import { getBlogLikeCount, getComments } from "@/lib/blogApi";
import { headers } from "next/headers";
import BlogViewTracker from "@/components/BlogViewTracker";

export const dynamic = "force-dynamic";
export const runtime = "edge";

const SLUG = "how-to-start-a-clothing-brand-2027";
const URL = `https://www.krazykreators.com/blogs/${SLUG}`;
const TITLE = "How to Start a Clothing Brand in 2027: Founder Guide";
const HEADLINE = "How to Start a Clothing Brand in 2027: A Complete Guide for Fashion Entrepreneurs";
const DESCRIPTION =
    "How to start a clothing brand in 2027: pick a customer and niche, plan a small first collection, vet a manufacturer, work out costs and plan the launch.";
const HERO = "https://www.krazykreators.com/blog/how-to-start-a-clothing-brand-2027-hero.jpg";

export const metadata = {
    title: `${TITLE} | Krazy Kreators`,
    description: DESCRIPTION,
    keywords: [
        "how to start a clothing brand",
        "starting a fashion brand in 2027",
        "clothing brand business plan",
        "how to manufacture clothing",
        "fashion startup costs",
        "clothing brand production",
    ],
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
    articleSection: "Business",
    keywords:
        "how to start a clothing brand, starting a fashion brand in 2027, clothing brand business plan, how to manufacture clothing, fashion startup costs, clothing brand production",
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
            <StartBrand2027Client
                initialLikeCount={initialLikeCount}
                initialComments={initialComments}
            />
        </>
    );
}
