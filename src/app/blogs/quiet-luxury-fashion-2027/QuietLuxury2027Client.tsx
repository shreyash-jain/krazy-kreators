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

const BLOG_ID = "quiet-luxury-fashion-2027";

const HERO_IMAGE = "/blog/quiet-luxury-fashion-2027-hero.jpg";
const SECTION1_IMAGE = "/blog/quiet-luxury-fashion-2027-section1.jpg";
const MACRO_IMAGE = "/blog/quiet-luxury-fashion-2027-macro.jpg";
const CLOSING_IMAGE = "/blog/quiet-luxury-fashion-2027-closing.jpg";

const TOC = [
    { id: "what-is", label: "What is quiet luxury?" },
    { id: "relevance", label: "Why it matters in 2027" },
    { id: "fabrics", label: "Fabrics" },
    { id: "fit", label: "Fit and finishing" },
    { id: "colour", label: "Colour palette" },
    { id: "capsule", label: "Capsule collection" },
    { id: "manufacturing", label: "Manufacturing" },
    { id: "communicate", label: "Communicating value" },
    { id: "mistakes", label: "Common mistakes" },
    { id: "faqs", label: "FAQs" },
];

type BlogClientProps = {
    initialLikeCount: number;
    initialComments: PublicComment[];
};

export default function QuietLuxury2027Client({ initialLikeCount, initialComments }: BlogClientProps) {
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
                    <Image src={HERO_IMAGE} alt="An ivory shirt, ink trousers and a leather weekend bag on a wooden bench in a hallway in early morning light." fill priority sizes="100vw" className="object-cover opacity-50" />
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
                        Quiet Luxury Fashion 2027: Creating Premium Clothing Without Loud Logos
                    </h1>
                    <p className="text-xl sm:text-2xl lg:text-3xl text-gray-200 font-medium max-w-3xl drop-shadow-md leading-relaxed">
                        When the logo goes, the cloth and the stitching have to answer for the price.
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
                            <p className="text-sm text-[#666666]">Covers fabric, fit and production for US clothing founders · December 4, 2026</p>
                        </div>
                    </div>

                    <div className="border-l-4 border-[#CBB49A] bg-[#F8F7F4] p-5 sm:p-6 rounded-r-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">TL;DR</p>
                        <ul className="space-y-1.5 text-[#2D2A2E] text-base sm:text-lg leading-snug">
<li>&bull; <strong>Treat quiet luxury</strong> as a product standard, since the runway has moved on.</li>
<li>&bull; <strong>Fabric, fit and finishing</strong> have to justify the price.</li>
<li>&bull; <strong>Write measurable standards</strong> before bulk production.</li>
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
<Link href="/blogs/how-to-build-a-premium-clothing-brand" className="group block p-4 rounded-xl border border-gray-100 hover:border-[#CBB49A] transition-colors">
<p className="text-[11px] font-medium text-[#666666] mb-1">Strategy</p>
<p className="text-sm font-semibold text-[#2D2A2E] leading-snug group-hover:underline">Building a premium clothing brand</p>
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
<p className="text-lg lg:text-xl text-[#2D2A2E] leading-snug mb-5 font-medium">Quiet luxury fashion 2027 starts with an awkward fact: the runway has moved on to other things, and coverage of the spring shows in Copenhagen reported <a href="https://fashionunited.com/news/fashion/copenhagen-ss27s-data-points-to-one-thing-colour-is-back-neutrals-are-out/2026081874112" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">colour pushing neutrals aside</a>.</p>
<p className="mb-8 text-base lg:text-lg leading-snug">That matters if you were planning to sell beige. It matters much less if you treat quiet luxury as a way of designing a product, where quality, fit, fabric and small decisions do the work that a large logo would otherwise do.</p>
<section id="what-is" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">What Is Quiet Luxury Fashion?</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Quiet luxury clothing is understated on purpose. The silhouettes are refined, the branding is small or hidden and the money goes into material and make. A customer notices it in how a collar sits after a long day.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Plain is not the same thing. A thin blank tee with a twisted side seam has no logo either. What separates the two is craftsmanship and wearability: whether the piece holds its shape, feels good for ten hours and still looks right after repeated washing.</p>
</section>
<section id="relevance" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Why Quiet Luxury Is Relevant for Fashion Brands in 2027</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Buyers still care how things are made. In McKinsey and The Business of Fashion&rsquo;s State of Fashion 2027 report, around a third of consumers in the US, UK and China <a href="https://www.mckinsey.com/~/media/mckinsey/industries/retail/our%20insights/state%20of%20fashion%202027/sof2027-pdf.pdf" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">ranked craftsmanship among their top three reasons</a> to buy from a brand. It also means most did not, so quality alone will not sell a line.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The practical appeal is range of use. One well-cut overshirt can go to the office, sit through a flight and turn up at dinner. That is a stronger promise than a trend, and we have already argued that <Link href="/blogs/quiet-luxury-dead-whats-next-us-brands-2026" className="underline text-[#CBB49A] hover:text-[#b7a078]">the look on its own is saturated</Link>.</p>
</section>
<section id="fabrics" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">The Fabrics That Help Create a Premium Look and Feel</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">There is no single list of high quality fabrics for clothing. A cloth is good when it suits the garment, the way it will be worn and the price on the page. Natural fibres, blends and performance fabrics can all earn a place.</p>
<figure className="not-prose my-8">
<div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
<Image src={SECTION1_IMAGE} alt="Tall rolls of plain woven fabric in muted shades stored upright in wooden racks inside a warehouse under skylight." fill sizes="(max-width: 42rem) 100vw, 42rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Choose from rolls and test lengths, since a small swatch hides how cloth hangs.</figcaption>
</figure>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">Match the cloth to the job</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[520px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Piece</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Options to sample</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Test for</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Tee or knit top</td><td className="py-3 px-3">Long-staple cotton, cotton-modal</td><td className="py-3 px-3">Pilling, twisting, recovery</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Shirt</td><td className="py-3 px-3">Cotton poplin or oxford, linen blends</td><td className="py-3 px-3">Shrinkage, creasing, opacity</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Tailored trouser</td><td className="py-3 px-3">Wool, wool blends, viscose blends</td><td className="py-3 px-3">Drape, bagging at the knee</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Knitwear</td><td className="py-3 px-3">Merino, cotton, blends with some nylon</td><td className="py-3 px-3">Pilling, stretching out</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Travel layer</td><td className="py-3 px-3">Performance blends with stretch</td><td className="py-3 px-3">Breathability, heat marks</td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">Starting points for sampling. Mills and qualities vary widely within each fibre.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Ask for weight in GSM (grams per square metre), then handle the cloth for hand-feel (how it feels to touch) and drape (how it falls). Wear it for breathability and wash it for durability. If it needs dry cleaning, decide whether your buyer will accept that.</p>
</section>
<section id="fit" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Fit, Construction and Finishing Matter More Than Logos</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">With nothing printed on the front, proportion carries the piece. Check shoulder width, rise, sleeve length and where the hem lands. Then check them again on the smallest and largest sizes, because grading (scaling a pattern across sizes) can distort a shape that looked right on a medium.</p>
<figure className="not-prose my-8">
<div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-2xl mx-auto">
<Image src={CLOSING_IMAGE} alt="Three fabric dress forms in different sizes, each wearing the same plain ivory muslin shirt dress in a daylit fitting studio." fill sizes="(max-width: 42rem) 100vw, 42rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">Fit the ends of the size range on bodies too. A dress form cannot sit down.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Construction is felt before it is seen. Seams that lie flat do not scratch. Dense, even stitching resists gaping, and a lining that moves with the shell stops a jacket from dragging. Inside finishing, such as bound or French seams (raw edges enclosed), is often what a customer turns the garment over to look for.</p>
<figure className="not-prose my-8">
<div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-[#F8F7F4] max-w-md mx-auto">
<Image src={MACRO_IMAGE} alt="Close-up of the inside of an unlined wool jacket showing bound seams, even stitching and a smooth partial lining." fill sizes="(max-width: 28rem) 100vw, 28rem" className="object-cover object-center" />
</div>
<figcaption className="mt-3 text-center text-sm text-[#666666] leading-snug">The inside of the garment is part of the product.</figcaption>
</figure>
</section>
<section id="colour" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Building a Quiet Luxury Colour Palette</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Neutrals and muted tones make pieces easy to combine, which is the point. With colour back on the runway, a considered accent each season keeps the range from looking like last year&rsquo;s.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6 overflow-x-auto">
<svg viewBox="0 0 944 290" role="img" aria-label="An example palette: four core colours, ivory, stone, olive grey and ink, plus one seasonal accent in rust." className="w-full h-auto min-w-[600px]">
<text x="0" y="24" fontFamily="Helvetica, Arial, sans-serif" fontSize="20" fontWeight="700" fill="#2D2A2E">Four colours that stay, one that visits</text>
<text x="0" y="48" fontFamily="Helvetica, Arial, sans-serif" fontSize="14" fill="#666666">An example starting palette, to be adjusted for your customer</text>
<rect x="0" y="72" width="168" height="150" rx="10" fill="#EFEADF" />
<text x="84" y="248" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Ivory</text>
<text x="84" y="270" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Core</text>
<rect x="184" y="72" width="168" height="150" rx="10" fill="#C9BFAE" />
<text x="268" y="248" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Stone</text>
<text x="268" y="270" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Core</text>
<rect x="368" y="72" width="168" height="150" rx="10" fill="#7D7C6B" />
<text x="452" y="248" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Olive grey</text>
<text x="452" y="270" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Core</text>
<rect x="552" y="72" width="168" height="150" rx="10" fill="#2B2F3A" />
<text x="636" y="248" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Ink</text>
<text x="636" y="270" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Core</text>
<rect x="776" y="72" width="168" height="150" rx="10" fill="#9C5337" />
<text x="860" y="248" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" fill="#2D2A2E">Rust</text>
<text x="860" y="270" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="13" fill="#666666">Seasonal accent</text>
</svg>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">Screen colours are only a sketch. Approve the real thing on your real fabric.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Dyeing is where cohesive palettes come apart. The same ink can look different on wool, cotton and polyester, and two pieces that match in the studio may clash in daylight. Approve lab dips (small dyed test swatches) for every fabric, view them under more than one light and keep a signed reference for reorders.</p>
</section>
<section id="capsule" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Designing a Quiet Luxury Capsule Collection</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">A capsule is a small set of pieces designed to be worn together. Luxury basics work well here, provided each one has a clear role. If you cannot say what a style adds that the others do not, cut it.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">A six-piece example</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[520px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Piece</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Its role</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Wears with</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Heavy cotton tee</td><td className="py-3 px-3">Base layer, repeat purchase</td><td className="py-3 px-3">Everything</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Oxford shirt</td><td className="py-3 px-3">Work and layering</td><td className="py-3 px-3">Trousers, knit</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Fine-gauge knit</td><td className="py-3 px-3">Warmth without bulk</td><td className="py-3 px-3">Shirt, tee</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Tailored trouser</td><td className="py-3 px-3">Office to travel</td><td className="py-3 px-3">All tops</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Relaxed trouser</td><td className="py-3 px-3">Off-duty wear</td><td className="py-3 px-3">Tee, knit, jacket</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Unlined jacket</td><td className="py-3 px-3">The finishing layer</td><td className="py-3 px-3">Both trousers</td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">An illustration, not a formula. Build yours around one customer and a normal week.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Design for repeat wear and layering. Check that the shirt fits under the knit and the knit under the jacket, in every size.</p>
</section>
<div className="my-10 p-6 rounded-3xl bg-gradient-to-br from-[#F8F7F4] to-white border border-[#CBB49A]/40 shadow-md">
<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-2">Before you sample</p>
<p className="text-[#4A484A] leading-snug mb-4">Send us your lead piece, the fabric you have in mind and the price you want it to sell for. We can talk through where sampling is likely to get difficult.</p>
<button onClick={() => setContactOpen(true)} className="px-6 py-3 bg-[#CBB49A] text-white font-semibold rounded-full hover:bg-[#b7a078] transition-colors inline-flex items-center gap-2">Talk through your fabric choice <ArrowRight className="w-4 h-4" /></button>
</div>
<section id="manufacturing" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Manufacturing Considerations for Premium Minimalist Clothing</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Premium clothing manufacturing depends on turning taste into instructions. &ldquo;A beautiful collar&rdquo; cannot be inspected. A measurement with a tolerance (the allowed variation) can. Put it all in a <Link href="/blogs/what-is-a-tech-pack" className="underline text-[#CBB49A] hover:text-[#b7a078]">tech pack</Link>.</p>
<figure className="not-prose my-8 rounded-2xl border border-gray-200 bg-[#F8F7F4] p-5 sm:p-6">
<p className="text-lg font-bold text-[#2D2A2E] mb-4">From intention to standard</p>
<div className="overflow-x-auto">
<table className="w-full min-w-[520px] text-left border-collapse">
<thead><tr><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">You want</th><th className="py-2 px-3 text-xs font-bold uppercase tracking-[0.14em] text-white bg-[#8C7355]">Write down</th></tr></thead>
<tbody className="text-sm text-[#2D2A2E] leading-snug">
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Substantial fabric</td><td className="py-3 px-3">Composition, GSM and accepted range</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Consistent fit</td><td className="py-3 px-3">Measurements and tolerances per size</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Clean seams</td><td className="py-3 px-3">Seam type and stitches per inch</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Colour that matches</td><td className="py-3 px-3">Approved lab dip and shade limits</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Lasting shape</td><td className="py-3 px-3">Shrinkage limit after a stated wash method</td></tr>
<tr className="border-t border-gray-200"><td className="py-3 px-3 font-semibold">Quiet trims</td><td className="py-3 px-3">Button, zip and thread references</td></tr>
</tbody>
</table>
</div>
<figcaption className="mt-3 text-sm text-[#666666] leading-snug">Agree the numbers with your maker after the fabric tests, not before.</figcaption>
</figure>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Sample until the garment and the document agree. Seal one approved sample, then check bulk pieces against it for fit, shade and finishing. Allow time for this on <Link href="/blogs/clothing-production-timeline" className="underline text-[#CBB49A] hover:text-[#b7a078]">the production calendar</Link>.</p>
</section>
<section id="communicate" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">How to Communicate Premium Value Without Loud Branding</h2>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Tell the buyer what you would tell a friend: what the fabric is, how heavy it is, how it fits and how to look after it. Photograph the cuff, the inside seam and the button up close, then show one piece styled three ways.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Claims need proof. Fibre content and origin fall under the <a href="https://www.ftc.gov/business-guidance/resources/threading-your-way-through-labeling-requirements-under-textile-wool-acts" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">FTC textile labelling rules</a>, and care instructions need <a href="https://www.ftc.gov/business-guidance/resources/clothes-captioning-complying-care-labeling-rule" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">a reasonable basis</a>. The FTC also warns against <a href="https://www.ftc.gov/news-events/news/press-releases/2012/10/ftc-issues-revised-green-guides" target="_blank" rel="noopener noreferrer" className="underline text-[#CBB49A] hover:text-[#b7a078]">broad claims such as &ldquo;eco-friendly&rdquo;</a>. Name the specific attribute you can document.</p>
</section>
<section id="mistakes" className="scroll-mt-28 mt-12 mb-12">
<h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#2D2A2E] mb-5 pb-2 border-b border-gray-200">Common Mistakes When Creating Quiet Luxury Clothing</h2>
<div className="not-prose my-6 rounded-2xl border-l-4 border-[#8C7355] bg-[#F3F0EA] p-5">
<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#8C7355] mb-2">Signs you are making these mistakes</p>
<ul className="space-y-1.5 text-sm lg:text-base text-[#4A484A] leading-snug">
<li>&bull; The fabric is cheap and the plain design is expected to make it look expensive</li>
<li>&bull; Only the medium has been fit tested</li>
<li>&bull; Finishing and shade change between the sample and the bulk run</li>
<li>&bull; The price is high and the product page cannot say why</li>
</ul>
</div>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">The last one is common. A price needs reasons a shopper can check. Our guide to <Link href="/blogs/how-to-build-a-premium-clothing-brand" className="underline text-[#CBB49A] hover:text-[#b7a078]">building a premium clothing brand</Link> goes further into positioning.</p>
<p className="text-base lg:text-lg leading-snug text-[#4A484A] mb-4">Minimalist premium clothing will not suit every audience. If yours buys for bold graphics, forcing restraint on them is a poor trade. If it does suit them, which single detail on your lead piece would you be happy to have them inspect up close?</p>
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
                                <Link href="/blogs/how-to-build-a-premium-clothing-brand" className="group block p-7 rounded-2xl bg-[#F8F7F4] border border-gray-100 hover:border-[#CBB49A] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Read next</p>
                                    <h4 className="text-xl font-bold text-[#2D2A2E] mb-2 group-hover:underline">How to Build a Premium Clothing Brand</h4>
                                    <p className="text-[#666666] leading-relaxed mb-4">Positioning, fabric weight and approvals for a label without loud logos.</p>
                                    <span className="inline-flex items-center gap-2 text-[#CBB49A] font-semibold">Read the guide <ArrowRight className="w-4 h-4" /></span>
                                </Link>
                                <button onClick={() => setContactOpen(true)} className="group block text-left p-7 rounded-2xl bg-[#2D2A2E] text-white hover:bg-[#1f1d20] transition-colors">
                                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#CBB49A] mb-3">Talk to us</p>
                                    <h4 className="text-xl font-bold mb-2 group-hover:underline">Developing an understated collection?</h4>
                                    <p className="text-gray-300 leading-relaxed mb-4">Talk to a Krazy Kreators production lead about fabric selection, sampling and manufacturing for your premium collection.</p>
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
{ href: "/blogs/quiet-luxury-dead-whats-next-us-brands-2026", title: "The Quiet Luxury Aesthetic Is Dead", dek: "What is left once the look is everywhere.", read: "Culture" },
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
                        Discuss your premium collection <ArrowRight className="inline w-4 h-4 ml-1" />
                    </button>
                    <button onClick={() => setShowStickyMobileCta(false)} aria-label="Dismiss" className="ml-3 p-1 text-gray-400 hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
