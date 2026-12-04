import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import {
    Save,
    ArrowLeft,
    ArrowRight,
    Globe,
    Search,
    Image as ImageIcon,
    Tag,
    Layers,
    BookOpen,
    Eye,
    Sparkles,
    CheckCircle2,
    Clock,
    AlertCircle,
    X,
    Plus,
    RefreshCw,
    Link as LinkIcon
} from 'lucide-react';
import { adminBlogService, courseService } from '../../services/new-api';
import FileUpload from '../../components/shared/FileUpload/FileUpload';

const PREDEFINED_CATEGORIES = [
    'الأمن المؤسسي واستمرارية الأعمال',
    'الأمن السيبراني وتقنية المعلومات',
    'إدارة المشاريع والجودة',
    'القيادة والاستراتيجية',
    'المحاسبة والعلوم المالية',
    'السلامة والصحة المهنية'
];

const BlogEditor = () => {
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';

    // Form state
    const [title, setTitle] = useState('');
    const [slug, setSlug] = useState('');
    const [autoSlug, setAutoSlug] = useState(!isEditMode);
    const [excerpt, setExcerpt] = useState('');
    const [content, setContent] = useState('');
    const [category, setCategory] = useState(PREDEFINED_CATEGORIES[0]);
    const [customCategory, setCustomCategory] = useState('');
    const [featuredImage, setFeaturedImage] = useState('');
    const [featuredImageAlt, setFeaturedImageAlt] = useState('');
    const [tags, setTags] = useState([]);
    const [tagInput, setTagInput] = useState('');
    const [isFeatured, setIsFeatured] = useState(false);
    const [status, setStatus] = useState('published');
    const [readingTime, setReadingTime] = useState(5);

    // Related courses
    const [allCourses, setAllCourses] = useState([]);
    const [selectedCourses, setSelectedCourses] = useState([]);

    // SEO Meta state
    const [metaTitle, setMetaTitle] = useState('');
    const [metaDescription, setMetaDescription] = useState('');
    const [metaKeywords, setMetaKeywords] = useState('');
    const [canonicalUrl, setCanonicalUrl] = useState('');

    // Status & loaders
    const [loading, setLoading] = useState(isEditMode);
    const [submitting, setSubmitting] = useState(false);

    // Quill toolbar configuration
    const quillModules = useMemo(() => ({
        toolbar: [
            [{ header: [1, 2, 3, 4, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ align: [] }, { direction: 'rtl' }],
            ['link', 'image', 'code-block'],
            ['clean']
        ]
    }), []);

    const quillFormats = [
        'header',
        'bold', 'italic', 'underline', 'strike', 'blockquote',
        'list', 'bullet',
        'align', 'direction',
        'link', 'image', 'code-block'
    ];

    // Auto-generate clean slug from title
    const generateCleanSlug = (text) => {
        return text
            .toString()
            .toLowerCase()
            .trim()
            .replace(/[\s\-_]+/g, '-')
            .replace(/[^\w\u0621-\u064A\-]/g, '')
            .replace(/\-\-+/g, '-')
            .replace(/^-+/, '')
            .replace(/-+$/, '');
    };

    // When title changes and autoSlug is active
    const handleTitleChange = (e) => {
        const newTitle = e.target.value;
        setTitle(newTitle);
        if (autoSlug) {
            setSlug(generateCleanSlug(newTitle));
        }
        if (!metaTitle) {
            // suggest default metaTitle
        }
    };

    // Fetch platform courses for related courses selector
    useEffect(() => {
        const loadCourses = async () => {
            try {
                const res = await courseService.getAllCourses({ limit: 100 });
                if (res?.courses) {
                    setAllCourses(res.courses);
                } else if (Array.isArray(res)) {
                    setAllCourses(res);
                }
            } catch (err) {
                console.error('Error fetching courses for blog editor:', err);
            }
        };
        loadCourses();
    }, []);

    // Load existing post if edit mode
    useEffect(() => {
        if (!isEditMode) return;
        const fetchPost = async () => {
            try {
                setLoading(true);
                const res = await adminBlogService.getPostById(id);
                if (res?.success && res.post) {
                    const p = res.post;
                    setTitle(p.title || '');
                    setSlug(p.slug || '');
                    setAutoSlug(false);
                    setExcerpt(p.excerpt || '');
                    setContent(p.content || '');
                    if (PREDEFINED_CATEGORIES.includes(p.category)) {
                        setCategory(p.category);
                    } else if (p.category) {
                        setCategory('custom');
                        setCustomCategory(p.category);
                    }
                    setFeaturedImage(p.featuredImage || '');
                    setFeaturedImageAlt(p.featuredImageAlt || '');
                    setTags(p.tags || []);
                    setIsFeatured(Boolean(p.isFeatured));
                    setStatus(p.status || 'published');
                    setReadingTime(p.readingTime || 5);
                    setSelectedCourses(
                        (p.relatedCourses || []).map(c => typeof c === 'object' ? c._id : c)
                    );
                    setMetaTitle(p.metaTitle || '');
                    setMetaDescription(p.metaDescription || '');
                    setMetaKeywords(p.metaKeywords || '');
                    setCanonicalUrl(p.canonicalUrl || '');
                } else {
                    toast.error('لم يتم العثور على المقال المطلوب');
                    navigate('/admin/blog');
                }
            } catch (err) {
                console.error('Error loading post:', err);
                toast.error('فشل في تحميل بيانات المقال');
            } finally {
                setLoading(false);
            }
        };
        fetchPost();
    }, [id, isEditMode, navigate]);

    // Handle tag additions
    const handleAddTag = (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const cleanTag = tagInput.trim().replace(/^#/, '');
            if (cleanTag && !tags.includes(cleanTag)) {
                setTags([...tags, cleanTag]);
            }
            setTagInput('');
        }
    };

    const handleRemoveTag = (tagToRemove) => {
        setTags(tags.filter(t => t !== tagToRemove));
    };

    // Handle course selection toggle
    const handleToggleCourse = (courseId) => {
        if (selectedCourses.includes(courseId)) {
            setSelectedCourses(selectedCourses.filter(cid => cid !== courseId));
        } else {
            setSelectedCourses([...selectedCourses, courseId]);
        }
    };

    // Save / Submit handler
    const handleSubmit = async (submitStatus) => {
        if (!title.trim()) {
            toast.warning('يرجى إدخال عنوان المقال');
            return;
        }
        if (!excerpt.trim()) {
            toast.warning('يرجى إدخال ملخص مختصر للمقال');
            return;
        }
        if (!content.trim() || content === '<p><br></p>') {
            toast.warning('يرجى كتابة محتوى المقال');
            return;
        }

        const effectiveCategory = category === 'custom' ? customCategory.trim() : category;

        const postPayload = {
            title: title.trim(),
            slug: slug.trim() || undefined,
            excerpt: excerpt.trim(),
            content,
            category: effectiveCategory || 'عام',
            featuredImage: featuredImage.trim(),
            featuredImageAlt: featuredImageAlt.trim(),
            tags,
            isFeatured,
            status: submitStatus || status,
            relatedCourses: selectedCourses,
            metaTitle: metaTitle.trim(),
            metaDescription: metaDescription.trim(),
            metaKeywords: metaKeywords.trim(),
            canonicalUrl: canonicalUrl.trim()
        };

        try {
            setSubmitting(true);
            if (isEditMode) {
                const res = await adminBlogService.updatePost(id, postPayload);
                if (res?.success) {
                    toast.success('تم تحديث المقال بنجاح!');
                    navigate('/admin/blog');
                }
            } else {
                const res = await adminBlogService.createPost(postPayload);
                if (res?.success) {
                    toast.success('تم إنشاء المقال بنجاح!');
                    navigate('/admin/blog');
                }
            }
        } catch (err) {
            console.error('Error saving post:', err);
            const msg = err.response?.data?.message || 'حدث خطأ أثناء حفظ المقال';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    // SERP Preview Values
    const serpTitle = metaTitle || title || 'عنوان المقال الأكاديمي';
    const serpSnippet = metaDescription || excerpt || 'وصف المقال الذي سيظهر في نتائج بحث جوجل لجذب الزوار...';
    const serpSlug = slug || 'post-slug';

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center min-h-[400px]">
                <div className="flex items-center gap-3 text-slate-500">
                    <RefreshCw size={24} className="animate-spin text-blue-600" />
                    <span>جاري تحميل بيانات المقال...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-8 font-arabic max-w-7xl mx-auto">
            {/* Top Action Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3">
                    <Link
                        to="/admin/blog"
                        className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 transition-colors shadow-sm"
                        title="العودة لقائمة المقالات"
                    >
                        {isRtl ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
                    </Link>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                            {isEditMode ? 'تعديل المقال الأكاديمي' : 'إنشاء مقال جديد متوافق مع SEO'}
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            أدخل تفاصيل المقال، الصورة البارزة، والكلمات المفتاحية لتحسين الظهور في محركات البحث
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                        type="button"
                        onClick={() => handleSubmit('draft')}
                        disabled={submitting}
                        className="px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-bold shadow-sm transition-all"
                    >
                        حفظ كمسودة
                    </button>
                    <button
                        type="button"
                        onClick={() => handleSubmit('published')}
                        disabled={submitting}
                        className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2"
                    >
                        <Save size={16} />
                        <span>{submitting ? 'جاري الحفظ...' : isEditMode ? 'تحديث ونشر' : 'نشر المقال'}</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Main Content Form Column (8 cols) */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Basic Info Card */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <BookOpen size={18} className="text-blue-600" />
                            <span>المحتوى الأساسي للمقال</span>
                        </h2>

                        {/* Title */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                عنوان المقال <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={handleTitleChange}
                                placeholder="مثال: الدليل الشامل في إدارة المخاطر المؤسسية وفق المعايير الدولية"
                                className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        {/* SEO Slug */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                    الرابط الدائم المخصص (Slug) <span className="text-red-500">*</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAutoSlug(!autoSlug);
                                        if (!autoSlug) setSlug(generateCleanSlug(title));
                                    }}
                                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                    {autoSlug ? 'تعديل الرابط يدوياً' : 'توليد تلقائي من العنوان'}
                                </button>
                            </div>
                            <div className="relative flex items-center">
                                <span className="absolute right-3 text-xs text-slate-400 font-mono pointer-events-none">
                                    /blog/
                                </span>
                                <input
                                    type="text"
                                    value={slug}
                                    onChange={(e) => {
                                        setAutoSlug(false);
                                        setSlug(e.target.value);
                                    }}
                                    placeholder="enterprise-risk-management-guide"
                                    className="w-full pr-16 pl-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <p className="text-[11px] text-slate-400">
                                يفضل استخدام كلمات مفتاحية واضحة تفصلها شرطة (-) لدعم الأرشفة في جوجل.
                            </p>
                        </div>

                        {/* Excerpt */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                    ملخص المقال (Excerpt) <span className="text-red-500">*</span>
                                </label>
                                <span className={`text-[11px] ${excerpt.length > 250 ? 'text-amber-500' : 'text-slate-400'}`}>
                                    {excerpt.length} حرف
                                </span>
                            </div>
                            <textarea
                                value={excerpt}
                                onChange={(e) => setExcerpt(e.target.value)}
                                rows={3}
                                placeholder="مقدمة أو ملخص سريع يظهر في بطاقات التصفح ونتائج البحث لجذب القارئ..."
                                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                            />
                        </div>

                        {/* Rich Content Editor */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                نص المقال والمحتوى التحريري <span className="text-red-500">*</span>
                            </label>
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-800">
                                <ReactQuill
                                    theme="snow"
                                    value={content}
                                    onChange={setContent}
                                    modules={quillModules}
                                    formats={quillFormats}
                                    placeholder="اكتب محتوى المقال بتنسيق احترافي... يمكنك إدراج عناوين رئيسية (H2, H3)، صور، روابط، وقوائم نقطية."
                                    className="min-h-[350px]"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SEO & Google SERP Simulator Card */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <Globe size={18} className="text-emerald-600" />
                                <span>إعدادات تحسين محركات البحث (SEO Settings)</span>
                            </h2>
                            <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 font-bold">
                                معايير جوجل 2026
                            </span>
                        </div>

                        {/* Google Search Live Preview (SERP Simulator) */}
                        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-2">
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                                    G
                                </div>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    معاينة نتيجة المقال على Google (SERP Preview):
                                </span>
                            </div>

                            <div className="pt-2 text-right dir-rtl font-sans space-y-1">
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-mono">
                                    <span>https://aectraining.com.sa</span>
                                    <span>›</span>
                                    <span>blog</span>
                                    <span>›</span>
                                    <span className="text-slate-700 dark:text-slate-300">{serpSlug}</span>
                                </div>
                                <h3 className="text-base sm:text-lg font-medium text-[#1a0dab] dark:text-[#8ab4f8] hover:underline cursor-pointer line-clamp-1 leading-snug">
                                    {serpTitle}
                                </h3>
                                <p className="text-xs sm:text-sm text-[#4d5156] dark:text-[#bdc1c6] line-clamp-2 leading-relaxed">
                                    {serpSnippet}
                                </p>
                            </div>
                        </div>

                        {/* Meta Title */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                    عنوان الميتا (Meta Title)
                                </label>
                                <span className={`text-[11px] font-mono ${metaTitle.length > 60 ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                                    {metaTitle.length}/60 حرف (الموصى به 50 - 60)
                                </span>
                            </div>
                            <input
                                type="text"
                                value={metaTitle}
                                onChange={(e) => setMetaTitle(e.target.value)}
                                placeholder="اتركه فارغاً ليتم استخدام عنوان المقال تلقائياً..."
                                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        {/* Meta Description */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                    وصف الميتا (Meta Description)
                                </label>
                                <span className={`text-[11px] font-mono ${metaDescription.length > 160 ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                                    {metaDescription.length}/160 حرف (الموصى به 150 - 160)
                                </span>
                            </div>
                            <textarea
                                value={metaDescription}
                                onChange={(e) => setMetaDescription(e.target.value)}
                                rows={2}
                                placeholder="اتركه فارغاً ليتم استخدام ملخص المقال تلقائياً..."
                                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        {/* Meta Keywords & Canonical */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                    الكلمات المفتاحية للمحركات (Meta Keywords)
                                </label>
                                <input
                                    type="text"
                                    value={metaKeywords}
                                    onChange={(e) => setMetaKeywords(e.target.value)}
                                    placeholder="أمن مؤسسي, استمرارية أعمال, شهادات معتمدة"
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                    الرابط الأساسي (Canonical URL - اختياري)
                                </label>
                                <input
                                    type="text"
                                    value={canonicalUrl}
                                    onChange={(e) => setCanonicalUrl(e.target.value)}
                                    placeholder="https://aectraining.com.sa/blog/slug"
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Configuration Column (4 cols) */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Publishing & Category Settings */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                            بيانات النشر والتصنيف
                        </h3>

                        {/* Status Switch */}
                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                حالة المقال
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setStatus('published')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                        status === 'published'
                                            ? 'bg-emerald-600 text-white shadow-md'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                    }`}
                                >
                                    <CheckCircle2 size={14} />
                                    <span>منشور (Live)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatus('draft')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                                        status === 'draft'
                                            ? 'bg-amber-600 text-white shadow-md'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                    }`}
                                >
                                    <Clock size={14} />
                                    <span>مسودة (Draft)</span>
                                </button>
                            </div>
                        </div>

                        {/* Category */}
                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                قسم المقال (Category) <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                {PREDEFINED_CATEGORIES.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                                <option value="custom">+ كتابة قسم جديد...</option>
                            </select>

                            {category === 'custom' && (
                                <input
                                    type="text"
                                    value={customCategory}
                                    onChange={(e) => setCustomCategory(e.target.value)}
                                    placeholder="اكتب اسم القسم المخصص..."
                                    className="w-full mt-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                                />
                            )}
                        </div>

                        {/* Featured Post Flag */}
                        <label className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isFeatured}
                                onChange={(e) => setIsFeatured(e.target.checked)}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                            />
                            <div className="text-right">
                                <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                                    تثبيت كمقال مميز في الواجهة
                                </span>
                                <span className="text-[11px] text-slate-400">
                                    يظهر في البانر العريض أعلى صفحة المدونة
                                </span>
                            </div>
                        </label>
                    </div>

                    {/* Featured Image & Alt */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                            <ImageIcon size={16} className="text-blue-600" />
                            <span>الصورة البارزة (Cover Image)</span>
                        </h3>

                        {/* File Upload Component */}
                        <FileUpload
                            accept="image/*"
                            folder="blog"
                            value={featuredImage}
                            onUploadSuccess={(res) => {
                                const url = res.url || res.result || res;
                                setFeaturedImage(url);
                                toast.success('تم رفع الصورة بنجاح');
                            }}
                            onUploadError={(err) => {
                                toast.error('فشل في رفع الصورة');
                            }}
                            label="رفع صورة المقال"
                            dragDropLabel="أو اسحب وأفلت الصورة هنا"
                            helperText="PNG, JPG, WEBP (حجم مثالي 1200x630px)"
                        />

                        {/* Alt text for Google Images */}
                        <div className="space-y-1 pt-2">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                النص البديل للصورة (SEO Alt Text) <span className="text-emerald-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={featuredImageAlt}
                                onChange={(e) => setFeaturedImageAlt(e.target.value)}
                                placeholder="وصف دقيق للصورة لمحركات البحث وضعاف البصر..."
                                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                            />
                        </div>
                    </div>

                    {/* Tags Manager */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                            <Tag size={16} className="text-indigo-600" />
                            <span>الوسوم والكلمات الدلالية</span>
                        </h3>

                        <div className="relative">
                            <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={handleAddTag}
                                placeholder="اكتب الوسم ثم اضغط Enter..."
                                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                            />
                        </div>

                        {tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold"
                                    >
                                        <span>#{tag}</span>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveTag(tag)}
                                            className="hover:text-red-500"
                                        >
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Related Courses (Conversion Generator) */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                        <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <Sparkles size={16} className="text-blue-600" />
                                <span>الدورات التدريبية المرتبطة بالمقال</span>
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                حدد الدورات التي تظهر أسفل المقال لتحويل القراء إلى طلاب مسجلين
                            </p>
                        </div>

                        <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                            {allCourses.length === 0 ? (
                                <p className="text-xs text-slate-400 py-3 text-center">جاري تحميل الدورات...</p>
                            ) : (
                                allCourses.map((c) => {
                                    const isSelected = selectedCourses.includes(c._id);
                                    return (
                                        <div
                                            key={c._id}
                                            onClick={() => handleToggleCourse(c._id)}
                                            className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                                                isSelected
                                                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-900 dark:text-blue-200'
                                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-400'}`}>
                                                    {isSelected && <CheckCircle2 size={10} />}
                                                </div>
                                                <span className="truncate font-medium">{c.title}</span>
                                            </div>
                                            {c.price && (
                                                <span className="text-[11px] font-bold text-slate-500 shrink-0">
                                                    {c.price} ر.س
                                                </span>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BlogEditor;
