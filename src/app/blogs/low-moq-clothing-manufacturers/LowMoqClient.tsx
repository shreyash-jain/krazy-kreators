"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquare, User, Share2, Heart, MessageCircle, X } from "lucide-react";
import ContactDialog from "@/components/ContactDialog";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Image from "next/image";

import { useToast } from "@/components/Toast";
import { likeBlog, addComment, likeComment, type PublicComment } from "@/lib/blogApi";
import { recordBlogLikeUpdate } from "@/lib/blogLikeSync";
import { FAQS } from "./faqs";

const BLOG_ID = "low-moq-clothing-manufacturers";

const HERO_IMAGE = "/blog/low-moq-clothing-manufacturers-hero.jpg";
const SECTION1_IMAGE = "/blog/low-moq-clothing-manufacturers-section1.jpg";
const MACRO_IMAGE = "/blog/low-moq-clothing-manufacturers-macro.jpg";
const CLOSING_IMAGE = "/blog/low-moq-clothing-manufacturers-closing.jpg";

const CARD_IMAGES: Record<string, string> = {
    "/blogs/no-moq-clothing-manufacturers": "/blog/no-moq-clothing-manufacturers-hero.jpg",
    "/blogs/what-is-a-tech-pack": "/blog/what-is-a-tech-pack-hero.jpg",
    "/blogs/clothing-production-timeline": "/blog/production-timeline-hero.jpg"
};

const TOC = [
    { id: "meaning", label: "What low MOQ means" },
    { id: "why", label: "Why new labels choose it" },
    { id: "compare", label: "Low vs. high MOQ" },
    { id: "products", label: "Products that suit it" },
    { id: "evaluate", label: "Evaluating a manufacturer" },
    { id: "questions", label: "Questions to ask" },
    { id: "costs", label: "Keeping costs down" },
    { id: "challenges", label: "Common challenges" },
    { id: "scale", label: "When to scale up" },
    { id: "faqs", label: "FAQs" },
];

type BlogClientProps = {
    initialLikeCount: number;
    initialComments: PublicComment[];
};

/* Teaching graphic: illustrative unit cost with $600 setup and $9 per shirt */
function UnitCostGraphic() {
    const rows = [
        { label: "100 shirts", y: 40, setup: 6, note: "$15.00 each" },
        { label: "500 shirts", y: 120, setup: 1.2, note: "$10.20 each" },
    ];
    const px = 36;
    return (
        <figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6 overflow-x-auto">
            <p className="text-lg font-bold text-[#2D2A2E] mb-4">Why the unit price falls as the run grows</p>
            <svg viewBox="0 0 700 190" role="img" aria-label="At 100 shirts each costs 15 dollars: 9 dollars to make plus 6 dollars of setup. At 500 shirts each costs 10 dollars 20: 9 dollars to make plus 1 dollar 20 of setup." className="w-full h-auto min-w-[520px]">
                {rows.map((r) => (
                    <g key={r.label} fontFamily="Helvetica, Arial, sans-serif">
                        <text x="0" y={r.y - 12} fontSize="15" fontWeight="700" fill="#2D2A2E">{r.label}</text>
                        <rect x="0" y={r.y} width={9 * px} height="34" fill="#8C7355" />
                        <rect x={9 * px} y={r.y} width={r.setup * px} height="34" fill="#CBB49A" />
                        <text x="12" y={r.y + 22} fontSize="14" fontWeight="700" fill="#FFFFFF">$9 to make</text>
                        <text x={(9 + r.setup) * px + 12} y={r.y + 22} fontSize="14" fontWeight="700" fill="#2D2A2E">{r.note}</text>
                    </g>
                ))}
                <rect x="0" y="170" width="14" height="14" fill="#CBB49A" />
                <text x="22" y="182" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Share of the $600 setup cost carried by each shirt</text>
            </svg>
            <figcaption className="mt-3 text-sm text-[#666666] leading-snug">Made-up figures to show the mechanism. Duty, freight and fabric price breaks are left out.</figcaption>
        </figure>
    );
}

export default function LowMoqClient({ initialLikeCount, initialComments }: BlogClientProps) {
    const [contactOpen, setContactOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [activeSection, setActiveSection] = useState<string>("meaning");
    const [showStickyMobileCta, setShowStickyMobileCta] = useState(true);
    const [isLiked, setIsLiked] = useState(false);
    const [likeCount, setLikeCount] = useState(initialLikeCount);
    const [commentCount, setCommentCount] = useState(initialComments.length);
    const [comments, setComments] = useState<Array<{ id: string; name: string; email: string; comment: string; date: string; avatar: string; likes: number }>>(() =>
        initialComments.map((c) => ({
            id: c.id,
            name: c.name,
            email: c.email,
            comment: c.comment,
            date: new Date(c.created_at).toLocaleString(),
            avatar: (c.name || "?").charAt(0).toUpperCase(),
            likes: c.likes ?? 0,
        }))
    );
    const [newComment, setNewComment] = useState({ name: "", email: "", comment: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSuccessMessage, setShowSuccessMessage] = useState(false);
    const [showAllComments, setShowAllComments] = useState(false);
    const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
    const endOfArticleRef = useRef<HTMLDivElement | null>(null);
    const asideRef = useRef<HTMLElement | null>(null);
    const tocBoxRef = useRef<HTMLDivElement | null>(null);
    const articleRef = useRef<HTMLElement | null>(null);
    const [railState, setRailState] = useState<"above" | "pinned" | "below">("above");
    const [tocGeometry, setTocGeometry] = useState<{ left: number; width: number }>({ left: 0, width: 220 });
    const [tocNaturalHeight, setTocNaturalHeight] = useState(0);
    const { showToast, ToastContainer } = useToast();

    useEffect(() => {
        if (typeof window === "undefined") return;
        const handleScroll = () => {
            const top = window.scrollY;
            setScrolled(top > 100);
            const height = document.documentElement.scrollHeight - window.innerHeight;
            setScrollProgress(height > 0 ? Math.min(100, (top / height) * 100) : 0);

            for (let i = TOC.length - 1; i >= 0; i--) {
                const el = document.getElementById(TOC[i].id);
                if (el && el.getBoundingClientRect().top <= 140) {
                    setActiveSection(TOC[i].id);
                    break;
                }
            }

            const aside = asideRef.current;
            const article = articleRef.current;
            const tocBox = tocBoxRef.current;
            if (aside && article) {
                const asideRect = aside.getBoundingClientRect();
                const articleRect = article.getBoundingClientRect();
                const naturalH = tocNaturalHeight || tocBox?.offsetHeight || 600;
                let next: "above" | "pinned" | "below" = "above";
                if (asideRect.top < 112) {
                    next = articleRect.bottom > 112 + naturalH + 32 ? "pinned" : "below";
                }
                setRailState(next);
                setTocGeometry({ left: asideRect.left, width: asideRect.width });
                if (next === "above" && tocBox) {
                    setTocNaturalHeight(tocBox.offsetHeight);
                }
            }
        };
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleScroll);
        return () => {
            window.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleScroll);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleLike = async () => {
        const action = isLiked ? "unlike" : "like";
        try {
            const newCountValue = await likeBlog(BLOG_ID, action);
            recordBlogLikeUpdate(BLOG_ID, newCountValue);
            setIsLiked(!isLiked);
            setLikeCount(newCountValue);
        } catch (error) {
            console.error(`Failed to ${action} blog ${BLOG_ID}`, error);
            showToast("Failed to update like. Please try again.", "error");
        }
    };

    const handleShare = async () => {
        const shareUrl = window.location.href;
        try {
            await navigator.clipboard.writeText(shareUrl);
            showToast("Link copied to clipboard!", "success");
        } catch {
            showToast("Failed to copy link", "error");
        }
    };

    const handleComment = () => {
        const commentsSection = document.querySelector("[data-comments-section]");
        if (commentsSection) {
            commentsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const handleCommentLike = async (commentId: string) => {
        try {
            const action = likedComments.has(commentId) ? "unlike" : "like";
            const newCountValue = await likeComment(commentId, action);
            setComments((prev) => prev.map((c) => c.id === commentId ? { ...c, likes: newCountValue } : c));
            setLikedComments((prev) => {
                const newSet = new Set(prev);
                if (newSet.has(commentId)) newSet.delete(commentId);
                else newSet.add(commentId);
                return newSet;
            });
        } catch (error) {
            console.error("Failed to update comment like", error);
            showToast("Failed to update comment like", "error");
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setNewComment((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmitComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.name.trim() || !newComment.email.trim() || !newComment.comment.trim()) {
            alert("Please fill in all fields");
            return;
        }
        setIsSubmitting(true);
        try {
            const created = await addComment({ blogId: BLOG_ID, name: newComment.name.trim(), email: newComment.email.trim(), comment: newComment.comment.trim() });
            const newCommentData = {
                id: created.id,
                name: created.name,
                email: "",
                comment: created.comment,
                date: new Date(created.created_at).toLocaleString(),
                avatar: (created.name || "?").charAt(0).toUpperCase(),
                likes: 0,
            };
            setComments((prev) => [newCommentData, ...prev]);
            setCommentCount((prev) => prev + 1);
            setNewComment({ name: "", email: "", comment: "" });
            setShowSuccessMessage(true);
            setTimeout(() => setShowSuccessMessage(false), 3000);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const scrollToId = (id: string) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top, behavior: "smooth" });
    };

    return (
        <div className="min-h-screen bg-white">
            <div className="fixed top-0 left-0 right-0 h-1 z-[60] bg-transparent">
                <div
                    className="h-full bg-[#CBB49A] transition-[width] duration-150"
                    style={{ width: `${scrollProgress}%` }}
                />
            </div>

            <Navbar invertTabs={!scrolled} />


            {/* Hero */}
            <section className="relative bg-[#2D2A2E] h-[64vh] min-h-[580px] max-h-[760px] flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0">
                    <Image src={HERO_IMAGE} alt="A short rail holding a small run of matching rust overshirts in a calm studio, with long empty rails behind." fill priority sizes="100vw" className="object-cover opacity-60" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D2A2E] via-[#2D2A2E]/70 to-[#2D2A2E]/40" />
                </div>
                <div className="relative z-10 w-full min-w-[80%] lg:max-w-[80%] mx-auto px-4 md:px-6 lg:px-0 text-center flex flex-col items-center mt-16">
                    <div className="flex flex-wrap justify-center items-center gap-4 mb-8">
                        <span className="px-4 py-1.5 bg-[#CBB49A] text-white text-xs sm:text-sm font-semibold rounded-full uppercase tracking-wider">Manufacturing</span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">6 min read</span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">December 4, 2026</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight max-w-5xl drop-shadow-lg mb-6 tracking-tight">
                        Low MOQ Clothing Manufacturers: The Best Choice for Emerging Fashion Brands
                    </h1>
                    <p className="text-lg sm:text-xl lg:text-2xl text-gray-200 font-medium max-w-3xl drop-shadow-md leading-relaxed">
                        A small minimum only helps once you know what it counts, what it costs and when to outgrow it.
                    </p>
                </div>
            </section>

            {/* Body */}
            <section className="py-16 sm:py-20 lg:py-24 bg-white">
                <div className="min-w-[80%] lg:max-w-[80%] mx-auto px-4 md:px-6 lg:px-0">

                    <div className="mb-12 p-4 bg-[#F8F7F4] rounded-xl flex items-center justify-between">
                        <div className="flex flex-wrap items-center gap-4">
                            <button onClick={handleLike} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white text-gray-600 hover:bg-[#CBB49A] hover:text-white border border-gray-200 text-sm font-medium transition-all duration-300">
                                <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
                                {likeCount} {likeCount === 1 ? "Like" : "Likes"}
                            </button>
                            <button onClick={handleComment} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white text-gray-600 hover:bg-gray-50 border border-gray-200 text-sm font-medium transition-all duration-300">
                                <MessageCircle className="w-4 h-4" />
                                {commentCount} {commentCount === 1 ? "Comment" : "Comments"}
                            </button>
                            <button onClick={handleShare} className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#CBB49A] text-white hover:bg-[#b7a078] text-sm font-medium transition-all duration-300">
                                <Share2 className="w-4 h-4" />
                                Share
                            </button>
                        </div>
                    </div>

                    <div className="bg-[#F8F7F4] rounded-2xl p-6 mb-10 border border-gray-100 flex items-center gap-4">
                        <div className="w-10 h-10 bg-[#CBB49A] rounded-full flex items-center justify-center flex-shrink-0">
                            <User className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-[#2D2A2E]">Krazy Kreators Team <span className="text-[#666666] font-normal">· Production &amp; Sourcing</span></p>
                            <p className="text-sm text-[#666666]">Covers sampling, sourcing and production planning for US clothing founders · December 4, 2026</p>
                        </div>
                    </div>
                    <div className="border-l-4 border-[#CBB49A] bg-[#F8F7F4] p-5 sm:p-6 rounded-r-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">TL;DR</p>
                        <ul className="space-y-1.5 text-[#2D2A2E] text-base sm:text-lg leading-snug">
                            <li>• Ask whether a minimum is per order, style or colour.</li>
                            <li>• Small runs cost more per piece but risk less cash.</li>
                            <li>• Scale the styles that sell, one step at a time.</li>
                        </ul>
                    </div>

                    <div className="lg:hidden mb-10 -mx-4 px-4 overflow-x-auto">
                        <div className="flex gap-2 min-w-max pb-2">
                            {TOC.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => scrollToId(t.id)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border transition-colors ${activeSection === t.id ? "bg-[#CBB49A] text-white border-[#CBB49A]" : "bg-white text-[#4A484A] border-gray-200"}`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">

                        <aside ref={asideRef} className="hidden lg:block relative">
                            <div
                                ref={tocBoxRef}
                                style={
                                    railState === "pinned"
                                        ? { position: "fixed", top: 112, left: tocGeometry.left, width: tocGeometry.width, zIndex: 20, maxHeight: "calc(100vh - 132px)", overflowY: "auto" }
                                        : railState === "below"
                                            ? { position: "absolute", bottom: 0, left: 0, width: "100%" }
                                            : undefined
                                }
                            >
                                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-4">On this page</p>
                                <ul className="space-y-3">
                                    {TOC.map((t) => (
                                        <li key={t.id}>
                                            <button
                                                onClick={() => scrollToId(t.id)}
                                                className={`text-left text-sm leading-snug transition-colors ${activeSection === t.id ? "text-[#2D2A2E] font-semibold border-l-2 border-[#CBB49A] pl-3" : "text-[#666666] hover:text-[#2D2A2E] pl-3 border-l-2 border-transparent"}`}
                                            >
                                                {t.label}
                                            </button>
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-10">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-4">You might also like</p>
                                    <div className="space-y-4">
                                        <Link href="/blogs/no-moq-clothing-manufacturers" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                            <p className="text-[11px] font-medium text-[#666666] mb-1">Manufacturing</p>
                                            <p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">No MOQ manufacturers: what you really pay</p>
                                        </Link>
                                        <Link href="/blogs/custom-clothing-manufacturing-cost" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                            <p className="text-[11px] font-medium text-[#666666] mb-1">Manufacturing</p>
                                            <p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">Manufacturing cost at every MOQ tier</p>
                                        </Link>
                                        <Link href="/blogs/how-to-start-a-clothing-brand-2026" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                            <p className="text-[11px] font-medium text-[#666666] mb-1">Business</p>
                                            <p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">How to start a clothing brand</p>
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            {railState === "pinned" && <div aria-hidden style={{ height: tocNaturalHeight }} />}
                        </aside>

                        <article ref={articleRef} className="prose prose-lg max-w-none text-[#4A484A]">

                            <p className="text-lg lg:text-xl text-[#2D2A2E] leading-snug mb-5 font-medium">A new label with three designs and no sales history has to guess how many pieces people will buy. Low MOQ clothing manufacturers make that guess cheaper to get wrong.</p>

                            <p className="mb-4 text-base lg:text-lg leading-snug">A smaller run ties up less cash, leaves less unsold stock and lets you see what sells before you commit to more. For many emerging brands that makes it the best place to start.</p>

                            <p className="mb-8 text-base lg:text-lg leading-snug">It has a price, though. Each garment usually costs more, fabric choice is narrower and not every factory that advertises a low minimum means the same thing by it.</p>

                            <section id="meaning" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    What Does Low MOQ Mean in Clothing Manufacturing?
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">MOQ stands for minimum order quantity, the smallest run a factory will accept. There is no official line where “low” begins, and the figure can change with the style, colour, fabric and production method.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">What matters most is what the number counts. Take a first collection of three styles, each in two colours, and a factory that says its minimum is 300.</p>
                                <figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
                                    <p className="text-lg font-bold text-[#2D2A2E] mb-4">What a “300 minimum” can mean: 3 styles in 2 colours</p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[520px] text-left border-collapse text-sm text-[#2D2A2E] leading-snug">
                                            <thead>
                                                <tr><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">How the minimum is set</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">What it covers</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">Smallest total order</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Total order</td><td className="py-3 pr-3 align-top">All styles and colours together</td><td className="py-3 pr-3 align-top">300 pieces</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Per style</td><td className="py-3 pr-3 align-top">Each of the 3 styles</td><td className="py-3 pr-3 align-top">900 pieces</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Per colour of each style</td><td className="py-3 pr-3 align-top">Each of the 6 style and colour pairs</td><td className="py-3 pr-3 align-top">1,800 pieces</td></tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    <figcaption className="mt-3 text-sm text-[#666666] leading-snug">A worked illustration. Ask every factory which row it means.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Factories set minimums because some work costs the same for 50 pieces as for 500: making the pattern, planning the cutting, setting up the line and ordering materials. Fabric mills, dye houses and trim suppliers often have minimums of their own, and these get passed on to you.</p>
                            </section>

                            <section id="why" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Why Emerging Fashion Brands Choose Low MOQ Production
                                </h2>
                                <figure className="not-prose my-8">
                                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
                                        <Image src={SECTION1_IMAGE} alt="A single small roll of olive twill on a wooden trolley in the aisle of a storeroom stacked with large fabric rolls." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
                                    </div>
                                    <figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">A first run rarely needs a warehouse of cloth.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The first reason is cash. Money that is not sitting in boxes of stock can pay for photography, marketing or a quick reorder of the style that worked.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The second is information. A short run shows how customers respond to a design, a fit or a colour, using orders and returns instead of opinions.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">It also keeps a first collection or a limited release manageable. There is less to store, check and ship, and a weak style is a small problem.</p>
                            </section>

                            <section id="compare" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Low MOQ vs. High MOQ Manufacturing
                                </h2>
                                <figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
                                    <p className="text-lg font-bold text-[#2D2A2E] mb-4">How the two usually differ</p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[520px] text-left border-collapse text-sm text-[#2D2A2E] leading-snug">
                                            <thead>
                                                <tr><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]"></th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">Low MOQ</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">High MOQ</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Order quantity</td><td className="py-3 pr-3 align-top">Smaller runs</td><td className="py-3 pr-3 align-top">Large runs</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Cost per garment</td><td className="py-3 pr-3 align-top">Usually higher</td><td className="py-3 pr-3 align-top">Usually lower</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Flexibility</td><td className="py-3 pr-3 align-top">Easier to change between runs</td><td className="py-3 pr-3 align-top">Changes are costly once materials are bought</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Unsold stock risk</td><td className="py-3 pr-3 align-top">Limited</td><td className="py-3 pr-3 align-top">Larger if the forecast is wrong</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Planning</td><td className="py-3 pr-3 align-top">Shorter commitments, more frequent orders</td><td className="py-3 pr-3 align-top">Longer commitments, booked further ahead</td></tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    <figcaption className="mt-3 text-sm text-[#666666] leading-snug">General tendencies. Individual factory quotes will vary.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Unit cost falls with volume mainly because setup costs are shared across more pieces. Suppose setup costs $600 and each shirt then costs $9 to make. At 100 shirts that is $15 each, or $1,500 in total. At 500 it is $10.20 each, or $5,100.</p>
                                <UnitCostGraphic />
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The bigger order is only the better deal if you sell it. You would need to sell 340 of the 500 shirts before your spend per shirt sold drops to the $15 of the small run.</p>
                                <blockquote className="border-l-4 border-[#CBB49A] pl-5 my-7 text-xl lg:text-2xl font-serif italic text-[#2D2A2E] leading-snug">&ldquo;A cheaper shirt that stays in the box is not cheaper.&rdquo;</blockquote>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">If demand is unproven, lean small. If a style has already sold out more than once and you can forecast it, a larger run often makes sense. We compare the two models in <Link href="/blogs/small-batch-vs-mass-production-zero-moq-fashion" className="underline text-[#CBB49A] hover:text-[#b7a078]">small batch versus mass production</Link>.</p>
                            </section>

                            <section id="products" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    What Products Can Be Made with Low MOQ?
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">T-shirts, sweatshirts, simple dresses, shirts and relaxed trousers are often good candidates, especially in fabric a supplier already holds. It always depends on the factory.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Difficulty rises with custom-dyed colours, all-over prints, branded hardware and complex construction such as tailoring, swimwear, structured outerwear or technical activewear. Each can bring its own minimum, extra sampling or a specialist supplier.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">So confirm feasibility design by design. A factory that can make 100 of your hoodie may not be able to make 100 of your lined jacket.</p>
                            </section>

                            <section id="evaluate" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    How to Evaluate a Low MOQ Clothing Manufacturer
                                </h2>
                                <figure className="not-prose my-8">
                                    <div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-md mx-auto">
                                        <Image src={MACRO_IMAGE} alt="Close-up of dark buttons and tonal topstitching on the front of a rust canvas jacket." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
                                    </div>
                                    <figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Judge the sample up close, then after washing.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Start with specialisation. Ask to see garments close to yours, then pay for a sample and judge its stitching, measurements, fabric and finish.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Notice how they communicate before you pay a deposit. Clear answers and honest “we can’t do that” replies are good signs. Check that they have capacity in your delivery window and room to take a reorder.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Get the minimum rules, sampling fees and lead times in writing. Ask who inspects quality and at which stages, what counts as a defect, who pays to fix one and how many revisions are included.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Choosing badly costs more than a high unit price, as we set out in <Link href="/blogs/the-real-cost-of-wrong-clothing-manufacturer" className="underline text-[#CBB49A] hover:text-[#b7a078]">the real cost of the wrong manufacturer</Link>.</p>
                            </section>

                            <section id="questions" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Questions to Ask Before Placing Your First Order
                                </h2>
                                <ol className="list-decimal pl-6 space-y-2 mb-4 text-base lg:text-lg leading-snug text-[#4A484A]">
                                    <li>What is the MOQ per style, colour and size?</li>
                                    <li>Are stock fabrics and trims available for smaller orders?</li>
                                    <li>What are the sample, production and delivery timelines?</li>
                                    <li>What costs may change if the order quantity changes?</li>
                                </ol>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Ask for quotes at two or three quantities. The gap between them tells you what flexibility is costing.</p>
                            </section>

                            {/* Mid-article soft CTA */}
                            <div className="my-10 p-6 rounded-3xl bg-gradient-to-br from-[#F8F7F4] to-white border border-[#CBB49A]/40 shadow-md">
                                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">Before you request quotes</p>
                                <h4 className="text-2xl font-extrabold text-[#2D2A2E] mb-2">Not sure your design suits a small run?</h4>
                                <p className="text-[#4A484A] leading-snug mb-4">Send us your sketch or reference garment and ask which parts could raise the minimum.</p>
                                <button onClick={() => setContactOpen(true)} className="px-6 py-3 bg-[#CBB49A] text-white font-semibold rounded-full hover:bg-[#b7a078] transition-colors inline-flex items-center gap-2">
                                    Ask for a feasibility check
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>

                            <section id="costs" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    How to Keep Low MOQ Production Cost-Effective
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Keep the range tight. Two styles in two colours give each one more volume than six styles scattered across the same budget.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Use available fabrics and standard trims where they suit the design. Save custom work for the detail customers will actually notice.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Settle your <Link href="/blogs/what-is-a-tech-pack" className="underline text-[#CBB49A] hover:text-[#b7a078]">tech pack</Link> (the garment’s written build instructions) before sampling, and freeze changes before production.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Set size ratios from evidence: pre-orders, past sales or fit sessions with real buyers. An even split across sizes is usually just a guess.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">For a fuller breakdown, see <Link href="/blogs/custom-clothing-manufacturing-cost" className="underline text-[#CBB49A] hover:text-[#b7a078]">what custom manufacturing costs at each order size</Link>.</p>
                            </section>

                            <section id="challenges" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Common Low MOQ Manufacturing Challenges
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Expect higher unit costs and a shorter fabric menu. Small orders may also wait behind larger ones when a factory is busy.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Specialised materials take longer to source, and a mill may not sell the quantity you need. Have a backup fabric approved early.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Say plainly what you can order, what you hope to reorder and when you need delivery. A factory that knows this can tell you early what won’t work.</p>
                            </section>

                            <section id="scale" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    When Should Your Brand Move to Larger Production Runs?
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Look for several signals together: strong sell-through (the share of stock sold in a set period), repeat orders for the same style, steady customer feedback and forecasts that have been close to reality.</p>
                                <figure className="not-prose my-8">
                                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
                                        <Image src={CLOSING_IMAGE} alt="Three finished sweatshirts in rust, olive and oatmeal hanging on wall pegs beside an empty chair in evening light." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
                                    </div>
                                    <figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Scale the styles that have earned it.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Then grow in steps. Raise the quantity on proven styles only, approve a fresh sample if the fabric or factory changes, and check the cash you will need before the stock sells.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Which of your styles would you be comfortable reordering at double the quantity today, and what makes you sure?</p>
                            </section>

                            {/* FAQs */}
                            <section id="faqs" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Frequently Asked Questions
                                </h2>
                                <div className="space-y-7">
                                    {FAQS.map((f) => (
                                        <div key={f.q}>
                                            <h3 className="text-xl font-bold text-[#2D2A2E] mb-2">{f.q}</h3>
                                            <p className="text-base lg:text-lg leading-snug text-[#4A484A]">{f.a}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* About Krazy Kreators */}
                            <div className="not-prose mt-12 mb-4 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-6">
                                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">About Krazy Kreators</p>
                                <p className="text-[#4A484A] leading-snug">
                                    Krazy Kreators is the end-to-end brand-building partner for US clothing founders &mdash; <Link href="/design-services" className="underline text-[#CBB49A] hover:text-[#b7a078]">design</Link>, sampling, <Link href="/manufacturing-services" className="underline text-[#CBB49A] hover:text-[#b7a078]">fabric sourcing and retail-grade production</Link>, and packaging, <Link href="/end-to-end-services" className="underline text-[#CBB49A] hover:text-[#b7a078]">under one roof</Link>, from first sketch to shelf. krazykreators.com
                                </p>
                            </div>

                            {/* End-of-post CTA pair */}
                            <div className="grid sm:grid-cols-2 gap-6 mt-12 mb-16" ref={endOfArticleRef}>
                                <Link href="/blogs/no-moq-clothing-manufacturers" className="group block p-7 rounded-2xl bg-[#F8F7F4] border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Read next</p>
                                    <h4 className="text-xl font-bold text-[#2D2A2E] mb-2 group-hover:underline">No MOQ Clothing Manufacturers: What You Really Pay</h4>
                                    <p className="text-[#666666] leading-relaxed mb-4">What happens to the price when the minimum disappears.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Read the article <ArrowRight className="w-4 h-4" /></span>
                                </Link>
                                <button onClick={() => setContactOpen(true)} className="group block text-left p-7 rounded-2xl bg-[#2D2A2E] text-white hover:bg-[#1f1d20] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Talk to us</p>
                                    <h4 className="text-xl font-bold mb-2 group-hover:underline">Is your product suited to a small run?</h4>
                                    <p className="text-gray-300 leading-relaxed mb-4">Share your product type, estimated quantity and customisation needs with the Krazy Kreators team to check production suitability.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Check your product <ArrowRight className="w-4 h-4" /></span>
                                </button>
                            </div>

                            {/* Related: 3 curated cards */}
                            <div className="mt-20 mb-16">
                                <h3 className="text-2xl font-extrabold text-[#2D2A2E] mb-8">Read next</h3>
                                <div className="grid sm:grid-cols-3 gap-6">
                                    {[
                                        { href: "/blogs/no-moq-clothing-manufacturers", title: "No MOQ Clothing Manufacturers", dek: "What you really pay when the minimum goes." },
                                        { href: "/blogs/what-is-a-tech-pack", title: "What Is a Tech Pack?", dek: "The document your factory builds from." },
                                        { href: "/blogs/clothing-production-timeline", title: "The Clothing Production Timeline", dek: "Where the weeks go between sketch and delivery." },
                                    ].map((card) => (
                                        <Link key={card.href} href={card.href} className="group block rounded-2xl border border-gray-100 overflow-hidden hover:border-[#CBB49A] transition-colors">
                                            <div className="relative aspect-[16/9] bg-[#F8F7F4]">
                                                <Image src={CARD_IMAGES[card.href]} alt="" fill sizes="(max-width: 640px) 100vw, 20rem" className="object-cover" />
                                            </div>
                                            <div className="p-6">
                                                <h4 className="text-lg font-bold text-[#2D2A2E] leading-snug mb-2 group-hover:underline">{card.title}</h4>
                                                <p className="text-sm text-[#666666] leading-relaxed">{card.dek}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>

                            {/* Comments */}
                            <div className="mt-16 pt-12 border-t border-gray-200">
                                <div className="flex items-center gap-3 mb-6">
                                    <MessageSquare className="w-6 h-6 text-[#CBB49A]" />
                                    <h3 className="text-2xl font-bold text-[#2D2A2E]">Comments</h3>
                                </div>

                                <div className="space-y-6 mt-8" data-comments-section>
                                    <form onSubmit={handleSubmitComment} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                                        <h4 className="text-lg font-semibold text-[#2D2A2E] mb-4">Leave a Comment</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                            <input
                                                type="text"
                                                name="name"
                                                value={newComment.name}
                                                onChange={handleInputChange}
                                                placeholder="Your Name"
                                                className="w-full px-4 py-3 rounded-lg bg-[#F8F7F4] border-none focus:ring-1 focus:ring-[#CBB49A] outline-none transition-all"
                                            />
                                            <input
                                                type="email"
                                                name="email"
                                                value={newComment.email}
                                                onChange={handleInputChange}
                                                placeholder="Your Email"
                                                className="w-full px-4 py-3 rounded-lg bg-[#F8F7F4] border-none focus:ring-1 focus:ring-[#CBB49A] outline-none transition-all"
                                            />
                                        </div>
                                        <textarea
                                            name="comment"
                                            value={newComment.comment}
                                            onChange={handleInputChange}
                                            placeholder="Share your thoughts..."
                                            rows={4}
                                            className="w-full px-4 py-3 rounded-lg bg-[#F8F7F4] border-none focus:ring-1 focus:ring-[#CBB49A] outline-none transition-all mb-4 resize-none"
                                        />
                                        <div className="flex items-center justify-between">
                                            {showSuccessMessage && (
                                                <span className="text-green-600 text-sm font-medium animate-fade-in">
                                                    Comment posted successfully!
                                                </span>
                                            )}
                                            <button
                                                type="submit"
                                                disabled={isSubmitting}
                                                className="ml-auto px-6 py-2.5 bg-[#CBB49A] text-white font-medium rounded-full hover:bg-[#b7a078] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                                            >
                                                {isSubmitting ? (
                                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                ) : (
                                                    <>
                                                        Post Comment
                                                        <ArrowRight className="w-4 h-4" />
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </form>

                                    {comments.length > 0 ? (
                                        <>
                                            {(showAllComments ? comments : comments.slice(0, 3)).map((comment) => (
                                                <div key={comment.id} id={`comment-${comment.id}`} className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300">
                                                    <div className="flex items-start gap-3 sm:gap-4">
                                                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#CBB49A] rounded-full flex items-center justify-center text-white font-semibold text-base sm:text-lg flex-shrink-0">
                                                            {comment.avatar}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="hidden sm:flex items-center gap-3 mb-3">
                                                                <h5 className="font-semibold text-[#2D2A2E] text-lg">{comment.name}</h5>
                                                                <span className="text-sm text-[#666666]">•</span>
                                                                <span className="text-sm text-[#666666]">{comment.date}</span>
                                                            </div>
                                                            <div className="bg-[#F8F7F4] rounded-lg p-3 sm:p-4">
                                                                <p className="text-[#2D2A2E] leading-relaxed text-sm sm:text-base break-words mb-3">
                                                                    {comment.comment}
                                                                </p>
                                                                <div className="flex items-center justify-between">
                                                                    <button
                                                                        onClick={() => handleCommentLike(comment.id)}
                                                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${likedComments.has(comment.id)
                                                                            ? "bg-[#CBB49A]/10 text-[#CBB49A]"
                                                                            : "bg-gray-100 text-gray-600 hover:bg-[#CBB49A]/10 hover:text-[#CBB49A]"
                                                                            }`}
                                                                    >
                                                                        <Heart className={`w-3 h-3 ${likedComments.has(comment.id) ? "fill-[#CBB49A]" : ""}`} />
                                                                        {comment.likes} {comment.likes === 1 ? "Like" : "Likes"}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}

                                            {comments.length > 3 && (
                                                <button
                                                    onClick={() => setShowAllComments(!showAllComments)}
                                                    className="w-full py-3 text-center text-[#CBB49A] font-medium hover:bg-[#F8F7F4] rounded-lg transition-colors border border-[#CBB49A]/20"
                                                >
                                                    {showAllComments ? "Show Less Comments" : `Show All ${comments.length} Comments`}
                                                </button>
                                            )}
                                        </>
                                    ) : (
                                        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
                                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <MessageSquare className="w-6 h-6 text-gray-400" />
                                            </div>
                                            <h3 className="text-lg font-medium text-[#2D2A2E] mb-2">No comments yet</h3>
                                            <p className="text-[#666666]">Be the first to share your thoughts!</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                        </article>
                    </div>
                </div>
            </section>

            <Footer />
            <ContactDialog open={contactOpen} onClose={() => setContactOpen(false)} />
            <ToastContainer />

            {showStickyMobileCta && (
                <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#2D2A2E] text-white px-4 py-3 flex items-center justify-between shadow-2xl">
                    <button onClick={() => setContactOpen(true)} className="flex-1 text-left text-sm font-semibold">
                        Planning a small run? Check your product <ArrowRight className="inline w-4 h-4 ml-1" />
                    </button>
                    <button onClick={() => setShowStickyMobileCta(false)} aria-label="Dismiss" className="ml-3 p-1 text-gray-400 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
