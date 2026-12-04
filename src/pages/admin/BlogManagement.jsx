import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
    FileText,
    Plus,
    Search,
    Filter,
    Eye,
    Edit3,
    Trash2,
    Globe,
    CheckCircle2,
    Clock,
    AlertCircle,
    TrendingUp,
    Layers,
    Share2,
    Calendar,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    RefreshCw,
    X,
    Sparkles
} from 'lucide-react';
import { adminBlogService } from '../../services/new-api';

const BlogManagement = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const navigate = useNavigate();

    // Data states
    const [posts, setPosts] = useState([]);
    const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0, totalViews: 0 });
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters and pagination
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });

    // Modals
    const [deleteModal, setDeleteModal] = useState({ open: false, postId: null, postTitle: '' });
    const [actionLoading, setActionLoading] = useState(false);

    // Fetch posts
    const fetchPosts = useCallback(async () => {
        try {
            setLoading(true);
            const params = {
                page,
                limit: 10,
                search: search.trim() || undefined,
                status: statusFilter !== 'all' ? statusFilter : undefined,
                category: categoryFilter !== 'all' ? categoryFilter : undefined,
                sortBy
            };

            const res = await adminBlogService.getPosts(params);
            if (res?.success) {
                setPosts(res.posts || []);
                if (res.stats) setStats(res.stats);
                if (res.categories) setCategories(res.categories);
                if (res.pagination) setPagination(res.pagination);
            }
        } catch (err) {
            console.error('Error fetching admin blog posts:', err);
            toast.error('فشل في تحميل المقالات، يرجى المحاولة لاحقاً');
        } finally {
            setLoading(false);
        }
    }, [page, search, statusFilter, categoryFilter, sortBy]);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    // Toggle status (draft <-> published)
    const handleToggleStatus = async (post) => {
        const newStatus = post.status === 'published' ? 'draft' : 'published';
        try {
            setActionLoading(true);
            const res = await adminBlogService.toggleStatus(post._id, newStatus);
            if (res?.success) {
                toast.success(newStatus === 'published' ? 'تم نشر المقال بنجاح' : 'تم تحويل المقال إلى مسودة');
                // Optimistic update
                setPosts(prev => prev.map(p => p._id === post._id ? { ...p, status: newStatus } : p));
                // Refresh stats
                fetchPosts();
            }
        } catch (err) {
            console.error('Error toggling status:', err);
            toast.error('حدث خطأ أثناء تعديل حالة المقال');
        } finally {
            setActionLoading(false);
        }
    };

    // Delete post
    const handleDeleteConfirm = async () => {
        if (!deleteModal.postId) return;
        try {
            setActionLoading(true);
            const res = await adminBlogService.deletePost(deleteModal.postId);
            if (res?.success) {
                toast.success('تم حذف المقال بنجاح');
                setDeleteModal({ open: false, postId: null, postTitle: '' });
                fetchPosts();
            }
        } catch (err) {
            console.error('Error deleting post:', err);
            toast.error('فشل في حذف المقال');
        } finally {
            setActionLoading(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            return new Intl.DateTimeFormat('ar-SA', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            }).format(new Date(dateString));
        } catch {
            return dateString;
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-8 font-arabic">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                        <FileText className="text-blue-600" size={28} />
                        <span>إدارة المدونة والمقالات (SEO)</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                        أنشئ مقالات متوافقة مع محركات البحث SEO، اربطها بالدورات التدريبية لجذب المزيد من الزوار وتحويلهم إلى طلاب.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={fetchPosts}
                        className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors shadow-sm"
                        title="تحديث البيانات"
                    >
                        <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    </button>

                    <Link
                        to="/admin/blog/create"
                        className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
                    >
                        <Plus size={18} />
                        <span>إضافة مقال جديد</span>
                    </Link>
                </div>
            </div>

            {/* KPI Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <FileText size={28} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي المقالات</span>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.total || 0}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 size={28} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">المقالات المنشورة</span>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.published || 0}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Clock size={28} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">المسودات</span>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.drafts || 0}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                        <Eye size={28} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي القراءات</span>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.totalViews || 0}</h3>
                    </div>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {/* Search Input */}
                    <div className="md:col-span-5 relative">
                        <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="بحث بعنوان المقال أو المحتوى أو الكلمات الدلالية..."
                            className="w-full pr-10 pl-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* Status Filter */}
                    <div className="md:col-span-3">
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="all">كافة الحالات (الكل)</option>
                            <option value="published">منشور فقط (Published)</option>
                            <option value="draft">مسودة فقط (Draft)</option>
                        </select>
                    </div>

                    {/* Category Filter */}
                    <div className="md:col-span-2">
                        <select
                            value={categoryFilter}
                            onChange={(e) => {
                                setCategoryFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="all">كافة الأقسام</option>
                            {categories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    {/* Sort */}
                    <div className="md:col-span-2">
                        <select
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value);
                                setPage(1);
                            }}
                            className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="newest">الأحدث</option>
                            <option value="oldest">الأقدم</option>
                            <option value="views">الأعلى قراءة</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Articles Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800 text-xs">
                            <tr>
                                <th className="p-4">المقال والصورة</th>
                                <th className="p-4">القسم</th>
                                <th className="p-4">الحالة</th>
                                <th className="p-4">القراءات</th>
                                <th className="p-4">تاريخ النشر</th>
                                <th className="p-4 text-center">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-slate-400">
                                        <div className="flex items-center justify-center gap-2">
                                            <RefreshCw size={18} className="animate-spin text-blue-600" />
                                            <span>جاري تحميل المقالات...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : posts.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-12 text-center text-slate-500 dark:text-slate-400">
                                        <FileText size={40} className="mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                                        <p className="font-bold">لم يتم العثور على أي مقالات مطابقة</p>
                                        <p className="text-xs text-slate-400 mt-1">ابدأ بإنشاء مقال جديد لتعزيز تصدر الموقع في محركات البحث</p>
                                        <Link
                                            to="/admin/blog/create"
                                            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md"
                                        >
                                            <Plus size={14} /> إضافة أول مقال
                                        </Link>
                                    </td>
                                </tr>
                            ) : (
                                posts.map((post) => (
                                    <tr key={post._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                        {/* Post Title & Thumbnail */}
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700">
                                                    {post.featuredImage ? (
                                                        <img
                                                            src={post.featuredImage}
                                                            alt={post.title}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                            <FileText size={20} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="space-y-1 max-w-sm">
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-slate-900 dark:text-white line-clamp-1 leading-snug">
                                                            {post.title}
                                                        </h4>
                                                        {post.isFeatured && (
                                                            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-[10px] font-bold shrink-0">
                                                                مميز
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-400 font-mono dir-ltr truncate">
                                                        /blog/{post.slug}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Category */}
                                        <td className="p-4 whitespace-nowrap">
                                            <span className="inline-block px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium">
                                                {post.category || 'عام'}
                                            </span>
                                        </td>

                                        {/* Status */}
                                        <td className="p-4 whitespace-nowrap">
                                            <button
                                                onClick={() => handleToggleStatus(post)}
                                                disabled={actionLoading}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                                    post.status === 'published'
                                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200'
                                                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 hover:bg-amber-200'
                                                }`}
                                                title="اضغط للتبديل بين النشر والمسودة"
                                            >
                                                {post.status === 'published' ? (
                                                    <>
                                                        <CheckCircle2 size={13} />
                                                        <span>منشور</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Clock size={13} />
                                                        <span>مسودة</span>
                                                    </>
                                                )}
                                            </button>
                                        </td>

                                        {/* Views */}
                                        <td className="p-4 whitespace-nowrap">
                                            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                                                <Eye size={14} className="text-slate-400" />
                                                <span className="font-bold">{post.viewsCount || 0}</span>
                                            </div>
                                        </td>

                                        {/* Date */}
                                        <td className="p-4 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                                            {formatDate(post.publishedAt || post.createdAt)}
                                        </td>

                                        {/* Actions */}
                                        <td className="p-4 whitespace-nowrap text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {/* View live */}
                                                <Link
                                                    to={`/blog/${post.slug}`}
                                                    target="_blank"
                                                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                                    title="معاينة المقال في الموقع"
                                                >
                                                    <ExternalLink size={16} />
                                                </Link>

                                                {/* Edit */}
                                                <Link
                                                    to={`/admin/blog/edit/${post._id}`}
                                                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                    title="تعديل المقال"
                                                >
                                                    <Edit3 size={16} />
                                                </Link>

                                                {/* Delete */}
                                                <button
                                                    onClick={() => setDeleteModal({ open: true, postId: post._id, postTitle: post.title })}
                                                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                    title="حذف المقال"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-xs text-slate-500">
                            عرض الصفحة {pagination.page} من إجمالي {pagination.pages} صفحة ({pagination.total} مقال)
                        </span>

                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page <= 1}
                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
                            >
                                {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                            </button>

                            <button
                                onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                                disabled={page >= pagination.pages}
                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
                            >
                                {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {deleteModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-500 flex items-center justify-center mx-auto">
                            <AlertCircle size={28} />
                        </div>
                        <div className="text-center space-y-2">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">هل أنت متأكد من حذف هذا المقال؟</h3>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                سيتم حذف مقال <span className="font-semibold text-slate-800 dark:text-slate-200">"{deleteModal.postTitle}"</span> نهائياً ولن يمكن استعادته مجدداً.
                            </p>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                onClick={() => setDeleteModal({ open: false, postId: null, postTitle: '' })}
                                disabled={actionLoading}
                                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 transition-colors"
                            >
                                إلغاء
                            </button>
                            <button
                                onClick={handleDeleteConfirm}
                                disabled={actionLoading}
                                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors shadow-md shadow-red-500/20"
                            >
                                {actionLoading ? 'جاري الحذف...' : 'تأكيد الحذف'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BlogManagement;
