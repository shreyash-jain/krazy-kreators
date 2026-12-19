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

const BLOG_ID = "how-to-start-a-clothing-brand-2027";

const HERO_IMAGE = "/blog/how-to-start-a-clothing-brand-2027-hero.jpg";
const SECTION1_IMAGE = "/blog/how-to-start-a-clothing-brand-2027-section1.jpg";
const MACRO_IMAGE = "/blog/how-to-start-a-clothing-brand-2027-macro.jpg";
const CLOSING_IMAGE = "/blog/how-to-start-a-clothing-brand-2027-closing.jpg";

const CARD_IMAGES: Record<string, string> = {
    "/blogs/what-is-a-tech-pack": "/blog/what-is-a-tech-pack-hero.jpg",
    "/blogs/clothing-production-timeline": "/blog/production-timeline-hero.jpg",
    "/blogs/custom-clothing-manufacturing-cost": "/blog/custom-manufacturing-cost-hero.jpg"
};

const TOC = [
    { id: "market", label: "Understand the market" },
    { id: "niche", label: "Choose your niche" },
    { id: "identity", label: "Build a brand identity" },
    { id: "collection", label: "Plan the first collection" },
    { id: "manufacturer", label: "Find a manufacturer" },
    { id: "techpack", label: "Tech packs, sampling, QC" },
    { id: "costs", label: "Costs and retail prices" },
    { id: "channels", label: "Sales channels and launch" },
    { id: "mistakes", label: "Common mistakes" },
    { id: "checklist", label: "2027 launch checklist" },
    { id: "faqs", label: "FAQs" },
];

type BlogClientProps = {
    initialLikeCount: number;
    initialComments: PublicComment[];
};

/* Teaching graphic: break-even on the illustrative 300-unit run */
function BreakEvenGraphic() {
    const rows = [
        { label: "Duty at 26.5%", y: 70, units: 191, note: "191 of 300 sold" },
        { label: "If the 25% proposal applies", y: 150, units: 202, note: "202 of 300 sold" },
    ];
    return (
        <figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6 overflow-x-auto">
            <p className="text-lg font-bold text-[#2D2A2E] mb-4">Shirts you must sell at $55 to get your cash back</p>
            <svg viewBox="0 0 700 220" role="img" aria-label="Two bars out of 300 T-shirts. With 26.5 percent duty, 191 must sell to recover cash. If the proposed 25 percent tariff replaces the 10 percent one, 202 must sell." className="w-full h-auto min-w-[520px]">
                {rows.map((r) => (
                    <g key={r.label} fontFamily="Helvetica, Arial, sans-serif">
                        <text x="0" y={r.y - 12} fontSize="15" fontWeight="700" fill="#2D2A2E">{r.label}</text>
                        <rect x="0" y={r.y} width="690" height="34" rx="6" fill="#E7DFD2" />
                        <rect x="0" y={r.y} width={(r.units / 300) * 690} height="34" rx="6" fill="#8C7355" />
                        <text x="12" y={r.y + 22} fontSize="14" fontWeight="700" fill="#FFFFFF">{r.note}</text>
                    </g>
                ))}
                <text x="690" y="212" textAnchor="end" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Full bar = all 300 shirts</text>
            </svg>
            <figcaption className="mt-3 text-sm text-[#666666] leading-snug">Illustrative figures from the table above. Card fees, returns and customs processing fees are left out, so your real number is higher.</figcaption>
        </figure>
    );
}

export default function StartBrand2027Client({ initialLikeCount, initialComments }: BlogClientProps) {
    const [contactOpen, setContactOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [activeSection, setActiveSection] = useState<string>("market");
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
                    <Image src={HERO_IMAGE} alt="A fashion founder's studio table at golden hour with a dress form wearing an unfinished jacket, fabric bolts and a window behind." fill priority sizes="100vw" className="object-cover opacity-60" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D2A2E] via-[#2D2A2E]/70 to-[#2D2A2E]/40" />
                </div>
                <div className="relative z-10 w-full min-w-[80%] lg:max-w-[80%] mx-auto px-4 md:px-6 lg:px-0 text-center flex flex-col items-center mt-16">
                    <div className="flex flex-wrap justify-center items-center gap-4 mb-8">
                        <span className="px-4 py-1.5 bg-[#CBB49A] text-white text-xs sm:text-sm font-semibold rounded-full uppercase tracking-wider">Business</span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">7 min read</span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">December 4, 2026</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight max-w-5xl drop-shadow-lg mb-6 tracking-tight">
                        How to Start a Clothing Brand in 2027: A Complete Guide for Fashion Entrepreneurs
                    </h1>
                    <p className="text-lg sm:text-xl lg:text-2xl text-gray-200 font-medium max-w-3xl drop-shadow-md leading-relaxed">
                        The decisions to make, in order, and the cash you need to see before you order stock.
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
                            <p className="text-sm font-semibold text-[#2D2A2E]">Krazy Kreators Team <span className="text-[#666666] font-normal">· Growth &amp; Business</span></p>
                            <p className="text-sm text-[#666666]">Covers launch planning and production economics for US clothing founders · December 4, 2026</p>
                        </div>
                    </div>
                    <div className="border-l-4 border-[#CBB49A] bg-[#F8F7F4] p-5 sm:p-6 rounded-r-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">TL;DR</p>
                        <ul className="space-y-1.5 text-[#2D2A2E] text-base sm:text-lg leading-snug">
                            <li>• Pick one customer and test demand before you manufacture.</li>
                            <li>• Start with a few styles, a written spec and an approved sample.</li>
                            <li>• Work out how many pieces must sell to get your cash back.</li>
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
                                        <Link href="/blogs/the-real-cost-of-wrong-clothing-manufacturer" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                            <p className="text-[11px] font-medium text-[#666666] mb-1">Manufacturing</p>
                                            <p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">The real cost of the wrong manufacturer</p>
                                        </Link>
                                        <Link href="/blogs/start-a-loungewear-clothing-brand" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                            <p className="text-[11px] font-medium text-[#666666] mb-1">Business</p>
                                            <p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">Starting a loungewear brand</p>
                                        </Link>
                                        <Link href="/blogs/how-to-start-western-fashion-brand-2026" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                            <p className="text-[11px] font-medium text-[#666666] mb-1">Business</p>
                                            <p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">Starting a western fashion brand</p>
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            {railState === "pinned" && <div aria-hidden style={{ height: tocNaturalHeight }} />}
                        </aside>

                        <article ref={articleRef} className="prose prose-lg max-w-none text-[#4A484A]">

                            <p className="text-lg lg:text-xl text-[#2D2A2E] leading-snug mb-5 font-medium">Anyone learning how to start a clothing brand for 2027 is doing it while import costs are still moving. In late November, US trade officials <a href="https://www.skadden.com/insights/publications/2026/12/ustr-announces-intent-to-impose-overcapacity-tariffs-on-fourteen-countries" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">proposed a tariff of up to 25% on goods from India</a>, and comments stay open into January.</p>

                            <p className="mb-4 text-base lg:text-lg leading-snug">There is still room for a new label. Good designs will not carry it alone, though. You need a clear customer, a product that can be made well, honest costing, a production plan and a way to sell.</p>

                            <p className="mb-8 text-base lg:text-lg leading-snug">This guide takes those in the order you will have to decide them.</p>

                            <section id="market" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Understand the Fashion Market Before You Start
                                </h2>
                                <figure className="not-prose my-8">
                                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
                                        <Image src={SECTION1_IMAGE} alt="A design studio pinboard wall with blank colour cards and fabric lengths beside a rail of sample garments in morning light." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
                                    </div>
                                    <figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Research comes before the first sketch you spend money on.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Pick one customer. Write down how they live, what they already buy, what they pay for it and where they get annoyed.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Then study the brands they use. Read the bad reviews, because that is where the gaps show: a sleeve that rides up, a fabric that pills, sizes that stop too early.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Test demand before you manufacture. Interview ten or twenty likely buyers, run a poll, or sell a very small test batch. A paid pre-order tells you far more than a like.</p>
                            </section>

                            <section id="niche" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Choose Your Clothing Brand Niche
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Streetwear, activewear, basics, occasionwear and premium essentials all work, and all are crowded. If a narrower lane appeals, we have written separately about <Link href="/blogs/start-a-loungewear-clothing-brand" className="underline text-[#CBB49A] hover:text-[#b7a078]">loungewear</Link> and <Link href="/blogs/how-to-start-western-fashion-brand-2026" className="underline text-[#CBB49A] hover:text-[#b7a078]">western wear</Link>.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Choose one thing you will be better at: fit, fabric, function, design, sourcing or values. “Trousers that fit tall women” is a niche. “Quality clothing for everyone” is not, and trying to serve everyone at launch spreads a small budget very thin.</p>
                            </section>

                            <section id="identity" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Build a Memorable Brand Identity
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Settle the name, positioning, story, look and tone of voice together. Search for existing trademarks before you print anything; filing your own in the US <a href="https://www.uspto.gov/trademarks/fees-payment-information/summary-2025-trademark-fee-changes" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">starts at $350 per class</a>.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Labels and packaging are part of the identity, and some of it is law. Most clothing sold in the US needs a label showing <a href="https://www.ftc.gov/business-guidance/resources/threading-your-way-through-labeling-requirements-under-textile-wool-acts" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">fiber content, country of origin and the responsible business</a>, plus <a href="https://www.ftc.gov/business-guidance/resources/clothes-captioning-complying-care-labeling-rule" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">care instructions</a>.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Keep it all in line with your price. A $120 jacket in a flimsy mailer feels wrong.</p>
                            </section>

                            <section id="collection" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Plan Your First Clothing Collection
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Start with a capsule: a few styles that can be worn together. Three styles in two colours is already six things to sample, stock and photograph.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Let customer demand choose the silhouettes, colours, size range and fabrics. For each style, collect reference garments, target measurements and a written product specification before you contact a factory.</p>
                            </section>

                            <section id="manufacturer" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Find the Right Clothing Manufacturer
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Look for a factory that already makes your kind of garment. A great denim unit may be a poor choice for swimwear.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Ask every candidate the same questions, then ask for references or examples of similar work:</p>
                                <ul className="list-disc pl-6 space-y-2 mb-4 text-base lg:text-lg leading-snug text-[#4A484A]">
                                    <li>What does a sample cost, and how many rounds are normal?</li>
                                    <li>What is the minimum order quantity (MOQ, the smallest run accepted) per style and per colour?</li>
                                    <li>What are the lead times for sampling and bulk?</li>
                                    <li>Who checks quality, and at which stages?</li>
                                    <li>Who is my contact, and how quickly do they reply?</li>
                                </ul>
                            </section>

                            <section id="techpack" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Understand Tech Packs, Sampling and Quality Control
                                </h2>
                                <figure className="not-prose my-8">
                                    <div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-md mx-auto">
                                        <Image src={MACRO_IMAGE} alt="Close-up of a garment seam and topstitching on natural twill with a plain yellow tape lying behind it." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
                                    </div>
                                    <figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Write the tolerance down before the first sample arrives.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">A <Link href="/blogs/what-is-a-tech-pack" className="underline text-[#CBB49A] hover:text-[#b7a078]">tech pack</Link> is the instruction document for a garment. It holds flat sketches, measurements by size, tolerances (how far off is acceptable), fabric, trims, colours, stitching and label placement.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The factory makes a sample from it. Try it on real bodies, wash it, note every change in writing and approve a final version before bulk starts.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Your quality standard should cover measurements, stitching, trims, colour and finishing. Keep the approved sample. It settles arguments.</p>
                            </section>

                            {/* Mid-article soft CTA */}
                            <div className="my-10 p-6 rounded-3xl bg-gradient-to-br from-[#F8F7F4] to-white border border-[#CBB49A]/40 shadow-md">
                                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">Before you request quotes</p>
                                <h4 className="text-2xl font-extrabold text-[#2D2A2E] mb-2">Not sure your spec is ready for a factory?</h4>
                                <p className="text-[#4A484A] leading-snug mb-4">Send us your sketch, references and target price, and ask what is missing.</p>
                                <button onClick={() => setContactOpen(true)} className="px-6 py-3 bg-[#CBB49A] text-white font-semibold rounded-full hover:bg-[#b7a078] transition-colors inline-flex items-center gap-2">
                                    Ask for a spec check
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>

                            <section id="costs" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Calculate Costs and Set Retail Prices
                                </h2>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Count fabric, trims, labour, sampling, packaging, freight, duties and marketing. Here is a made-up example for 300 cotton T-shirts from India. Swap in your own quotes.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The duty line uses the <a href="https://hts.usitc.gov/search?query=61091000" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">16.5% standard rate on cotton T-shirts</a> plus the <a href="https://ustr.gov/about/policy-offices/press-office/press-releases/2026/july/ustr-takes-action-forced-labor-section-301-investigations" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">10% added in July 2026</a>. The proposed rate of up to 25% would absorb that 10%, and it is not in force. Confirm the duty on your garment code the week you get a quote.</p>
                                <figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
                                    <p className="text-lg font-bold text-[#2D2A2E] mb-4">Illustrative first run: 300 T-shirts</p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[520px] text-left border-collapse text-sm text-[#2D2A2E] leading-snug">
                                            <thead>
                                                <tr><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">Cost</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">Per shirt</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">Whole run</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Factory price</td><td className="py-3 pr-3 align-top">$12.00</td><td className="py-3 pr-3 align-top">$3,600</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Duty at 26.5%</td><td className="py-3 pr-3 align-top">$3.18</td><td className="py-3 pr-3 align-top">$954</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Freight</td><td className="py-3 pr-3 align-top">$2.00</td><td className="py-3 pr-3 align-top">$600</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Labels and packaging</td><td className="py-3 pr-3 align-top">$1.20</td><td className="py-3 pr-3 align-top">$360</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Samples</td><td className="py-3 pr-3 align-top"></td><td className="py-3 pr-3 align-top">$900</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Photography</td><td className="py-3 pr-3 align-top"></td><td className="py-3 pr-3 align-top">$700</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Launch marketing</td><td className="py-3 pr-3 align-top"></td><td className="py-3 pr-3 align-top">$2,000</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Contingency, 15%</td><td className="py-3 pr-3 align-top"></td><td className="py-3 pr-3 align-top">$1,367</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Total cash needed</td><td className="py-3 pr-3 align-top"></td><td className="py-3 pr-3 align-top">$10,481</td></tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    <figcaption className="mt-3 text-sm text-[#666666] leading-snug">Only the duty rate is a real figure. Every price is an assumption for the arithmetic.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">At a $55 retail price, gross margin (what is left after the $18.38 landed cost of a shirt) is about 67%. That looks healthy, but you still have to sell nearly two thirds of the run before you have your cash back.</p>
                                <BreakEvenGraphic />
                                <blockquote className="border-l-4 border-[#CBB49A] pl-5 my-7 text-xl lg:text-2xl font-serif italic text-[#2D2A2E] leading-snug">&ldquo;Margin is worked out per shirt. Cash is spent on all 300.&rdquo;</blockquote>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Planning to ship single orders from overseas? The US has <a href="https://www.federalregister.gov/documents/2026/06/24/2026-12670/indefinite-suspension-of-the-de-minimis-exemption-for-merchandise-arriving-through-all-modes-other" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">suspended duty-free entry for parcels of $800 or less</a>, so cost the duty into every one.</p>
                            </section>

                            <section id="channels" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Choose Your Sales Channels and Launch Strategy
                                </h2>
                                <figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
                                    <p className="text-lg font-bold text-[#2D2A2E] mb-4">Where a new label can sell</p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[520px] text-left border-collapse text-sm text-[#2D2A2E] leading-snug">
                                            <thead>
                                                <tr><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">Channel</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">What you get</th><th className="py-2 pr-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C7355]">What it costs you</th></tr>
                                            </thead>
                                            <tbody>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Your own online store</td><td className="py-3 pr-3 align-top">Customer data and full margin</td><td className="py-3 pr-3 align-top">You pay to bring every visitor</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Marketplaces</td><td className="py-3 pr-3 align-top">Shoppers already searching</td><td className="py-3 pr-3 align-top">Commission and little loyalty</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Wholesale</td><td className="py-3 pr-3 align-top">Larger orders and shelf presence</td><td className="py-3 pr-3 align-top">Lower price per piece and slower payment</td></tr>
                                                <tr className="border-t border-gray-200"><td className="py-3 pr-3 align-top font-semibold">Pop-ups</td><td className="py-3 pr-3 align-top">Real fit feedback</td><td className="py-3 pr-3 align-top">Rent, staff and time</td></tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    <figcaption className="mt-3 text-sm text-[#666666] leading-snug">Most new brands are better off doing one of these properly than all four badly.</figcaption>
                                </figure>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Shoot product photos from the approved sample or first bulk pieces. Descriptions should answer fit, fabric, care and returns.</p>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Build an email list or social following while samples are being made, so launch day has someone to talk to.</p>
                            </section>

                            <section id="mistakes" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Common Mistakes New Clothing Brands Should Avoid
                                </h2>
                                <ul className="list-disc pl-6 space-y-2 mb-4 text-base lg:text-lg leading-snug text-[#4A484A]">
                                    <li>Launching too many styles, which splits your budget and your attention.</li>
                                    <li>Over-ordering stock to get a lower unit price.</li>
                                    <li>Skipping fit testing, then paying for it in returns.</li>
                                    <li>Choosing a supplier on price alone, or ordering without written specifications.</li>
                                    <li>Underestimating timelines, cash flow and the cost of winning each customer.</li>
                                </ul>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">We go deeper in <Link href="/blogs/mistakes-new-fashion-brand-founders-make" className="underline text-[#CBB49A] hover:text-[#b7a078]">seven founder mistakes</Link>.</p>
                            </section>

                            <section id="checklist" className="scroll-mt-28 mt-12 mb-12">
                                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">
                                    Your Clothing Brand Launch Checklist for 2027
                                </h2>
                                <figure className="not-prose my-8">
                                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
                                        <Image src={CLOSING_IMAGE} alt="A short rail of finished garments in a calm studio next to unmarked shipping boxes, late afternoon light." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
                                    </div>
                                    <figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">A first run should be small enough to learn from.</figcaption>
                                </figure>
                                <ol className="list-decimal pl-6 space-y-2 mb-4 text-base lg:text-lg leading-snug text-[#4A484A]">
                                    <li>Define one customer and one niche.</li>
                                    <li>Validate demand with real people, ideally with money.</li>
                                    <li>Check the name, then set up identity and labels.</li>
                                    <li>Plan a capsule and write the tech packs.</li>
                                    <li>Compare manufacturers and approve samples.</li>
                                    <li>Cost the run, set prices and hold a contingency.</li>
                                    <li>Prepare photos, listings and your audience.</li>
                                    <li>Confirm quantities, dates and quality standards in writing, then place the first order.</li>
                                </ol>
                                <p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Scale only after the first run shows what sells. If you could place just one test order this spring, which style would you bet on, and why?</p>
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
                                <Link href="/blogs/how-to-start-a-clothing-brand-2026" className="group block p-7 rounded-2xl bg-[#F8F7F4] border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Read next</p>
                                    <h4 className="text-xl font-bold text-[#2D2A2E] mb-2 group-hover:underline">How to Start a Clothing Brand: 2026 Guide</h4>
                                    <p className="text-[#666666] leading-relaxed mb-4">The earlier guide, for a second angle on getting started.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Read the guide <ArrowRight className="w-4 h-4" /></span>
                                </Link>
                                <button onClick={() => setContactOpen(true)} className="group block text-left p-7 rounded-2xl bg-[#2D2A2E] text-white hover:bg-[#1f1d20] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Talk to us</p>
                                    <h4 className="text-xl font-bold mb-2 group-hover:underline">Planning your first collection?</h4>
                                    <p className="text-gray-300 leading-relaxed mb-4">Tell the Krazy Kreators manufacturing team about your collection, product category and production requirements.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Discuss your collection <ArrowRight className="w-4 h-4" /></span>
                                </button>
                            </div>

                            {/* Related: 3 curated cards */}
                            <div className="mt-20 mb-16">
                                <h3 className="text-2xl font-extrabold text-[#2D2A2E] mb-8">Read next</h3>
                                <div className="grid sm:grid-cols-3 gap-6">
                                    {[
                                        { href: "/blogs/what-is-a-tech-pack", title: "What Is a Tech Pack?", dek: "The document your factory builds from." },
                                        { href: "/blogs/clothing-production-timeline", title: "The Clothing Production Timeline", dek: "Where the weeks go between sketch and delivery." },
                                        { href: "/blogs/custom-clothing-manufacturing-cost", title: "Custom Clothing Manufacturing Cost", dek: "What moves the price of a garment at each order size." },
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
                        Planning a first collection? Talk to our team <ArrowRight className="inline w-4 h-4 ml-1" />
                    </button>
                    <button onClick={() => setShowStickyMobileCta(false)} aria-label="Dismiss" className="ml-3 p-1 text-gray-400 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
