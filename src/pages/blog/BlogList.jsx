import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { 
    Search, 
    Calendar, 
    Clock, 
    Eye, 
    Tag, 
    ArrowRight, 
    ArrowLeft, 
    Sparkles, 
    BookOpen, 
    TrendingUp,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
    GraduationCap,
    X
} from 'lucide-react';
import { blogService } from '../../services/new-api';

const DEFAULT_CATEGORIES = [
    'الأمن المؤسسي واستمرارية الأعمال',
    'الأمن السيبراني وتقنية المعلومات',
    'إدارة المشاريع والجودة',
    'القيادة والاستراتيجية',
    'المحاسبة والعلوم المالية',
    'السلامة والصحة المهنية'
];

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

const BlogList = () => {
    const { t } = useTranslation();
    const { isRTL, language } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();

    // Query states from URL
    const currentCategory = searchParams.get('category') || '';
    const currentTag = searchParams.get('tag') || '';
    const currentSearch = searchParams.get('search') || '';
    const currentSort = searchParams.get('sort') || 'newest';
    const currentPage = parseInt(searchParams.get('page') || '1', 10);

    // Component state
    const [posts, setPosts] = useState([]);
    const [featuredPost, setFeaturedPost] = useState(null);
    const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
    const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, pages: 1 });
    const [loading, setLoading] = useState(true);
    const [searchInput, setSearchInput] = useState(currentSearch);

    // Category translation helper
    const getCategoryLabel = useCallback((cat) => {
        if (!cat) return '';
        const mapped = CATEGORY_MAP[cat];
        if (mapped) {
            return isRTL ? mapped.ar : mapped.en;
        }
        return cat;
    }, [isRTL]);

    // Sync SEO meta tags
    useEffect(() => {
        document.title = t('blog.seo.listTitle', 'المدونة الأكاديمية | مقالات وأبحاث مهنية متخصصة - AEC Academy');
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
            metaDesc = document.createElement('meta');
            metaDesc.name = 'description';
            document.head.appendChild(metaDesc);
        }
        metaDesc.content = t('blog.seo.listDesc', 'تصفح أحدث المقالات والدراسات التخصصية في استمرارية الأعمال، الأمن السيبراني، إدارة المشاريع، وتطوير المهارات القيادية مقدمة من خبراء أكاديمية AEC.');

        // Canonical URL
        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = `${window.location.origin}/blog`;
    }, [t, language]);

    // Fetch categories once
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await blogService.getCategories();
                if (res?.success && Array.isArray(res.categories) && res.categories.length > 0) {
                    setCategories(res.categories);
                }
            } catch (err) {
                // Keep default categories fallback
            }
        };
        fetchCategories();
    }, []);

    // Fetch posts
    const fetchPosts = useCallback(async () => {
        try {
            setLoading(true);
            const params = {
                page: currentPage,
                limit: 9,
                category: currentCategory,
                tag: currentTag,
                search: currentSearch,
                sortBy: currentSort
            };
            const res = await blogService.getPosts(params);
            if (res?.success) {
                setPosts(res.posts || []);
                setFeaturedPost(res.featuredPost || null);
                if (res.pagination) {
                    setPagination(res.pagination);
                }
            }
        } catch (err) {
            console.error('Error fetching blog posts:', err);
        } finally {
            setLoading(false);
        }
    }, [currentPage, currentCategory, currentTag, currentSearch, currentSort]);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    // Handle query param updates
    const updateParams = (newParams) => {
        const updated = new URLSearchParams(searchParams);
        Object.entries(newParams).forEach(([key, val]) => {
            if (val === null || val === undefined || val === '') {
                updated.delete(key);
            } else {
                updated.set(key, val);
            }
        });
        setSearchParams(updated);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        updateParams({ search: searchInput.trim(), page: 1 });
    };

    const handleClearFilter = (key) => {
        if (key === 'search') setSearchInput('');
        updateParams({ [key]: '', page: 1 });
    };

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

    return (
        <div 
            dir={isRTL ? 'rtl' : 'ltr'} 
            className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 ${isRTL ? 'font-arabic' : 'font-sans'}`}
        >
            {/* Hero Section */}
            <header className="relative overflow-hidden bg-gradient-to-br from-blue-900 via-[#0b1b4f] to-slate-900 text-white py-16 lg:py-24 border-b border-blue-900/40">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

                <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 max-w-6xl">
                    <div className="text-center max-w-3xl mx-auto space-y-4">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-semibold backdrop-blur-sm shadow-inner">
                            <Sparkles size={14} className="text-blue-400 animate-pulse" />
                            <span>{t('blog.hero.badge', 'مدونة أكاديمية التعليم المتطور (AEC)')}</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight">
                            {t('blog.hero.title', 'مقالات، تحليلات ورؤى مهنية متقدمة')}
                        </h1>
                        <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
                            {t('blog.hero.subtitle', 'دليلك المعرفي الموثوق لتطوير المهارات القيادية، استمرارية الأعمال، الأمن السيبراني، والحصول على أحدث الرؤى في سوق التدريب والشهادات المهنية العالمية.')}
                        </p>

                        {/* Search Bar */}
                        <form onSubmit={handleSearchSubmit} className="pt-4 max-w-2xl mx-auto">
                            <div className="relative flex items-center">
                                <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} text-slate-400 pointer-events-none`} size={20} />
                                <input
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder={t('blog.hero.searchPlaceholder', 'ابحث في مواضيع ومقالات المدونة بالكلمات المفتاحية...')}
                                    className={`w-full ${isRTL ? 'pr-12 pl-32' : 'pl-12 pr-32'} py-3.5 rounded-2xl bg-white/95 dark:bg-slate-900/90 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm backdrop-blur-sm transition-all`}
                                />
                                <button
                                    type="submit"
                                    className={`absolute ${isRTL ? 'left-2' : 'right-2'} px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-colors shadow-md cursor-pointer`}
                                >
                                    {t('blog.hero.searchBtn', 'بحث')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-7xl">
                {/* Active Filters / Tags Bar */}
                {(currentCategory || currentTag || currentSearch) && (
                    <div className="mb-6 p-3.5 bg-blue-50 dark:bg-slate-900/80 rounded-2xl border border-blue-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                            <SlidersHorizontal size={14} /> {t('blog.filters.activeFilters', 'الفلاتر النشطة:')}
                        </span>
                        {currentCategory && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-medium">
                                <span>{t('blog.filters.category', 'القسم:')} {getCategoryLabel(currentCategory)}</span>
                                <button onClick={() => handleClearFilter('category')} className="hover:text-blue-200 cursor-pointer">
                                    <X size={13} />
                                </button>
                            </span>
                        )}
                        {currentTag && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-medium">
                                <Tag size={12} />
                                <span>{t('blog.filters.tag', 'الوسم:')} #{currentTag}</span>
                                <button onClick={() => handleClearFilter('tag')} className="hover:text-indigo-200 cursor-pointer">
                                    <X size={13} />
                                </button>
                            </span>
                        )}
                        {currentSearch && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-700 text-white text-xs font-medium">
                                <Search size={12} />
                                <span>{t('blog.filters.search', 'البحث:')} "{currentSearch}"</span>
                                <button onClick={() => handleClearFilter('search')} className="hover:text-slate-300 cursor-pointer">
                                    <X size={13} />
                                </button>
                            </span>
                        )}
                        <button
                            onClick={() => {
                                setSearchInput('');
                                setSearchParams({});
                            }}
                            className={`text-xs text-red-600 dark:text-red-400 hover:underline ${isRTL ? 'mr-auto' : 'ml-auto'} font-medium cursor-pointer`}
                        >
                            {t('blog.filters.clearAll', 'مسح جميع الفلاتر')}
                        </button>
                    </div>
                )}

                {/* Category Pills & Sort Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-10 pb-4 border-b border-slate-200 dark:border-slate-800">
                    {/* Category Scroll Container */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                        <button
                            onClick={() => updateParams({ category: '', page: 1 })}
                            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                                !currentCategory
                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                            {t('blog.filters.allPosts', 'جميع المقالات')}
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => updateParams({ category: cat, page: 1 })}
                                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                                    currentCategory === cat
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {getCategoryLabel(cat)}
                            </button>
                        ))}
                    </div>

                    {/* Sort Dropdown */}
                    <div className={`flex items-center gap-2 ${isRTL ? 'self-end lg:self-auto' : 'self-start lg:self-auto'} shrink-0`}>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{t('blog.filters.sortBy', 'الترتيب:')}</span>
                        <select
                            value={currentSort}
                            onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                        >
                            <option value="newest">{t('blog.filters.newest', 'الأحدث أولاً')}</option>
                            <option value="oldest">{t('blog.filters.oldest', 'الأقدم أولاً')}</option>
                            <option value="views">{t('blog.filters.views', 'الأكثر قراءة ومشاهَدة')}</option>
                        </select>
                    </div>
                </div>

                {/* Featured Hero Article Banner */}
                {featuredPost && currentPage === 1 && !currentSearch && !currentTag && (
                    <article className="mb-14 relative group rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all duration-300">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-center">
                            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-12 space-y-4 order-2 lg:order-1">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-semibold border border-blue-200 dark:border-blue-900">
                                        <Sparkles size={13} />
                                        {t('blog.post.featuredBadge', 'مقال مميز')}
                                    </span>
                                    {featuredPost.category && (
                                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                            {getCategoryLabel(featuredPost.category)}
                                        </span>
                                    )}
                                </div>

                                <Link to={`/blog/${featuredPost.slug}`}>
                                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                                        {featuredPost.title}
                                    </h2>
                                </Link>

                                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed line-clamp-3">
                                    {featuredPost.excerpt}
                                </p>

                                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    {featuredPost.publishedAt && (
                                        <span className="flex items-center gap-1.5">
                                            <Calendar size={14} className="text-slate-400" />
                                            {formatDate(featuredPost.publishedAt)}
                                        </span>
                                    )}
                                    <span className="flex items-center gap-1.5">
                                        <Clock size={14} className="text-slate-400" />
                                        {t('blog.post.readingTime', { minutes: featuredPost.readingTime || 5 })}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Eye size={14} className="text-slate-400" />
                                        {t('blog.post.views', { count: featuredPost.viewsCount || 0 })}
                                    </span>
                                </div>

                                <div className="pt-2">
                                    <Link
                                        to={`/blog/${featuredPost.slug}`}
                                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-all group-hover:scale-102"
                                    >
                                        <span>{t('blog.post.readFullArticle', 'اقرأ المقال بالكامل')}</span>
                                        {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                                    </Link>
                                </div>
                            </div>

                            <div className="lg:col-span-5 h-64 lg:h-full min-h-[300px] order-1 lg:order-2 overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                                {featuredPost.featuredImage ? (
                                    <img
                                        src={featuredPost.featuredImage}
                                        alt={featuredPost.featuredImageAlt || featuredPost.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        loading="eager"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-800 text-white p-8 text-center">
                                        <BookOpen size={64} className="opacity-40 mb-3" />
                                        <span className="font-bold text-lg opacity-80">AEC Academy</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </article>
                )}

                {/* Loading Skeleton */}
                {loading && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
                                <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full" />
                                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                            </div>
                        ))}
                    </div>
                )}

                {/* Empty State */}
                {!loading && posts.length === 0 && (
                    <div className="text-center py-20 px-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 my-8">
                        <div className="w-20 h-20 mx-auto rounded-full bg-blue-50 dark:bg-slate-800 flex items-center justify-center text-blue-600 mb-4">
                            <BookOpen size={36} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                            {t('blog.empty.title', 'لم يتم العثور على مقالات مطابقة')}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto mb-6">
                            {t('blog.empty.subtitle', 'جرب استخدام كلمات بحث بديلة أو إزالة الفلاتر المحددة لعرض كافة المقالات المنشورة.')}
                        </p>
                        <button
                            onClick={() => {
                                setSearchInput('');
                                setSearchParams({});
                            }}
                            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-md cursor-pointer"
                        >
                            {t('blog.empty.showAllBtn', 'عرض جميع المقالات')}
                        </button>
                    </div>
                )}

                {/* Posts Grid */}
                {!loading && posts.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                        {posts.map((post) => (
                            <article
                                key={post._id}
                                className="group bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
                            >
                                {/* Thumbnail */}
                                <Link to={`/blog/${post.slug}`} className="relative h-52 overflow-hidden bg-slate-100 dark:bg-slate-800 block">
                                    {post.featuredImage ? (
                                        <img
                                            src={post.featuredImage}
                                            alt={post.featuredImageAlt || post.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-700 to-blue-950 text-white p-6 text-center">
                                            <BookOpen size={40} className="opacity-30 mb-2" />
                                            <span className="text-xs font-semibold tracking-wider uppercase opacity-75">
                                                {getCategoryLabel(post.category) || 'AEC Blog'}
                                            </span>
                                        </div>
                                    )}

                                    {/* Category Floating Pill */}
                                    {post.category && (
                                        <span className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} px-3 py-1 rounded-full bg-white/95 dark:bg-slate-900/95 text-blue-600 dark:text-blue-400 text-xs font-bold shadow-md backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50`}>
                                            {getCategoryLabel(post.category)}
                                        </span>
                                    )}
                                </Link>

                                {/* Content */}
                                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                                    <div className="space-y-2.5">
                                        {/* Metadata row */}
                                        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                            <span className="flex items-center gap-1">
                                                <Calendar size={13} />
                                                {formatDate(post.publishedAt || post.createdAt)}
                                            </span>
                                            <span>•</span>
                                            <span className="flex items-center gap-1">
                                                <Clock size={13} />
                                                {t('blog.post.readingTime', { minutes: post.readingTime || 5 })}
                                            </span>
                                            <span>•</span>
                                            <span className="flex items-center gap-1">
                                                <Eye size={13} />
                                                {t('blog.post.views', { count: post.viewsCount || 0 })}
                                            </span>
                                        </div>

                                        {/* Title */}
                                        <Link to={`/blog/${post.slug}`} className="block">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2 leading-relaxed">
                                                {post.title}
                                            </h3>
                                        </Link>

                                        {/* Excerpt */}
                                        <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm line-clamp-3 leading-relaxed">
                                            {post.excerpt}
                                        </p>
                                    </div>

                                    {/* Footer / Author & Read More */}
                                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            {post.authorAvatar ? (
                                                <img
                                                    src={post.authorAvatar}
                                                    alt={post.authorName || 'Author'}
                                                    className="w-7 h-7 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 flex items-center justify-center text-xs font-bold">
                                                    {(post.authorName || 'A')[0]}
                                                </div>
                                            )}
                                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                                                {post.authorName || t('blog.post.defaultAuthor', 'أكاديمية AEC')}
                                            </span>
                                        </div>

                                        <Link
                                            to={`/blog/${post.slug}`}
                                            className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300"
                                        >
                                            <span>{t('blog.post.readMore', 'اقرأ المزيد')}</span>
                                            {isRTL ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* Pagination Controls */}
                {pagination.pages > 1 && (
                    <div className="mt-14 flex items-center justify-center gap-2">
                        <button
                            onClick={() => updateParams({ page: Math.max(1, currentPage - 1) })}
                            disabled={currentPage <= 1}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label="Previous Page"
                        >
                            {isRTL ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                        </button>

                        {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((pageNum) => (
                            <button
                                key={pageNum}
                                onClick={() => updateParams({ page: pageNum })}
                                className={`w-10 h-10 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                                    currentPage === pageNum
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {pageNum}
                            </button>
                        ))}

                        <button
                            onClick={() => updateParams({ page: Math.min(pagination.pages, currentPage + 1) })}
                            disabled={currentPage >= pagination.pages}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label="Next Page"
                        >
                            {isRTL ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                        </button>
                    </div>
                )}

                {/* SEO Training Conversion CTA Banner */}
                <section className="mt-20 relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 text-white p-8 sm:p-12 shadow-2xl">
                    <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                        <div className={`space-y-3 max-w-2xl text-center ${isRTL ? 'md:text-right' : 'md:text-left'}`}>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-sm">
                                <GraduationCap size={14} />
                                <span>{t('blog.cta.badge', 'انطلق نحو الاحتراف مع AEC Academy')}</span>
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-extrabold leading-snug">
                                {t('blog.cta.title', 'هل ترغب في تطبيق هذه المعرفة عملياً والحصول على شهادة معتمدة عالمياً؟')}
                            </h2>
                            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
                                {t('blog.cta.subtitle', 'اكتشف مساراتنا التدريبية الاحترافية والشهادات الدولية في الأمن المؤسسي، استمرارية الأعمال وإدارة المخاطر بإشراف نخبة من الخبراء الدوليين.')}
                            </p>
                        </div>
                        <div className="shrink-0 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                            <Link
                                to="/explore"
                                className="px-7 py-3.5 rounded-2xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm text-center shadow-lg transition-transform hover:scale-105"
                            >
                                {t('blog.cta.browseCourses', 'تصفح جميع الدورات التدريبية')}
                            </Link>
                            <Link
                                to="/contact"
                                className="px-7 py-3.5 rounded-2xl bg-blue-800/80 hover:bg-blue-800 border border-white/20 text-white font-bold text-sm text-center transition-all"
                            >
                                {t('blog.cta.freeConsultation', 'استشارة تدريبية مجانية')}
                            </Link>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
};

export default BlogList;
