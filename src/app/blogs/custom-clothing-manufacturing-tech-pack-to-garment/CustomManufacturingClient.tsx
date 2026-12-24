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

const BLOG_ID = "custom-clothing-manufacturing-tech-pack-to-garment";

const HERO_IMAGE = "/blog/custom-clothing-manufacturing-tech-pack-to-garment-hero.jpg";
const SECTION1_IMAGE = "/blog/custom-clothing-manufacturing-tech-pack-to-garment-section1.jpg";
const MACRO_IMAGE = "/blog/custom-clothing-manufacturing-tech-pack-to-garment-macro.jpg";
const CLOSING_IMAGE = "/blog/custom-clothing-manufacturing-tech-pack-to-garment-closing.jpg";

const TOC = [
    { id: "what-is", label: "What is custom manufacturing?" },
    { id: "brief", label: "1. Design brief" },
    { id: "tech-pack", label: "2. Tech pack" },
    { id: "materials", label: "3. Fabrics and trims" },
    { id: "first-sample", label: "4. First sample" },
    { id: "fit", label: "5. Fit and approval" },
    { id: "bulk", label: "6. Bulk and quality" },
    { id: "delivery", label: "7. Shipping and delivery" },
    { id: "timeline", label: "How long it takes" },
    { id: "partnership", label: "Working with a maker" },
    { id: "faqs", label: "FAQs" },
];

type BlogClientProps = {
    initialLikeCount: number;
    initialComments: PublicComment[];
};

export default function CustomManufacturingClient({ initialLikeCount, initialComments }: BlogClientProps) {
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
                    <Image src={HERO_IMAGE} alt="A half-built jacket in plain muslin on a dress form in a sunlit design studio, with rolls of fabric softly out of focus behind it." fill priority sizes="100vw" className="object-cover opacity-50" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D2A2E] via-[#2D2A2E]/70 to-[#2D2A2E]/40" />
                </div>
                <div className="relative z-10 w-full min-w-[80%] lg:max-w-[80%] mx-auto px-4 md:px-6 lg:px-0 text-center flex flex-col items-center mt-16">
                    <div className="flex flex-wrap justify-center items-center gap-4 mb-8">
                        <span className="px-4 py-1.5 bg-[#CBB49A] text-white text-xs sm:text-sm font-semibold rounded-full uppercase tracking-wider">
                            Manufacturing
                        </span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">6 min read</span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-gray-200 font-medium tracking-wide">December 4, 2026</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold text-white leading-tight max-w-5xl drop-shadow-lg mb-6 tracking-tight">
                        Custom Clothing Manufacturing: From Tech Pack to Finished Garment
                    </h1>
                    <p className="text-xl sm:text-2xl lg:text-3xl text-gray-200 font-medium max-w-3xl drop-shadow-md leading-relaxed">
                        Seven steps, and what to put in writing before you leave each one.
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
                            <p className="text-sm text-[#666666]">Covers development and production for US clothing founders · December 4, 2026</p>
                        </div>
                    </div>

                    <div className="border-l-4 border-[#CBB49A] bg-[#F8F7F4] p-5 sm:p-6 rounded-r-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">TL;DR</p>
                        <ul className="space-y-1.5 text-[#2D2A2E] text-base sm:text-lg leading-snug">
<li>• The <strong>tech pack</strong> is the shared instruction file.</li>
<li>• Sign off a final sample before bulk.</li>
<li>• Agree defects, costs and delivery terms in writing.</li>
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
<Link href="/blogs/what-is-a-tech-pack" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
<p className="text-[11px] font-medium text-[#666666] mb-1">Production</p>
<p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">What is a tech pack?</p>
</Link>
<Link href="/blogs/custom-clothing-manufacturing-cost" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
<p className="text-[11px] font-medium text-[#666666] mb-1">Cost</p>
<p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">Custom manufacturing cost</p>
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
<p className="text-lg lg:text-xl text-[#2D2A2E] leading-snug mb-5 font-medium">Custom clothing manufacturing starts long before anyone cuts fabric. It starts when the garment in your head becomes instructions that a pattern maker you may never meet can follow.</p>
<p className="mb-8 text-base lg:text-lg leading-snug">The tech pack carries most of that load. It is the document you and your manufacturer both point to when a sleeve comes back too long. Each step below should end with something agreed in writing.</p>
<section id="what-is" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">What Is Custom Clothing Manufacturing?</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">It means producing a garment made to your design. With ready-made wholesale, you buy a finished product and its decisions come with it. Here you choose the design, fabric, fit, trims and finishing, usually through a cut and sew clothing manufacturer (one that cuts your pattern from fabric and stitches it up).</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">That control has a price in development time. If a lightly adapted base style would do, <Link href="/blogs/private-label-vs-custom-clothing-manufacturing" className="underline text-[#CBB49A] hover:text-[#b7a078]">private label may serve you better</Link>.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6 overflow-x-auto">
<svg viewBox="0 0 954 306" role="img" aria-label="Seven sign-off points in custom garment production: design brief, tech pack, materials, first sample revisions, final sample, bulk inspection results and delivery check." className="w-full h-auto min-w-[640px]">
<text x="0" y="24" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">What gets signed off at each stage</text>
<text x="0" y="48" fontFamily="Helvetica, Arial, sans-serif" fontSize="14" fontWeight="400" fill="#666666">Move on only when the box before it is agreed in writing</text>
<rect x="0" y="70" width="228" height="110" rx="10" fill="#E8DFD0" />
<text x="16" y="102" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">1</text>
<text x="16" y="134" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#2D2A2E">Design brief</text>
<text x="16" y="158" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Purpose, buyer, fit</text>
<rect x="242" y="70" width="228" height="110" rx="10" fill="#E8DFD0" />
<text x="258" y="102" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">2</text>
<text x="258" y="134" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#2D2A2E">Tech pack</text>
<text x="258" y="158" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Build instructions</text>
<rect x="484" y="70" width="228" height="110" rx="10" fill="#E8DFD0" />
<text x="500" y="102" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">3</text>
<text x="500" y="134" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#2D2A2E">Materials</text>
<text x="500" y="158" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Fabric and trims</text>
<rect x="726" y="70" width="228" height="110" rx="10" fill="#E8DFD0" />
<text x="742" y="102" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">4</text>
<text x="742" y="134" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#2D2A2E">First sample</text>
<text x="742" y="158" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Written revisions</text>
<rect x="0" y="194" width="228" height="110" rx="10" fill="#8C7355" />
<text x="16" y="226" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#FFFFFF">5</text>
<text x="16" y="258" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#FFFFFF">Final sample</text>
<text x="16" y="282" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#FFFFFF">Fit and size specs</text>
<rect x="242" y="194" width="228" height="110" rx="10" fill="#E8DFD0" />
<text x="258" y="226" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">6</text>
<text x="258" y="258" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#2D2A2E">Bulk</text>
<text x="258" y="282" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Inspection results</text>
<rect x="484" y="194" width="228" height="110" rx="10" fill="#E8DFD0" />
<text x="500" y="226" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">7</text>
<text x="500" y="258" fontFamily="Helvetica, Arial, sans-serif" fontSize="16" fontWeight="700" fill="#2D2A2E">Delivery</text>
<text x="500" y="282" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fontWeight="400" fill="#2D2A2E">Count and condition</text>
</svg>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">Box five is the one bulk production gets measured against.</figcaption>
</figure>
</section>
<section id="brief" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 1 &ndash; Turn Your Idea into a Clear Design Brief</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Write one page before you draw anything technical. Say what the garment is for, who wears it, how it should fit and where it sits on price against what your buyer already owns.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Add sketches, reference photos and any construction you admire, with a note on what exactly you like. List functional needs too, such as a pocket that has to hold a phone during a run.</p>
<figure className="not-prose my-8">
<div className="relative aspect-[16/9] max-w-2xl rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] mx-auto">
<Image src={SECTION1_IMAGE} alt="Three versions of a chore jacket on a steel rail in a daylit studio, from a rough muslin mock-up to finished olive canvas." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">A brief works best when each reference comes with a reason.</figcaption>
</figure>
</section>
<section id="tech-pack" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 2 &ndash; Create a Detailed Clothing Tech Pack</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">A <Link href="/blogs/what-is-a-tech-pack" className="underline text-[#CBB49A] hover:text-[#b7a078]">clothing tech pack</Link> turns the brief into build instructions. Where a mood is open to reading, a measurement with a tolerance (how far off is still acceptable) is not.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">What the tech pack should settle</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[440px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Section</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">What goes in it</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Technical flats</td><td className="py-3 px-3">Front, back and detail drawings to proportion</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Measurements</td><td className="py-3 px-3">Points of measure for each size, with tolerances</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Bill of materials</td><td className="py-3 px-3">Every fabric and trim, with composition and colour reference</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Construction</td><td className="py-3 px-3">Seam types, stitching, reinforcement, finishing</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Branding</td><td className="py-3 px-3">Labels, artwork placement and size</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Packaging</td><td className="py-3 px-3">Folding, bagging, tags, carton packing</td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">If a detail is missing here, someone on the production side has to guess it.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Labels belong in the file from day one. US rules require most clothing to show <a href="https://www.ftc.gov/business-guidance/resources/threading-your-way-through-labeling-requirements-under-textile-wool-acts" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">fiber content, country of origin and the responsible company</a>, and care instructions need <a href="https://www.ftc.gov/business-guidance/resources/clothes-captioning-complying-care-labeling-rule" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">evidence behind them</a>. Children&rsquo;s clothing can also need <a href="https://www.cpsc.gov/Business--Manufacturing/Testing-Certification/Childrens-Product-Certificate" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">third-party lab testing and a certificate</a>.</p>
</section>
<section id="materials" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 3 &ndash; Select Fabrics, Trims and Manufacturing Methods</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Compare fabrics on weight, composition, performance, availability and cost. Availability catches people out, because a perfect cloth that the mill cannot repeat will not survive your first restock.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Test trims against the garment&rsquo;s job and its wash routine. Then ask your manufacturer what the construction allows. Some seams will not suit some fabrics, and it is cheaper to hear that now.</p>
<figure className="not-prose my-8">
<div className="relative aspect-square max-w-md rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] mx-auto">
<Image src={MACRO_IMAGE} alt="Close-up of a brass zip set into olive canvas with ribbed cuff fabric and two brown buttons on a worn wooden table." fill sizes="(max-width: 672px) 100vw, 28rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Zips, buttons and ribbing deserve the same scrutiny as the main fabric.</figcaption>
</figure>
</section>
<section id="first-sample" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 4 &ndash; Develop and Review the First Sample</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The garment sampling process begins with a first sample, or prototype. It may be sewn in a substitute fabric, so confirm what you are judging.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Measure it against the spec. Check construction, appearance and whether the functional details work in use. Put all comments in one document, with marked photos and a clear instruction for each change, such as &ldquo;shorten sleeve 2 cm&rdquo; instead of &ldquo;sleeves feel long.&rdquo;</p>
</section>
<section id="fit" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 5 &ndash; Fit Testing and Sample Approval</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Fit the garment on bodies that match your buyer, in more than one size. Have them sit, reach and walk. Check grading (how measurements step from size to size), because a good medium says little about the largest size you sell.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Approve one final sample in the correct fabric and trims, and date it alongside the final specification. Keep that sample.</p>
<div className="my-10 p-6 rounded-3xl bg-gradient-to-br from-[#F8F7F4] to-white border border-[#CBB49A]/40 shadow-md">
<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">Before you approve bulk</p>
<ul className="text-[#4A484A] leading-snug mb-4 space-y-1.5">
<li>• Final sample signed and dated</li>
<li>• Size chart and tolerances matching that sample</li>
<li>• Fabric, colour and trim approvals</li>
<li>• Label wording and packing instructions</li>
</ul>
<button onClick={() => setContactOpen(true)} className="px-6 py-3 bg-[#CBB49A] text-white font-semibold rounded-full hover:bg-[#b7a078] transition-colors inline-flex items-center gap-2">Send us your tech pack <ArrowRight className="w-4 h-4" /></button>
</div>
</section>
<section id="bulk" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 6 &ndash; Bulk Production and Quality Control</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Custom garment production should open with pre-production checks: materials against approvals, patterns against the final spec. Cutting, sewing, finishing and packing follow.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">In-line inspection catches faults while the run can still be corrected. Final inspection checks finished pieces before they ship. Agree beforehand what counts as a defect, which ones get reworked and who pays.</p>
</section>
<section id="delivery" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Step 7 &ndash; Packaging, Shipping and Delivery</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Confirm folding, hangtags, carton marks and shipment requirements while bulk is still on the line. Put in writing who books freight, who clears customs, who pays duty and where responsibility passes to you.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">When the order lands, count it by style and size, then measure a spread of pieces against the approved sample before anything goes to customers.</p>
</section>
<section id="timeline" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">How Long Does Custom Clothing Manufacturing Take?</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">It depends on design complexity, material lead times, the number of sampling rounds, order size and shipping method. Anyone quoting a fixed date before seeing your files is estimating. Leave room for revisions, and see our <Link href="/blogs/clothing-production-timeline" className="underline text-[#CBB49A] hover:text-[#b7a078]">production timeline guide</Link> for where the weeks tend to go.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Your own approvals are on the clock too. A sample that waits ten days for comments moves everything behind it.</p>
</section>
<section id="partnership" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">How to Prepare for a Successful Manufacturing Partnership</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Send complete specifications and one consolidated set of feedback per round. Agree costs, payment milestones, a main contact and quality standards in writing. Our <Link href="/blogs/custom-clothing-manufacturing-cost" className="underline text-[#CBB49A] hover:text-[#b7a078]">cost breakdown</Link> helps you read a quote.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">A thorough file will not prevent every problem. Fabric lots vary and first samples miss. It does give both sides a fair way to settle what went wrong.</p>
<figure className="not-prose my-8">
<div className="relative aspect-[16/9] max-w-2xl rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] mx-auto">
<Image src={CLOSING_IMAGE} alt="Folded unbranded garments wrapped in tissue on a packing table, with a rail of finished pieces behind in late afternoon light." fill sizes="(max-width: 672px) 100vw, 42rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">The delivered order should match the sample you kept.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">If your design is still a sketch and a few screenshots, start with the one-page brief. Which part of your garment would be hardest to explain to a stranger?</p>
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
                                <Link href="/blogs/what-is-a-tech-pack" className="group block p-7 rounded-2xl bg-[#F8F7F4] border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Read next</p>
                                    <h4 className="text-xl font-bold text-[#2D2A2E] mb-2 group-hover:underline">What Is a Tech Pack?</h4>
                                    <p className="text-[#666666] leading-relaxed mb-4">A closer look at the file your factory builds from.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Read the guide <ArrowRight className="w-4 h-4" /></span>
                                </Link>
                                <button onClick={() => setContactOpen(true)} className="group block text-left p-7 rounded-2xl bg-[#2D2A2E] text-white hover:bg-[#1f1d20] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Talk to us</p>
                                    <h4 className="text-xl font-bold mb-2 group-hover:underline">Have a design brief or tech pack?</h4>
                                    <p className="text-gray-300 leading-relaxed mb-4">Send it to a Krazy Kreators production lead for a conversation about sampling and production feasibility.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Send an enquiry <ArrowRight className="w-4 h-4" /></span>
                                </button>
                            </div>

                            {/* Related — 3 curated cards */}
                            <div className="mt-20 mb-16">
                                <h3 className="text-2xl font-extrabold text-[#2D2A2E] mb-8">Read next</h3>
                                <div className="grid sm:grid-cols-3 gap-6">
                                    {[
{ href: "/blogs/private-label-vs-custom-clothing-manufacturing", title: "Private Label vs Custom Manufacturing", dek: "Which route fits the garment you want to sell.", read: "Comparison" },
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
                        Discuss your tech pack <ArrowRight className="inline w-4 h-4 ml-1" />
                    </button>
                    <button onClick={() => setShowStickyMobileCta(false)} aria-label="Dismiss" className="ml-3 p-1 text-gray-400 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
