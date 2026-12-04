import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { 
    Calendar, 
    Clock, 
    Eye, 
    Tag, 
    Share2, 
    Check, 
    ChevronRight, 
    ChevronLeft, 
    BookOpen, 
    GraduationCap, 
    Sparkles, 
    ArrowLeft, 
    ArrowRight, 
    List, 
    AlertCircle, 
    User 
} from 'lucide-react';
import { blogService } from '../../services/new-api';

const CATEGORY_MAP = {
    'الأمن المؤسسي واستمرارية الأعمال': {
        ar: 'الأمن المؤسسي واستمرارية الأعمال',
        en: 'Enterprise Security & Business Continuity'
    },
    'الأمن السيبراني وتقنية المعلومات': {
        ar: 'الأمن السيبراني وتقنية المعلومات',
        en: 'Cybersecurity & IT'
    },
    'إدارة المشاريع والجودة': {
        ar: 'إدارة المشاريع والجودة',
        en: 'Project & Quality Management'
    },
    'القيادة والاستراتيجية': {
        ar: 'القيادة والاستراتيجية',
        en: 'Leadership & Strategy'
    },
    'المحاسبة والعلوم المالية': {
        ar: 'المحاسبة والعلوم المالية',
        en: 'Accounting & Finance'
    },
    'السلامة والصحة المهنية': {
        ar: 'السلامة والصحة المهنية',
        en: 'Occupational Health & Safety'
    }
};

const BlogDetail = () => {
    const { slug } = useParams();
    const { t } = useTranslation();
    const { isRTL, language } = useLanguage();
    const navigate = useNavigate();

    const [post, setPost] = useState(null);
    const [relatedPosts, setRelatedPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [activeSection, setActiveSection] = useState('');
    const contentRef = useRef(null);

    const getCategoryLabel = useCallback((cat) => {
        if (!cat) return '';
        const mapped = CATEGORY_MAP[cat];
        if (mapped) {
            return isRTL ? mapped.ar : mapped.en;
        }
        return cat;
    }, [isRTL]);

    // Fetch Article by Slug
    useEffect(() => {
        const fetchArticle = async () => {
            try {
                setLoading(true);
                setError(null);
                const res = await blogService.getPostBySlug(slug);
                if (res?.success && res.post) {
                    setPost(res.post);
                    setRelatedPosts(res.relatedPosts || []);
                } else {
                    setError(t('blog.notFound.desc', 'المقال المطلوب غير موجود أو تم إلغاء نشره.'));
                }
            } catch (err) {
                console.error('Error fetching blog post:', err);
                setError(t('blog.notFound.errorLoading', 'حدث خطأ أثناء تحميل المقال. يرجى المحاولة لاحقاً.'));
            } finally {
                setLoading(false);
            }
        };

        if (slug) {
            fetchArticle();
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
    }, [slug, t]);

    // Setup SEO Meta Tags & JSON-LD Structured Data
    useEffect(() => {
        if (!post) return;

        // Document Title
        const pageTitle = post.metaTitle || `${post.title} | ${t('blog.seo.detailSuffix', 'مدونة AEC Academy')}`;
        document.title = pageTitle;

        // Helper to set or update meta tag
        const setMetaTag = (attr, val, content) => {
            let el = document.querySelector(`meta[${attr}="${val}"]`);
            if (!el) {
                el = document.createElement('meta');
                el.setAttribute(attr, val);
                document.head.appendChild(el);
            }
            el.setAttribute('content', content || '');
        };

        // Standard Meta
        setMetaTag('name', 'description', post.metaDescription || post.excerpt);
        if (post.metaKeywords || (post.tags && post.tags.length)) {
            setMetaTag('name', 'keywords', post.metaKeywords || post.tags.join(', '));
        }

        // Canonical URL
        const canonicalUrl = post.canonicalUrl || window.location.href;
        let canonicalEl = document.querySelector('link[rel="canonical"]');
        if (!canonicalEl) {
            canonicalEl = document.createElement('link');
            canonicalEl.rel = 'canonical';
            document.head.appendChild(canonicalEl);
        }
        canonicalEl.href = canonicalUrl;

        // Open Graph
        setMetaTag('property', 'og:title', post.metaTitle || post.title);
        setMetaTag('property', 'og:description', post.metaDescription || post.excerpt);
        setMetaTag('property', 'og:type', 'article');
        setMetaTag('property', 'og:url', canonicalUrl);
        if (post.ogImage || post.featuredImage) {
            setMetaTag('property', 'og:image', post.ogImage || post.featuredImage);
        }

        // Twitter Cards
        setMetaTag('name', 'twitter:card', 'summary_large_image');
        setMetaTag('name', 'twitter:title', post.metaTitle || post.title);
        setMetaTag('name', 'twitter:description', post.metaDescription || post.excerpt);
        if (post.ogImage || post.featuredImage) {
            setMetaTag('name', 'twitter:image', post.ogImage || post.featuredImage);
        }

        // Schema.org BlogPosting JSON-LD
        const structuredData = {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            'mainEntityOfPage': {
                '@type': 'WebPage',
                '@id': canonicalUrl
            },
            'headline': post.title,
            'description': post.metaDescription || post.excerpt,
            'image': post.featuredImage ? [post.featuredImage] : [],
            'datePublished': post.publishedAt || post.createdAt,
            'dateModified': post.updatedAt || post.publishedAt || post.createdAt,
            'author': {
                '@type': 'Person',
                'name': post.authorName || 'أكاديمية التعليم المتطور (AEC)'
            },
            'publisher': {
                '@type': 'Organization',
                'name': 'AEC Academy',
                'logo': {
                    '@type': 'ImageObject',
                    'url': `${window.location.origin}/assets/logo.png`
                }
            }
        };

        let scriptTag = document.getElementById('blog-post-jsonld');
        if (!scriptTag) {
            scriptTag = document.createElement('script');
            scriptTag.id = 'blog-post-jsonld';
            scriptTag.type = 'application/ld+json';
            document.head.appendChild(scriptTag);
        }
        scriptTag.text = JSON.stringify(structuredData);

        return () => {
            const existingScript = document.getElementById('blog-post-jsonld');
            if (existingScript) existingScript.remove();
        };
    }, [post, t]);

    // Extract Table of Contents from HTML Content (h2, h3)
    const toc = useMemo(() => {
        if (!post?.content) return [];
        const headingRegex = /<h([2-3])[^>]*>(.*?)<\/h\1>/gi;
        const items = [];
        let match;
        let index = 0;

        while ((match = headingRegex.exec(post.content)) !== null) {
            const level = parseInt(match[1], 10);
            const rawText = match[2].replace(/<[^>]*>/g, '').trim();
            if (rawText) {
                const id = `heading-${index++}`;
                items.push({ id, level, text: rawText });
            }
        }
        return items;
    }, [post?.content]);

    // Inject generated IDs into headings inside content
    const processedContent = useMemo(() => {
        if (!post?.content) return '';
        let index = 0;
        return post.content.replace(/<h([2-3])([^>]*)>(.*?)<\/h\1>/gi, (match, tag, attrs, text) => {
            const id = `heading-${index++}`;
            return `<h${tag} id="${id}" class="scroll-mt-24"${attrs}>${text}</h${tag}>`;
        });
    }, [post?.content]);

    // Format Dates
    const formatDate = (dateString) => {
        if (!dateString) return '';
        try {
            const d = new Date(dateString);
            return new Intl.DateTimeFormat(isRTL ? 'ar-SA' : 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }).format(d);
        } catch {
            return dateString;
        }
    };

    // Social Share Links
    const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareText = post ? encodeURIComponent(`${post.title} - عبر أكاديمية AEC`) : '';

    const handleCopyLink = () => {
        navigator.clipboard.writeText(currentUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    if (loading) {
        return (
            <div 
                dir={isRTL ? 'rtl' : 'ltr'} 
                className={`min-h-screen bg-slate-50 dark:bg-slate-950 py-16 ${isRTL ? 'font-arabic' : 'font-sans'}`}
            >
                <div className="container mx-auto px-4 max-w-4xl space-y-8 animate-pulse">
                    <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
                    <div className="h-12 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                    <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
                    <div className="space-y-4">
                        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-4/6" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !post) {
        return (
            <div 
                dir={isRTL ? 'rtl' : 'ltr'} 
                className={`min-h-screen bg-slate-50 dark:bg-slate-950 py-20 flex items-center justify-center ${isRTL ? 'font-arabic' : 'font-sans'}`}
            >
                <div className="text-center max-w-lg mx-auto px-4 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-red-50 dark:bg-red-950/40 text-red-500 flex items-center justify-center">
                        <AlertCircle size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
                        {t('blog.notFound.title', 'عفواً، لم نتمكن من إيجاد المقال')}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">{error}</p>
                    <div className="pt-4">
                        <Link
                            to="/blog"
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shadow-md"
                        >
                            <span>{t('blog.notFound.backToBlog', 'العودة إلى المدونة')}</span>
                            {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div 
            dir={isRTL ? 'rtl' : 'ltr'} 
            className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 ${isRTL ? 'font-arabic' : 'font-sans'}`}
        >
            {/* Breadcrumb Navigation */}
            <div className="bg-white dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800/80 py-3.5 sticky top-0 z-30 backdrop-blur-md">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap">
                        <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                            {t('blog.breadcrumb.home', 'الرئيسية')}
                        </Link>
                        {isRTL ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                        <Link to="/blog" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                            {t('blog.breadcrumb.blog', 'المدونة')}
                        </Link>
                        {post.category && (
                            <>
                                {isRTL ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                                <Link
                                    to={`/blog?category=${encodeURIComponent(post.category)}`}
                                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                >
                                    {getCategoryLabel(post.category)}
                                </Link>
                            </>
                        )}
                        {isRTL ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                        <span className="text-slate-800 dark:text-slate-200 font-semibold truncate max-w-xs sm:max-w-md">
                            {post.title}
                        </span>
                    </nav>
                </div>
            </div>

            {/* Article Main Container */}
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-6xl">
                {/* Header Information */}
                <header className={`space-y-6 max-w-4xl mx-auto text-center ${isRTL ? 'md:text-right' : 'md:text-left'}`}>
                    {post.category && (
                        <div className={`flex justify-center ${isRTL ? 'md:justify-start' : 'md:justify-start'}`}>
                            <Link
                                to={`/blog?category=${encodeURIComponent(post.category)}`}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 text-xs sm:text-sm font-bold border border-blue-200 dark:border-blue-900 hover:bg-blue-200 transition-colors"
                            >
                                <Sparkles size={13} />
                                <span>{getCategoryLabel(post.category)}</span>
                            </Link>
                        </div>
                    )}

                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white leading-tight">
                        {post.title}
                    </h1>

                    {post.excerpt && (
                        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                            {post.excerpt}
                        </p>
                    )}

                    {/* Metadata & Social Share Row */}
                    <div className="pt-4 border-t border-b border-slate-200 dark:border-slate-800 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
                        {/* Author & Publishing Stats */}
                        <div className={`flex flex-wrap items-center justify-center ${isRTL ? 'md:justify-start' : 'md:justify-start'} gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400`}>
                            <div className="flex items-center gap-2">
                                {post.authorAvatar ? (
                                    <img
                                        src={post.authorAvatar}
                                        alt={post.authorName || 'Author'}
                                        className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                                    />
                                ) : (
                                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                                        {(post.authorName || 'A')[0]}
                                    </div>
                                )}
                                <div className={isRTL ? 'text-right' : 'text-left'}>
                                    <span className="block font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                                        {post.authorName || t('blog.post.defaultAuthor', 'أكاديمية AEC')}
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                        {t('blog.post.teamTitle', 'فريق الخبراء الأكاديمي')}
                                    </span>
                                </div>
                            </div>

                            <span className="hidden sm:inline">•</span>

                            <span className="flex items-center gap-1.5">
                                <Calendar size={15} className="text-blue-500" />
                                {formatDate(post.publishedAt || post.createdAt)}
                            </span>

                            <span className="hidden sm:inline">•</span>

                            <span className="flex items-center gap-1.5">
                                <Clock size={15} className="text-blue-500" />
                                {t('blog.post.readingTime', { minutes: post.readingTime || 5 })}
                            </span>

                            <span className="hidden sm:inline">•</span>

                            <span className="flex items-center gap-1.5">
                                <Eye size={15} className="text-blue-500" />
                                {t('blog.post.views', { count: post.viewsCount || 0 })}
                            </span>
                        </div>

                        {/* Social Share Buttons */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">{t('blog.post.share', 'مشاركة:')}</span>
                            {/* WhatsApp */}
                            <a
                                href={`https://api.whatsapp.com/send?text=${shareText}%20${encodeURIComponent(currentUrl)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-8 h-8 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center text-xs shadow transition-transform hover:scale-110"
                                title={t('blog.post.shareWhatsapp', 'مشاركة عبر واتساب')}
                            >
                                W
                            </a>
                            {/* X / Twitter */}
                            <a
                                href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(currentUrl)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-8 h-8 rounded-full bg-black hover:bg-neutral-800 text-white flex items-center justify-center text-xs shadow transition-transform hover:scale-110 font-bold"
                                title={t('blog.post.shareTwitter', 'مشاركة على منصة X')}
                            >
                                𝕏
                            </a>
                            {/* LinkedIn */}
                            <a
                                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-8 h-8 rounded-full bg-[#0077b5] hover:bg-[#006097] text-white flex items-center justify-center text-xs shadow transition-transform hover:scale-110 font-bold"
                                title={t('blog.post.shareLinkedin', 'مشاركة على لينكدإن')}
                            >
                                in
                            </a>
                            {/* Copy Link Button */}
                            <button
                                onClick={handleCopyLink}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                                    copied
                                        ? 'bg-green-600 text-white border-green-600'
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                                }`}
                                title={t('blog.post.copyLink', 'نسخ الرابط')}
                            >
                                {copied ? <Check size={13} /> : <Share2 size={13} />}
                                <span>{copied ? t('blog.post.copied', 'تم النسخ!') : t('blog.post.copyLink', 'نسخ الرابط')}</span>
                            </button>
                        </div>
                    </div>
                </header>

                {/* Featured Cover Image */}
                {post.featuredImage && (
                    <div className="my-8 max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                        <img
                            src={post.featuredImage}
                            alt={post.featuredImageAlt || post.title}
                            className="w-full max-h-[500px] object-cover"
                            loading="eager"
                        />
                        {post.featuredImageAlt && (
                            <div className="p-3 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200/50 dark:border-slate-800/50">
                                {post.featuredImageAlt}
                            </div>
                        )}
                    </div>
                )}

                {/* Layout Grid: Content + TOC Sidebar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto pt-4">
                    {/* Main Article Body */}
                    <div className="lg:col-span-8 order-2 lg:order-1">
                        {/* Mobile TOC Accordion (if has headings) */}
                        {toc.length > 0 && (
                            <div className="block lg:hidden mb-8 p-5 rounded-2xl bg-blue-50/70 dark:bg-slate-900 border border-blue-100 dark:border-slate-800">
                                <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-3 flex items-center gap-2">
                                    <List size={16} className="text-blue-600" />
                                    <span>{t('blog.post.tocTitle', 'محتويات المقال:')}</span>
                                </h3>
                                <ul className="space-y-2 text-xs sm:text-sm">
                                    {toc.map((item) => (
                                        <li 
                                            key={item.id} 
                                            className={item.level === 3 ? `${isRTL ? 'mr-4' : 'ml-4'} text-slate-600 dark:text-slate-400` : 'font-semibold text-blue-700 dark:text-blue-400'}
                                        >
                                            <a href={`#${item.id}`} className="hover:underline">
                                                {item.text}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Article HTML Content */}
                        <div
                            ref={contentRef}
                            className="prose prose-lg dark:prose-invert max-w-none 
                                prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-slate-900 dark:prose-headings:text-white
                                prose-h2:text-2xl sm:prose-h2:text-3xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:border-b prose-h2:pb-3 prose-h2:border-slate-200 dark:prose-h2:border-slate-800
                                prose-h3:text-xl sm:prose-h3:text-2xl prose-h3:mt-8 prose-h3:mb-3
                                prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-p:leading-relaxed prose-p:text-base sm:prose-p:text-lg
                                prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-a:underline hover:prose-a:text-blue-700
                                prose-ul:my-4 prose-ol:my-4 prose-li:my-1
                                prose-img:rounded-3xl prose-img:shadow-xl prose-img:my-8
                                prose-blockquote:border-r-4 prose-blockquote:border-blue-600 prose-blockquote:bg-blue-50/50 dark:prose-blockquote:bg-slate-900/50 prose-blockquote:p-4 prose-blockquote:rounded-2xl prose-blockquote:italic"
                            dangerouslySetInnerHTML={{ __html: processedContent }}
                        />

                        {/* Tags Section */}
                        {post.tags && post.tags.length > 0 && (
                            <div className="mt-12 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <Tag size={14} /> {t('blog.post.tagsLabel', 'الوسوم والكلمات المفتاحية:')}
                                </span>
                                {post.tags.map((tag) => (
                                    <Link
                                        key={tag}
                                        to={`/blog?tag=${encodeURIComponent(tag)}`}
                                        className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/40 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-medium transition-colors"
                                    >
                                        #{tag}
                                    </Link>
                                ))}
                            </div>
                        )}

                        {/* Author Bio Box */}
                        <div className="mt-10 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col sm:flex-row items-center sm:items-start gap-5">
                            {post.authorAvatar ? (
                                <img
                                    src={post.authorAvatar}
                                    alt={post.authorName || 'Author'}
                                    className="w-16 h-16 rounded-2xl object-cover shrink-0 shadow-md"
                                />
                            ) : (
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
                                    {(post.authorName || 'A')[0]}
                                </div>
                            )}
                            <div className={`space-y-2 text-center ${isRTL ? 'sm:text-right' : 'sm:text-left'}`}>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                    <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                                        {post.authorName || t('blog.post.defaultAuthor', 'أكاديمية التعليم المتطور (AEC)')}
                                    </h4>
                                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold self-center sm:self-auto">
                                        {t('blog.post.researchTeam', 'فريق البحث والتدريب')}
                                    </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed">
                                    {t('blog.post.teamBio', 'نخبة من الخبراء والاستشاريين المعتمدين دولياً في مجالات إدارة الأزمات، استمرارية الأعمال والأمن المؤسسي والسيبراني بأكاديمية AEC.')}
                                </p>
                            </div>
                        </div>

                        {/* High-Converting Related Training Courses Section */}
                        {post.relatedCourses && post.relatedCourses.length > 0 && (
                            <section className="mt-14 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950 text-white shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
                                <div className="relative z-10 space-y-6">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-2xl bg-blue-600 text-white shadow-lg">
                                            <GraduationCap size={24} />
                                        </div>
                                        <div>
                                            <h3 className="text-xl sm:text-2xl font-black">
                                                {t('blog.recommendedCourses.title', 'الدورات التدريبية الموصى بها لهذا الموضوع')}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-blue-200">
                                                {t('blog.recommendedCourses.subtitle', 'احصل على تدريب عملي وشهادة احترافية معتمدة مرتبطة بمحتوى هذا المقال')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {post.relatedCourses.map((course) => (
                                            <div
                                                key={course._id}
                                                className="bg-white/10 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl p-4 border border-white/10 hover:border-blue-400/50 transition-all flex flex-col justify-between group"
                                            >
                                                <div className="space-y-2">
                                                    {course.image && (
                                                        <div className="h-32 rounded-xl overflow-hidden mb-3">
                                                            <img
                                                                src={course.image}
                                                                alt={course.title}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                            />
                                                        </div>
                                                    )}
                                                    <h4 className="font-bold text-sm text-white group-hover:text-blue-300 transition-colors line-clamp-2 leading-snug">
                                                        {course.title}
                                                    </h4>
                                                    {course.level && (
                                                        <span className="inline-block text-[11px] px-2 py-0.5 rounded bg-white/10 text-blue-200">
                                                            {t('blog.recommendedCourses.level', { level: course.level })}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="pt-4 mt-3 border-t border-white/10 flex items-center justify-between">
                                                    <div className={isRTL ? 'text-right' : 'text-left'}>
                                                        <span className="text-xs text-blue-200 block">
                                                            {t('blog.recommendedCourses.price', 'السعر:')}
                                                        </span>
                                                        <span className="text-sm font-extrabold text-white">
                                                            {course.price ? `${course.price} ${t('blog.recommendedCourses.currency', 'ر.س')}` : t('blog.recommendedCourses.availableForEnroll', 'متاح للتسجيل')}
                                                        </span>
                                                    </div>
                                                    <Link
                                                        to={`/course/${course._id}`}
                                                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition-colors flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <span>{t('blog.recommendedCourses.detailsBtn', 'تفاصيل الدورة')}</span>
                                                        {isRTL ? <ArrowLeft size={13} /> : <ArrowRight size={13} />}
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>

                    {/* Sidebar: Table of Contents & Quick Conversion Card */}
                    <aside className="lg:col-span-4 order-1 lg:order-2 space-y-6">
                        {/* Table of Contents Sticky Widget (Desktop) */}
                        {toc.length > 0 && (
                            <div className="hidden lg:block sticky top-20 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm">
                                    <List size={18} className="text-blue-600" />
                                    <span>{t('blog.post.tocDesktop', 'فهرس المحتويات')}</span>
                                </div>
                                <nav className={`space-y-2 max-h-[60vh] overflow-y-auto ${isRTL ? 'pr-1' : 'pl-1'}`}>
                                    {toc.map((item) => (
                                        <a
                                            key={item.id}
                                            href={`#${item.id}`}
                                            className={`block text-xs transition-colors leading-relaxed py-1 ${
                                                item.level === 3
                                                    ? `${isRTL ? 'mr-4' : 'ml-4'} text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-300`
                                                    : 'font-semibold text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400'
                                            }`}
                                        >
                                            {item.text}
                                        </a>
                                    ))}
                                </nav>
                            </div>
                        )}

                        {/* CTA Widget */}
                        <div className="bg-gradient-to-br from-blue-600 to-indigo-800 rounded-3xl p-6 text-white shadow-xl space-y-4 text-center">
                            <div className="w-12 h-12 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
                                <BookOpen size={24} />
                            </div>
                            <h4 className="font-extrabold text-base">
                                {t('blog.cta.sidebarTitle', 'هل أنت مستعد لنقل مسيرتك المهنية للقمة؟')}
                            </h4>
                            <p className="text-blue-100 text-xs leading-relaxed">
                                {t('blog.cta.sidebarDesc', 'انضم إلى آلاف المتدربين والمهنيين المعتمدين في أكاديمية التعليم المتطور AEC.')}
                            </p>
                            <Link
                                to="/explore"
                                className="block w-full py-2.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs shadow-md transition-transform hover:scale-105"
                            >
                                {t('blog.cta.exploreBtn', 'استكشف جميع الدورات')}
                            </Link>
                        </div>
                    </aside>
                </div>

                {/* Related Articles Section */}
                {relatedPosts && relatedPosts.length > 0 && (
                    <section className="mt-20 pt-10 border-t border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                                {t('blog.relatedPosts.title', 'مقالات ذات صلة قد تهمك')}
                            </h3>
                            <Link
                                to="/blog"
                                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                            >
                                <span>{t('blog.relatedPosts.viewAll', 'تصفح كافة المقالات')}</span>
                                {isRTL ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {relatedPosts.map((rel) => (
                                <Link
                                    key={rel._id}
                                    to={`/blog/${rel.slug}`}
                                    className="group bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all flex flex-col"
                                >
                                    <div className="h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                                        {rel.featuredImage ? (
                                            <img
                                                src={rel.featuredImage}
                                                alt={rel.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-700 to-blue-900 text-white">
                                                <BookOpen size={32} className="opacity-40" />
                                            </div>
                                        )}
                                        {rel.category && (
                                            <span className={`absolute top-2 ${isRTL ? 'right-2' : 'left-2'} px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-blue-600 dark:text-blue-400 text-[11px] font-bold`}>
                                                {getCategoryLabel(rel.category)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                                        <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                                            {rel.title}
                                        </h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                                            {rel.excerpt}
                                        </p>
                                        <div className="pt-2 text-[11px] text-slate-400 flex items-center gap-2">
                                            <Calendar size={12} />
                                            <span>{formatDate(rel.publishedAt || rel.createdAt)}</span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
};

export default BlogDetail;
