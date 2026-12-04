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

const BLOG_ID = "private-label-clothing-manufacturing";

const HERO_IMAGE = "/blog/private-label-clothing-manufacturing-hero.jpg";
const SECTION1_IMAGE = "/blog/private-label-clothing-manufacturing-section1.jpg";
const MACRO_IMAGE = "/blog/private-label-clothing-manufacturing-macro.jpg";
const CLOSING_IMAGE = "/blog/private-label-clothing-manufacturing-closing.jpg";

const TOC = [
    { id: "what-is", label: "What is private label?" },
    { id: "process", label: "How the process works" },
    { id: "products", label: "Choosing products" },
    { id: "customisation", label: "Customisation options" },
    { id: "vs-custom", label: "Private label vs. custom" },
    { id: "manufacturer", label: "Selecting a manufacturer" },
    { id: "budget", label: "Budgeting" },
    { id: "brand", label: "Quality and experience" },
    { id: "mistakes", label: "Common mistakes" },
    { id: "faqs", label: "FAQs" },
];

type BlogClientProps = {
    initialLikeCount: number;
    initialComments: PublicComment[];
};

export default function PrivateLabelClient({ initialLikeCount, initialComments }: BlogClientProps) {
    const [contactOpen, setContactOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [activeSection, setActiveSection] = useState<string>("what-is");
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
                    <Image src={HERO_IMAGE} alt="A single unbranded garment on a dress form in a sunlit design studio, with a rail of plain samples softly out of focus behind it." fill priority sizes="100vw" className="object-cover opacity-50" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D2A2E] via-[#2D2A2E]/70 to-[#2D2A2E]/40" />
                </div>
                <div className="relative z-10 w-full min-w-[80%] lg:max-w-[80%] mx-auto px-4 md:px-6 lg:px-0 text-center flex flex-col items-center mt-16">
                    <div className="flex flex-wrap justify-center items-center gap-4 mb-8">
                        <span className="px-4 py-1.5 bg-[#CBB49A] text-white text-xs sm:text-sm font-semibold rounded-full uppercase tracking-wider">
                            Manufacturing
                        </span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">7 min read</span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">December 4, 2026</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold text-white leading-tight max-w-5xl drop-shadow-lg mb-6 tracking-tight">
                        Private Label Clothing Manufacturing: How to Build Your Own Fashion Brand
                    </h1>
                    <p className="text-xl sm:text-2xl lg:text-3xl text-gray-200 font-medium max-w-3xl drop-shadow-md leading-relaxed">
                        You can borrow the factory. The label, the fit and the sign-off are still yours.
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
                            <p className="text-sm text-[#666666]">Covers manufacturing models and production for US clothing founders · December 4, 2026</p>
                        </div>
                    </div>

                    <div className="border-l-4 border-[#CBB49A] bg-[#F8F7F4] p-5 sm:p-6 rounded-r-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">TL;DR</p>
                        <ul className="space-y-1.5 text-[#2D2A2E] text-base sm:text-lg leading-snug">
<li>• <strong>Private label</strong> puts your name on clothing a manufacturing partner makes.</li>
<li>• Customisation runs from a neck label to fabric and fit.</li>
<li>• Sign off a sample and a written spec before bulk.</li>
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
<Link href="/blogs/private-label-vs-custom-clothing-manufacturing" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
<p className="text-[11px] font-medium text-[#666666] mb-1">Manufacturing</p>
<p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">Private label vs custom manufacturing</p>
</Link>
<Link href="/blogs/what-is-a-tech-pack" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
<p className="text-[11px] font-medium text-[#666666] mb-1">Production</p>
<p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">What is a tech pack?</p>
</Link>
<Link href="/blogs/clothing-production-timeline" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
<p className="text-[11px] font-medium text-[#666666] mb-1">Production</p>
<p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">The clothing production timeline</p>
</Link>
</div>
</div>
</div>

{railState === "pinned" && <div aria-hidden style={{ height: tocNaturalHeight }} />}
                        </aside>

                        <article ref={articleRef} className="prose prose-lg max-w-none text-[#4A484A]">

                            {/* Opening */}
<p className="text-lg lg:text-xl text-[#2D2A2E] leading-snug mb-5 font-medium">Private label clothing manufacturing is the shortest honest route to a clothing line with your name inside it. A manufacturing partner makes the garment, you sell it as your brand, and nobody has to build a factory.</p>
<p className="mb-8 text-base lg:text-lg leading-snug">It is not wholesale resale, where another company&rsquo;s brand stays on the product. It is not fully custom cut-and-sew either, where every pattern starts from nothing. It sits between the two, and where exactly is your call.</p>
<section id="what-is" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">What Is Private Label Clothing Manufacturing?</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Private label means a manufacturer produces clothing to be sold under a retailer&rsquo;s or brand owner&rsquo;s name. The starting point is usually a base garment (a style the maker has already developed). You can change as little as the neck label, or as much as the fabric and fit.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">Four terms that get mixed up</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[620px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Model</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Whose design</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Whose name</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">What you can change</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Wholesale</td><td className="py-3 px-3">The supplier&rsquo;s</td><td className="py-3 px-3">The supplier&rsquo;s</td><td className="py-3 px-3">Nothing; you resell</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">White label</td><td className="py-3 px-3">The maker&rsquo;s, sold to many sellers</td><td className="py-3 px-3">Yours</td><td className="py-3 px-3">Labels and packaging</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Private label</td><td className="py-3 px-3">The maker&rsquo;s base, adapted for you</td><td className="py-3 px-3">Yours</td><td className="py-3 px-3">Labels, colour, fabric, trims, some fit</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Custom cut-and-sew</td><td className="py-3 px-3">Yours, from your own pattern</td><td className="py-3 px-3">Yours</td><td className="py-3 px-3">Everything</td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">Suppliers use these words loosely. Ask what you can change, then judge the label they put on it.</figcaption>
</figure>
</section>
<section id="process" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">How the Private Label Manufacturing Process Works</h2>
<figure className="not-prose my-8">
<div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
<Image src={SECTION1_IMAGE} alt="A rail of unbranded sample garments in neutral colours beside a window in a quiet design studio, with two empty chairs and a worktable." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Most private label apparel production starts at a rail like this: pick a base, then decide what changes.</figcaption>
</figure>
<ol className="list-decimal pl-6 space-y-2.5 mb-5 text-base lg:text-lg leading-snug text-[#4A484A]">
<li><strong className="text-[#2D2A2E]">Define the product and the buyer.</strong> One category, one customer, one price you believe they will pay.</li>
<li><strong className="text-[#2D2A2E]">Pick a base or write a brief.</strong> If you are changing shape or construction, put it in a <Link href="/blogs/what-is-a-tech-pack" className="underline text-[#CBB49A] hover:text-[#b7a078]">tech pack</Link> (the garment&rsquo;s written build instructions).</li>
<li><strong className="text-[#2D2A2E]">Confirm the details.</strong> Fabric, colour, branding, size range and finishing, all in writing.</li>
<li><strong className="text-[#2D2A2E]">Sample, approve, produce.</strong> Wear and wash the sample. Sign it off with the specification, and only then start the bulk run.</li>
</ol>
</section>
<section id="products" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Choose the Right Products for Your Brand</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Start narrower than feels comfortable. Three styles that clearly belong together say more about a brand than fifteen that happen to share a logo, and they are far easier to restock.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Weigh each candidate on demand, season, the price your buyer will accept and whether they would buy it twice. A good tee or sweatshirt can reorder all year. A heavy coat gets one window. Then check the garment itself: fabric weight, stretch recovery, seam strength and how it fits across your size range.</p>
</section>
{/* Teaching graphic: customisation ladder */}
<section id="customisation" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Customisation Options for Private Label Apparel</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Custom label apparel can mean a sewn-in neck label and nothing else. It can also mean your own fabric shade, buttons, zips, embroidery and a reworked fit.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6 overflow-x-auto">
<svg viewBox="0 0 960 360" role="img" aria-label="Four steps of private label customisation, each adding development work: one, labels and packaging; two, colour and decoration; three, fabric and trims; four, fit and design changes." className="w-full h-auto min-w-[640px]">
<text x="0" y="24" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">The customisation ladder</text>
<text x="0" y="48" fontFamily="Helvetica, Arial, sans-serif" fontSize="14" fill="#666666">Each step up adds control, sampling work and time</text>
<rect x="0" y="220" width="228" height="130" rx="10" fill="#E8DFD0" />
<text x="16" y="250" fontFamily="Helvetica, Arial, sans-serif" fontSize="22" fontWeight="700" fill="#2D2A2E">1</text>
<text x="16" y="278" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Labels and packaging</text>
<text x="16" y="302" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Neck label, care label,</text>
<text x="16" y="320" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">hangtag, bag or box</text>
<rect x="242" y="172" width="228" height="178" rx="10" fill="#D9C8AE" />
<text x="258" y="202" fontFamily="Helvetica, Arial, sans-serif" fontSize="22" fontWeight="700" fill="#2D2A2E">2</text>
<text x="258" y="230" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Colour and decoration</text>
<text x="258" y="254" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Dyed shades, print,</text>
<text x="258" y="272" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">embroidery</text>
<rect x="484" y="124" width="228" height="226" rx="10" fill="#CBB49A" />
<text x="500" y="154" fontFamily="Helvetica, Arial, sans-serif" fontSize="22" fontWeight="700" fill="#2D2A2E">3</text>
<text x="500" y="182" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Fabric and trims</text>
<text x="500" y="206" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Different cloth,</text>
<text x="500" y="224" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">buttons, zips</text>
<rect x="726" y="76" width="228" height="274" rx="10" fill="#8C7355" />
<text x="742" y="106" fontFamily="Helvetica, Arial, sans-serif" fontSize="22" fontWeight="700" fill="#FFFFFF">4</text>
<text x="742" y="134" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#FFFFFF">Fit and design</text>
<text x="742" y="158" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#FFFFFF">Pattern changes,</text>
<text x="742" y="176" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#FFFFFF">new details</text>
</svg>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">How far up you can go depends on the manufacturer&rsquo;s setup. Ask before you design around step four.</figcaption>
</figure>
<figure className="not-prose my-8">
<div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-md mx-auto">
<Image src={MACRO_IMAGE} alt="Close-up of blank woven label tape, spools of thread, plain buttons and a metal zip on a wooden worktable in soft daylight." fill sizes="(max-width: 672px) 100vw, 28rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Small parts, long lead times. Confirm trims early.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The labels carry legal weight. Under the FTC&rsquo;s textile rules, garments need <a href="https://www.ftc.gov/business-guidance/resources/threading-your-way-through-labeling-requirements-under-textile-wool-acts" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">fiber content, country of origin and a company name or RN</a> (a registration number the FTC issues). A brand name alone does not count unless your company trades under it. If you replace a required label with your own, the new one must carry the required information, and you must keep records of the swap for three years. Care instructions also need <a href="https://www.ftc.gov/business-guidance/resources/clothes-captioning-complying-care-labeling-rule" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">a reasonable basis</a>, meaning evidence they are right.</p>
</section>
<section id="vs-custom" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Private Label vs. Custom Clothing Manufacturing</h2>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">Which problem are you solving?</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[480px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Factor</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Private label</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Custom</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Speed</td><td className="py-3 px-3">Faster</td><td className="py-3 px-3">Slower</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Design control</td><td className="py-3 px-3">Limited by the base</td><td className="py-3 px-3">Full</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Development effort</td><td className="py-3 px-3">Light</td><td className="py-3 px-3">Heavy: patterns and several samples</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Minimums</td><td className="py-3 px-3">Often lower</td><td className="py-3 px-3">Often higher</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Upfront cost</td><td className="py-3 px-3">Lower</td><td className="py-3 px-3">Higher</td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">Typical tendencies, not guarantees. Compare real quotes.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Use a ready-developed base when your edge is the graphic, the styling or the audience. Go custom when the edge is the fit or the fabric, because a base garment anyone can order will not protect it. We work through the numbers in <Link href="/blogs/private-label-vs-custom-clothing-manufacturing" className="underline text-[#CBB49A] hover:text-[#b7a078]">private label vs. custom manufacturing</Link>.</p>
</section>
<div className="my-10 p-6 rounded-3xl bg-gradient-to-br from-[#F8F7F4] to-white border border-[#CBB49A]/40 shadow-md">
<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">Before you sign off a sample</p>
<ul className="text-[#4A484A] leading-snug mb-4 space-y-1.5">
<li>• Measurements for every size, with tolerances</li>
<li>• Fabric composition, weight and approved colour</li>
<li>• Label wording, placement and packaging</li>
<li>• What counts as a defect, and who pays for it</li>
</ul>
<button onClick={() => setContactOpen(true)} className="px-6 py-3 bg-[#CBB49A] text-white font-semibold rounded-full hover:bg-[#b7a078] transition-colors inline-flex items-center gap-2">Ask us about your spec sheet <ArrowRight className="w-4 h-4" /></button>
</div>
<section id="manufacturer" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">How to Select a Private Label Clothing Manufacturer</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Private label clothing manufacturers are not interchangeable. A strong knitwear house may be a poor choice for denim, so ask for work in your category.</p>
<ul className="list-none space-y-2.5 mb-5 text-base lg:text-lg leading-snug text-[#4A484A]">
<li><strong className="text-[#2D2A2E]">Samples.</strong> Judge stitching, measurements and the wash result against the spec.</li>
<li><strong className="text-[#2D2A2E]">Consistency.</strong> Ask how they check size and shade across a run, and between runs.</li>
<li><strong className="text-[#2D2A2E]">Communication.</strong> Slow, vague replies before the deposit rarely improve after it.</li>
<li><strong className="text-[#2D2A2E]">Terms.</strong> Get the minimum order per style and colour, unit pricing, timeline, payment schedule and inspection steps in writing.</li>
</ul>
</section>
<section id="budget" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Budgeting for a Private Label Clothing Line</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The unit price is only the first line. Budget for all of these before you start a private label clothing brand:</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">What goes in the budget</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[440px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Cost line</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">What moves it</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Product</td><td className="py-3 px-3">Fabric, construction, order volume</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Branding</td><td className="py-3 px-3">Labels, hangtags, decoration</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Sampling</td><td className="py-3 px-3">Number of changes and rounds</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Packaging</td><td className="py-3 px-3">Material, print, quantity</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Shipping and import duty</td><td className="py-3 px-3">Method, weight, country of origin</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Marketing</td><td className="py-3 px-3">Photography, ads, launch content</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Trademark</td><td className="py-3 px-3">USPTO base filing is <a href="https://www.uspto.gov/trademarks/trademark-fee-information" target="_blank" rel="noopener noreferrer" className="underline">$350 per class</a></td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">More customisation usually raises the price. More volume usually lowers the cost per piece.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Then hold money back for the second order. A style that sells out while your cash is still in slow stock is a painful kind of success. Our <Link href="/blogs/custom-clothing-manufacturing-cost" className="underline text-[#CBB49A] hover:text-[#b7a078]">manufacturing cost breakdown</Link> shows how volume changes the math.</p>
</section>
<section id="brand" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Build a Brand Around Product Quality and Customer Experience</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Other sellers may be working from a similar base. What customers remember is whether a medium fits like the last medium, whether the product page told the truth and whether the colour survived the wash.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Publish real measurements. Photograph the garment in clear light, front, back and close up. Put care information where shoppers can find it. Then log every return reason and review, and turn the repeat complaints into changes on the next run&rsquo;s spec.</p>
</section>
<section id="mistakes" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Common Mistakes to Avoid</h2>
<div className="not-prose my-6 rounded-2xl border-l-4 border-[#8C7355] bg-[#F3F0EA] p-5">
<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#8C7355] mb-2">Four that get expensive</p>
<ul className="space-y-1.5 text-sm lg:text-base text-[#4A484A] leading-snug">
<li>• Assuming a ready-made base means no product development or quality oversight.</li>
<li>• Treating labels as decoration and missing the required information.</li>
<li>• Skipping a trademark search, or printing artwork you have no rights to.</li>
<li>• Approving production without a signed-off sample and written specification.</li>
</ul>
</div>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Fit drift is the quiet one. Keep the approved sample, and measure bulk pieces against it when they arrive.</p>
<figure className="not-prose my-8">
<div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
<Image src={CLOSING_IMAGE} alt="A plain navy sweatshirt laid flat under a brass lamp on an inspection table, with stacks of folded garments in the shadow behind." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">The approved sample is the reference every bulk piece answers to.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Private label will not make an ordinary product distinctive on its own. It does let you learn what your buyers want before you pay to develop from scratch. Which part of your first product would a customer notice if you got it wrong?</p>
</section>
{/* FAQs */}
<section id="faqs" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Frequently Asked Questions</h2>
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
                                <Link href="/blogs/private-label-vs-custom-clothing-manufacturing" className="group block p-7 rounded-2xl bg-[#F8F7F4] border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Read next</p>
                                    <h4 className="text-xl font-bold text-[#2D2A2E] mb-2 group-hover:underline">Private Label vs Custom Clothing Manufacturing</h4>
                                    <p className="text-[#666666] leading-relaxed mb-4">Two quotes for the same tee, and what each one is really selling.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Read the comparison <ArrowRight className="w-4 h-4" /></span>
                                </Link>
                                <button onClick={() => setContactOpen(true)} className="group block text-left p-7 rounded-2xl bg-[#2D2A2E] text-white hover:bg-[#1f1d20] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Talk to us</p>
                                    <h4 className="text-xl font-bold mb-2 group-hover:underline">Planning a private label range?</h4>
                                    <p className="text-gray-300 leading-relaxed mb-4">Talk to a Krazy Kreators production lead about your product categories, branding details, private label options and order quantities.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Send an enquiry <ArrowRight className="w-4 h-4" /></span>
                                </button>
                            </div>

                            {/* Related — 3 curated cards */}
                            <div className="mt-20 mb-16">
                                <h3 className="text-2xl font-extrabold text-[#2D2A2E] mb-8">Read next</h3>
                                <div className="grid sm:grid-cols-3 gap-6">
                                    {[
{ href: "/blogs/what-is-a-tech-pack", title: "What Is a Tech Pack?", dek: "The document that tells a factory exactly what to make.", read: "Production guide" },
{ href: "/blogs/clothing-production-timeline", title: "The Clothing Production Timeline", dek: "Where the weeks go between brief and delivery.", read: "Production guide" },
{ href: "/blogs/custom-clothing-manufacturing-cost", title: "Custom Clothing Manufacturing Cost", dek: "How order volume changes the price of a garment.", read: "Cost guide" },
].map((card) => (
                                        <Link key={card.href} href={card.href} className="group block rounded-2xl border border-gray-100 overflow-hidden hover:border-[#CBB49A] transition-colors">
                                            <div className="p-6">
                                                <p className="text-xs font-medium text-[#666666] mb-2">{card.read}</p>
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
                        Enquire about private label options <ArrowRight className="inline w-4 h-4 ml-1" />
                    </button>
                    <button onClick={() => setShowStickyMobileCta(false)} aria-label="Dismiss" className="ml-3 p-1 text-gray-400 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
