import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
    Star,
    CheckCircle2,
    XCircle,
    Trash2,
    Clock,
    Search,
    Filter,
    ExternalLink,
    RefreshCw,
    BookOpen,
    User,
    AlertCircle,
    ShieldCheck,
    MessageSquare,
    ChevronLeft,
    ChevronRight,
    Sparkles
} from 'lucide-react';
import { adminReviewService } from '../../services/new-api';

const AdminReviews = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';

    // State
    const [reviews, setReviews] = useState([]);
    const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Filters & Pagination
    const [statusFilter, setStatusFilter] = useState('all'); // all, pending, approved, rejected
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });

    // Delete modal
    const [deleteModal, setDeleteModal] = useState({ open: false, courseId: null, ratingId: null, studentName: '' });

    // Fetch reviews
    const fetchReviews = useCallback(async () => {
        try {
            setLoading(true);
            const res = await adminReviewService.getAllReviews({
                status: statusFilter,
                search: search.trim() || undefined,
                page,
                limit: 15
            });

            if (res?.success) {
                setReviews(res.reviews || []);
                if (res.stats) setStats(res.stats);
                if (res.pagination) setPagination(res.pagination);
            }
        } catch (err) {
            console.error('Error fetching admin reviews:', err);
            toast.error(isRtl ? 'فشل في تحميل التقييمات' : 'Failed to load reviews');
        } finally {
            setLoading(false);
        }
    }, [statusFilter, search, page, isRtl]);

    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);

    // Handle status change (approve / reject)
    const handleStatusChange = async (courseId, ratingId, newStatus) => {
        try {
            setActionLoading(true);
            const res = await adminReviewService.updateReviewStatus(courseId, ratingId, newStatus);
            if (res?.success) {
                toast.success(
                    newStatus === 'approved'
                        ? (isRtl ? 'تمت الموافقة على التقييم وسيظهر في صفحة الدورة' : 'Review approved and published')
                        : (isRtl ? 'تم رفض التقييم بنجاح' : 'Review rejected')
                );
                // Optimistic local update
                setReviews(prev => prev.map(r => r._id === ratingId ? { ...r, status: newStatus } : r));
                // Refresh stats
                fetchReviews();
            }
        } catch (err) {
            console.error('Error updating review status:', err);
            toast.error(isRtl ? 'فشل في تحديث حالة التقييم' : 'Failed to update review status');
        } finally {
            setActionLoading(false);
        }
    };

    // Handle review delete
    const handleDeleteReview = async () => {
        if (!deleteModal.courseId || !deleteModal.ratingId) return;
        try {
            setActionLoading(true);
            const res = await adminReviewService.deleteReview(deleteModal.courseId, deleteModal.ratingId);
            if (res?.success) {
                toast.success(isRtl ? 'تم حذف التقييم بنجاح' : 'Review deleted successfully');
                setDeleteModal({ open: false, courseId: null, ratingId: null, studentName: '' });
                fetchReviews();
            }
        } catch (err) {
            console.error('Error deleting review:', err);
            toast.error(isRtl ? 'فشل في حذف التقييم' : 'Failed to delete review');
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
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-2xl shadow-sm">
                        <Star size={26} className="fill-amber-500 text-amber-500" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            إدارة واعتماد تقييمات الدورات
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
                            مراجعة واعتماد تقييمات الطلاب المشتركين قبل ظهورها للعموم على صفحات الدورات التدريبية
                        </p>
                    </div>
                </div>

                <button
                    onClick={fetchReviews}
                    disabled={loading}
                    className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors shadow-sm self-end sm:self-auto flex items-center gap-2 text-xs font-bold"
                    title="تحديث القائمة"
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin text-blue-600' : ''} />
                    <span>تحديث</span>
                </button>
            </div>

            {/* KPI Stats Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {/* Total */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <MessageSquare size={26} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">إجمالي التقييمات</span>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.total || 0}</h3>
                    </div>
                </div>

                {/* Pending (Needs approval) */}
                <div 
                    onClick={() => { setStatusFilter('pending'); setPage(1); }}
                    className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border transition-all cursor-pointer shadow-sm flex items-center gap-4 ${
                        statusFilter === 'pending' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-amber-300'
                    }`}
                >
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center relative">
                        <Clock size={26} />
                        {stats.pending > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center animate-pulse">
                                {stats.pending}
                            </span>
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">بانتظار الموافقة</span>
                            {stats.pending > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black">
                                    مطلوب إجراء
                                </span>
                            )}
                        </div>
                        <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{stats.pending || 0}</h3>
                    </div>
                </div>

                {/* Approved */}
                <div 
                    onClick={() => { setStatusFilter('approved'); setPage(1); }}
                    className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border transition-all cursor-pointer shadow-sm flex items-center gap-4 ${
                        statusFilter === 'approved' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                    }`}
                >
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 size={26} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">تقييمات معتمدة ومنشورة</span>
                        <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{stats.approved || 0}</h3>
                    </div>
                </div>

                {/* Rejected */}
                <div 
                    onClick={() => { setStatusFilter('rejected'); setPage(1); }}
                    className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border transition-all cursor-pointer shadow-sm flex items-center gap-4 ${
                        statusFilter === 'rejected' ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-rose-300'
                    }`}
                >
                    <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                        <XCircle size={26} />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">تقييمات مرفوضة</span>
                        <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{stats.rejected || 0}</h3>
                    </div>
                </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    {/* Status Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        <button
                            onClick={() => { setStatusFilter('all'); setPage(1); }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                                statusFilter === 'all'
                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                        >
                            جميع التقييمات ({stats.total || 0})
                        </button>

                        <button
                            onClick={() => { setStatusFilter('pending'); setPage(1); }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                                statusFilter === 'pending'
                                    ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                        >
                            <Clock size={14} />
                            <span>بانتظار الموافقة ({stats.pending || 0})</span>
                        </button>

                        <button
                            onClick={() => { setStatusFilter('approved'); setPage(1); }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                                statusFilter === 'approved'
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                        >
                            <CheckCircle2 size={14} />
                            <span>المعتمدة ({stats.approved || 0})</span>
                        </button>

                        <button
                            onClick={() => { setStatusFilter('rejected'); setPage(1); }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                                statusFilter === 'rejected'
                                    ? 'bg-rose-600 text-white shadow-md shadow-rose-500/20'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                        >
                            <XCircle size={14} />
                            <span>المرفوضة ({stats.rejected || 0})</span>
                        </button>
                    </div>

                    {/* Search Input */}
                    <div className="relative w-full lg:w-96">
                        <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={17} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="بحث باسم الطالب، الإيميل، عنوان الدورة، أو التعليق..."
                            className="w-full pr-10 pl-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>
            </div>

            {/* Reviews Cards List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
                        <RefreshCw size={28} className="animate-spin text-blue-600 mx-auto" />
                        <p className="text-sm font-semibold text-slate-500">جاري تحميل تقييمات الطلاب...</p>
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                            <Star size={30} />
                        </div>
                        <h3 className="font-bold text-slate-800 dark:text-white text-base">لا توجد تقييمات مطابقة</h3>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            {statusFilter === 'pending'
                                ? 'رائع! لا توجد حالياً أي تقييمات معلقة بانتظار الموافقة.'
                                : 'لم يتم العثور على أي تقييمات بناءً على الفلاتر أو كلمات البحث الحالية.'}
                        </p>
                    </div>
                ) : (
                    reviews.map((item) => {
                        const studentName = item.student
                            ? `${item.student.firstName || ''} ${item.student.lastName || ''}`.trim() || 'طالب مسجل'
                            : 'طالب مسجل';

                        return (
                            <div
                                key={item._id}
                                className={`bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border transition-all duration-200 shadow-sm ${
                                    item.status === 'pending'
                                        ? 'border-amber-300 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-950/10'
                                        : item.status === 'approved'
                                        ? 'border-slate-200 dark:border-slate-800'
                                        : 'border-rose-200 dark:border-rose-900 bg-rose-50/20'
                                }`}
                            >
                                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                                    {/* Left: Student & Course & Rating Content */}
                                    <div className="space-y-4 flex-1">
                                        {/* Top Meta: Course Badge & Date */}
                                        <div className="flex flex-wrap items-center gap-3">
                                            {/* Course Link */}
                                            <Link
                                                to={`/course/${item.courseId}`}
                                                target="_blank"
                                                className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 transition-colors border border-blue-200 dark:border-blue-900"
                                            >
                                                <BookOpen size={13} />
                                                <span className="truncate max-w-xs">{item.courseTitle || 'الدورة التدريبية'}</span>
                                                <ExternalLink size={12} className="opacity-70" />
                                            </Link>

                                            {/* Date */}
                                            <span className="text-xs text-slate-400">
                                                بتاريخ: {formatDate(item.date)}
                                            </span>

                                            {/* Status Badge */}
                                            {item.status === 'pending' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-xs font-bold border border-amber-300 dark:border-amber-800">
                                                    <Clock size={12} />
                                                    <span>قيد المراجعة (يحتاج موافقة)</span>
                                                </span>
                                            )}
                                            {item.status === 'approved' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-bold border border-emerald-300 dark:border-emerald-800">
                                                    <CheckCircle2 size={12} />
                                                    <span>معتمد ومنشور للعموم</span>
                                                </span>
                                            )}
                                            {item.status === 'rejected' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 text-xs font-bold border border-rose-300 dark:border-rose-800">
                                                    <XCircle size={12} />
                                                    <span>مرفوض (غير معروض)</span>
                                                </span>
                                            )}
                                        </div>

                                        {/* Student Info & Stars */}
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 text-sm border border-slate-200 dark:border-slate-700 shrink-0">
                                                {item.student?.photo ? (
                                                    <img src={item.student.photo} alt={studentName} className="w-full h-full object-cover" />
                                                ) : (
                                                    studentName[0] || 'S'
                                                )}
                                            </div>

                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                                                        {studentName}
                                                    </h4>
                                                    <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-semibold">
                                                        طالب مشترك
                                                    </span>
                                                </div>
                                                {item.student?.email && (
                                                    <p className="text-xs text-slate-400 font-mono">{item.student.email}</p>
                                                )}
                                            </div>

                                            {/* Stars display */}
                                            <div className="mr-auto flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-900/60">
                                                <div className="flex items-center gap-0.5 text-amber-400">
                                                    {[1, 2, 3, 4, 5].map((s) => (
                                                        <Star
                                                            key={s}
                                                            size={15}
                                                            className={s <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700'}
                                                        />
                                                    ))}
                                                </div>
                                                <span className="text-xs font-black text-amber-700 dark:text-amber-400 mr-1">
                                                    {item.rating} / 5
                                                </span>
                                            </div>
                                        </div>

                                        {/* Review text comment */}
                                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                                            {item.review ? (
                                                <p className="text-slate-800 dark:text-slate-200 text-sm leading-relaxed">
                                                    "{item.review}"
                                                </p>
                                            ) : (
                                                <span className="text-xs text-slate-400 italic">
                                                    (لم يكتب الطالب تعليقاً نصياً - تقييم نجوم فقط)
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Actions */}
                                    <div className="flex lg:flex-col items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                                        {/* Approve Button */}
                                        {item.status !== 'approved' && (
                                            <button
                                                onClick={() => handleStatusChange(item.courseId, item._id, 'approved')}
                                                disabled={actionLoading}
                                                className="flex-1 lg:w-36 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                                title="اعتماد التقييم ليظهر في صفحة الدورة"
                                            >
                                                <CheckCircle2 size={15} />
                                                <span>موافقة ونشر</span>
                                            </button>
                                        )}

                                        {/* Reject Button */}
                                        {item.status !== 'rejected' && (
                                            <button
                                                onClick={() => handleStatusChange(item.courseId, item._id, 'rejected')}
                                                disabled={actionLoading}
                                                className="flex-1 lg:w-36 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                                title="رفض التقييم وإخفاؤه عن المنصة"
                                            >
                                                <XCircle size={15} />
                                                <span>رفض التقييم</span>
                                            </button>
                                        )}

                                        {/* Delete Button */}
                                        <button
                                            onClick={() => setDeleteModal({ open: true, courseId: item.courseId, ratingId: item._id, studentName })}
                                            disabled={actionLoading}
                                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                            title="حذف التقييم نهائياً"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <span>
                        عرض صفحة {pagination.page} من إجمالي {pagination.pages} صفحة ({pagination.total} تقييم)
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

            {/* Delete Confirmation Modal */}
            {deleteModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-500 flex items-center justify-center mx-auto">
                            <AlertCircle size={28} />
                        </div>
                        <div className="text-center space-y-2">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                تأكيد حذف التقييم
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                هل أنت متأكد من حذف تقييم الطالب <span className="font-bold text-slate-800 dark:text-slate-200">"{deleteModal.studentName}"</span>؟ لا يمكن التراجع عن هذا الإجراء.
                            </p>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                onClick={() => setDeleteModal({ open: false, courseId: null, ratingId: null, studentName: '' })}
                                disabled={actionLoading}
                                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 transition-colors"
                            >
                                إلغاء
                            </button>
                            <button
                                onClick={handleDeleteReview}
                                disabled={actionLoading}
                                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shadow-md shadow-rose-500/20"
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

export default AdminReviews;
