import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { useCategoryLookup } from '../../context/CategoryLookupContext';
import api from '../../services/new-api';
import { toast } from 'react-toastify';
import AdminCourseCard from '../../components/admin/AdminCourseCard';
import CloneCourseModal from '../../components/shared/CloneCourseModal';
import {
    BookOpen,
    CheckCircle2,
    Clock,
    Search,
    X,
    XCircle,
    RotateCcw,
    LayoutGrid,
    List,
    FolderOpen,
    ArrowUpDown,
    GraduationCap,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
    Layers,
    AlertTriangle
} from 'lucide-react';

const PAGE_SIZE_OPTIONS = [12, 24, 48, 96];

const CourseManagement = () => {
    const { t } = useTranslation();
    const { isRTL } = useLanguage();
    const { categories: lookupCategories, getCategoryOptions, getSubcategoryOptions } = useCategoryLookup();

    const [activeTab, setActiveTab] = useState('all');
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [fetchError, setFetchError] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [subCategoryFilter, setSubCategoryFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [viewMode, setViewMode] = useState('grid');

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(24);
    const [pagination, setPagination] = useState({ total: 0, pages: 1, page: 1, limit: 24 });
    const [stats, setStats] = useState({
        total: 0,
        approved: 0,
        pending: 0,
        rejected: 0
    });

    // Bulk approval & clone modals
    const [isBulkApproving, setIsBulkApproving] = useState(false);
    const [showBulkApproveModal, setShowBulkApproveModal] = useState(false);
    const [cloningCourse, setCloningCourse] = useState(null);

    // Prevent stale responses from overwriting newer filter queries
    const requestSeqRef = useRef(0);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const fetchCourses = useCallback(async (isRefresh = false) => {
        const currentReqId = ++requestSeqRef.current;
        try {
            setFetchError(null);
            if (isRefresh) {
                setIsRefreshing(true);
            } else {
                setLoading(true);
            }

            const params = {
                page,
                limit: pageSize,
                sortBy
            };

            if (debouncedSearch) params.search = debouncedSearch;
            if (activeTab !== 'all') params.status = activeTab;
            if (categoryFilter !== 'all') params.category = categoryFilter;
            if (subCategoryFilter !== 'all') params.subCategory = subCategoryFilter;

            const response = await api.get('/admin/courses', { params });
            if (currentReqId !== requestSeqRef.current) return;

            const payload = response.data || {};
            const coursesData = Array.isArray(payload.courses)
                ? payload.courses
                : Array.isArray(payload)
                    ? payload
                    : [];

            setCourses(coursesData);

            if (payload.pagination) {
                setPagination(payload.pagination);
            } else {
                setPagination({
                    total: coursesData.length,
                    pages: Math.ceil(coursesData.length / pageSize) || 1,
                    page,
                    limit: pageSize
                });
            }

            if (payload.stats) {
                setStats(payload.stats);
            }
        } catch (error) {
            if (currentReqId !== requestSeqRef.current) return;
            console.error('Error fetching courses:', error);
            const msg = error.response?.data?.message || t('admin.courses.fetchFailed', 'فشل في تحميل الدورات');
            setFetchError(msg);
            toast.error(msg);
        } finally {
            if (currentReqId === requestSeqRef.current) {
                setLoading(false);
                setIsRefreshing(false);
            }
        }
    }, [activeTab, page, pageSize, categoryFilter, subCategoryFilter, sortBy, debouncedSearch, t]);

    useEffect(() => {
        fetchCourses();
    }, [fetchCourses]);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPage(1);
    };

    const handleStatusChange = async (courseId, newStatus) => {
        try {
            await api.put(`/admin/courses/${courseId}/status`, { status: newStatus });
            await fetchCourses(true);
            const statusArabic = newStatus === 'approved' ? 'اعتماد' : newStatus === 'rejected' ? 'رفض' : 'تعليق';
            toast.success(
                t('admin.courses.statusChanged', { status: statusArabic }) ||
                `تم ${statusArabic} الدورة بنجاح`
            );
        } catch (error) {
            console.error('Error updating course status:', error);
            toast.error(error.response?.data?.message || t('admin.courses.updateStatusFailed', 'تعذر تحديث حالة الدورة'));
        }
    };

    const handleDelete = async (courseId) => {
        if (!window.confirm(t('admin.courses.confirmDelete', 'هل أنت متأكد من حذف هذه الدورة؟'))) {
            return;
        }
        try {
            await api.delete(`/admin/courses/${courseId}`);
            await fetchCourses(true);
            toast.success(t('admin.courses.deleted', 'تم حذف الدورة بنجاح'));
        } catch (error) {
            const data = error.response?.data;
            if (error.response?.status === 409 && data?.requiresAction) {
                const confirmForce = window.confirm(
                    isRTL
                        ? `${data.message}\n\nهل تريد الحذف النهائي للدورة مع إزالة تسجيلات الطلاب؟`
                        : `${data.message}\n\nDo you want to force delete this course and remove student enrollments?`
                );
                if (confirmForce) {
                    try {
                        await api.delete(`/admin/courses/${courseId}`, { params: { force: true } });
                        await fetchCourses(true);
                        toast.success(t('admin.courses.deleted', 'تم حذف الدورة بنجاح'));
                    } catch (forceErr) {
                        toast.error(forceErr.response?.data?.message || t('admin.courses.deleteFailed', 'فشل حذف الدورة'));
                    }
                }
                return;
            }
            console.error('Error deleting course:', error);
            toast.error(data?.message || t('admin.courses.deleteFailed', 'فشل حذف الدورة'));
        }
    };

    const handleToggleFeatured = async (courseId) => {
        try {
            await api.put(`/admin/courses/${courseId}/featured`);
            setCourses((prev) =>
                prev.map((course) =>
                    course._id === courseId ? { ...course, featured: !course.featured } : course
                )
            );
            toast.success(t('admin.courses.featuredUpdated', 'تم تحديث حالة التمييز'));
        } catch (error) {
            console.error('Error toggling featured status:', error);
            toast.error(t('admin.courses.featuredFailed', 'تعذر تحديث حالة التمييز'));
        }
    };

    const handleBulkApprove = async () => {
        try {
            setIsBulkApproving(true);
            const response = await api.put('/admin/courses/bulk-approve-pending');
            const data = response.data;
            toast.success(
                data?.message || (isRTL ? 'تم اعتماد جميع الدورات المعلقة بنجاح' : 'All pending courses approved')
            );
            setShowBulkApproveModal(false);
            fetchCourses(true);
        } catch (error) {
            console.error('Error bulk approving courses:', error);
            toast.error(
                error.response?.data?.message || (isRTL ? 'فشل اعتماد الدورات المعلقة' : 'Failed to approve pending courses')
            );
        } finally {
            setIsBulkApproving(false);
        }
    };

    // Build localized category options from CategoryLookupContext
    const categoryOptions = useMemo(() => {
        const list = getCategoryOptions();
        const map = new Map();
        list.forEach((cat) => {
            if (cat.value) map.set(cat.value, cat);
        });
        return Array.from(map.values());
    }, [getCategoryOptions]);

    // Build localized subcategory options filtered by selected category
    const subcategoryOptions = useMemo(() => {
        if (categoryFilter !== 'all') {
            return getSubcategoryOptions(categoryFilter);
        }
        const map = new Map();
        (lookupCategories || []).forEach((cat) => {
            (cat.subcategories || []).forEach((sub) => {
                const value = sub.slug || sub.nameEn;
                if (value && !map.has(value)) {
                    map.set(value, {
                        value,
                        label: isRTL ? (sub.nameAr || sub.nameEn) : (sub.nameEn || sub.nameAr)
                    });
                }
            });
        });
        return Array.from(map.values());
    }, [categoryFilter, getSubcategoryOptions, lookupCategories, isRTL]);

    const hasActiveFilters =
        activeTab !== 'all' ||
        categoryFilter !== 'all' ||
        subCategoryFilter !== 'all' ||
        Boolean(searchTerm.trim());

    const resetAllFilters = () => {
        setActiveTab('all');
        setSearchTerm('');
        setDebouncedSearch('');
        setCategoryFilter('all');
        setSubCategoryFilter('all');
        setSortBy('newest');
        setPage(1);
    };

    const approvalRate = stats.total > 0 ? Math.round((stats.approved / stats.total) * 100) : 0;
    const PrevIcon = isRTL ? ChevronRight : ChevronLeft;
    const NextIcon = isRTL ? ChevronLeft : ChevronRight;

    const statusCards = [
        {
            key: 'all',
            label: t('admin.courses.allCourses', 'جميع الدورات'),
            count: stats.total,
            sublabel: t('admin.courses.catalogSummary', 'كتالوج المنصة'),
            icon: BookOpen,
            activeBorder: 'border-primary-500 ring-2 ring-primary-500/20 bg-primary-50/60 dark:bg-primary-950/30',
            iconBox: 'bg-primary-100 text-primary-600 dark:bg-primary-900/50 dark:text-primary-400',
            countColor: 'text-slate-900 dark:text-white'
        },
        {
            key: 'approved',
            label: t('admin.courses.approvedCourses', 'المعتمدة'),
            count: stats.approved,
            sublabel: `${approvalRate}% ${t('admin.courses.activeRate', 'من الإجمالي')}`,
            icon: CheckCircle2,
            activeBorder: 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/60 dark:bg-emerald-950/30',
            iconBox: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400',
            countColor: 'text-emerald-600 dark:text-emerald-400'
        },
        {
            key: 'pending',
            label: t('admin.courses.pendingCourses', 'قيد المراجعة'),
            count: stats.pending,
            sublabel: stats.pending > 0 ? t('admin.courses.actionNeeded', 'بحاجة لمراجعة') : (isRTL ? 'لا يوجد معلق' : 'None pending'),
            icon: Clock,
            activeBorder: 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/60 dark:bg-amber-950/30',
            iconBox: 'bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400',
            countColor: 'text-amber-600 dark:text-amber-400'
        },
        {
            key: 'rejected',
            label: t('admin.courses.rejected', 'المرفوضة'),
            count: stats.rejected || 0,
            sublabel: isRTL ? 'دورات مرفوضة' : 'Rejected courses',
            icon: XCircle,
            activeBorder: 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/60 dark:bg-rose-950/30',
            iconBox: 'bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-400',
            countColor: 'text-rose-600 dark:text-rose-400'
        }
    ];

    return (
        <div
            className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-primary-600 to-indigo-600 text-white shadow-md shadow-primary-500/20">
                        <GraduationCap className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                {t('admin.courses.title', 'إدارة الدورات')}
                            </h1>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-primary-100 dark:bg-primary-950/80 text-primary-700 dark:text-primary-300 border border-primary-200/80 dark:border-primary-800">
                                {stats.total}
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {isRTL
                                ? 'استعراض، تصفية، اعتماد وإدارة جميع الدورات التدريبية على المنصة'
                                : 'Browse, filter, approve, and manage all training courses on the platform'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {stats.pending > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowBulkApproveModal(true)}
                            disabled={loading || isRefreshing || isBulkApproving}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                                {isRTL
                                    ? `اعتماد كل المعلق (${stats.pending})`
                                    : `Approve Pending (${stats.pending})`}
                            </span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => fetchCourses(true)}
                        disabled={loading || isRefreshing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                        <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-primary-600' : ''}`} />
                        <span className="hidden sm:inline">{t('admin.courses.refresh', 'تحديث')}</span>
                    </button>

                    <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            title={t('admin.courses.gridView', 'عرض شبكي')}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                                viewMode === 'grid'
                                    ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            title={t('admin.courses.listView', 'عرض قائمة')}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                                viewMode === 'list'
                                    ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            <List className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Interactive Status KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {statusCards.map((card) => {
                    const Icon = card.icon;
                    const isActive = activeTab === card.key;
                    return (
                        <button
                            key={card.key}
                            type="button"
                            onClick={() => handleTabChange(card.key)}
                            className={`text-start rounded-2xl p-4 border transition-all duration-200 cursor-pointer ${
                                isActive
                                    ? `${card.activeBorder} shadow-sm`
                                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 mb-2.5">
                                <div className={`p-2.5 rounded-xl ${card.iconBox}`}>
                                    <Icon className="w-4 h-4" />
                                </div>
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                                    {card.sublabel}
                                </span>
                            </div>
                            <p className={`text-2xl sm:text-3xl font-extrabold ${card.countColor}`}>
                                {card.count}
                            </p>
                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                                {card.label}
                            </p>
                        </button>
                    );
                })}
            </div>

            {/* Unified Search & Filter Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 space-y-3.5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {/* Search Input */}
                    <div className="relative md:col-span-4">
                        <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none">
                            <Search className="w-4 h-4 text-slate-400" />
                        </div>
                        <input
                            type="text"
                            placeholder={t('admin.courses.searchPlaceholder', 'ابحث باسم الدورة أو المحاضر...')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="block w-full rounded-xl ps-10 pe-9 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                className="absolute inset-y-0 end-0 pe-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    {/* Primary Category Select */}
                    <div className="relative md:col-span-3">
                        <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                            <FolderOpen className="w-4 h-4 text-slate-400" />
                        </div>
                        <select
                            value={categoryFilter}
                            onChange={(e) => {
                                setCategoryFilter(e.target.value);
                                setSubCategoryFilter('all');
                                setPage(1);
                            }}
                            className="block w-full rounded-xl ps-9 pe-3 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none cursor-pointer"
                        >
                            <option value="all">
                                {t('admin.courses.filterByCategory', 'جميع التصنيفات')}
                            </option>
                            {categoryOptions.map((cat) => (
                                <option key={cat.value} value={cat.value}>
                                    {cat.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Subcategory Select */}
                    <div className="relative md:col-span-2">
                        <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                            <Layers className="w-4 h-4 text-slate-400" />
                        </div>
                        <select
                            value={subCategoryFilter}
                            onChange={(e) => {
                                setSubCategoryFilter(e.target.value);
                                setPage(1);
                            }}
                            className="block w-full rounded-xl ps-9 pe-3 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none cursor-pointer"
                        >
                            <option value="all">
                                {isRTL ? 'كل الفرعية' : 'All Subcategories'}
                            </option>
                            {subcategoryOptions.map((sub) => (
                                <option key={sub.value} value={sub.value}>
                                    {sub.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Sort Select */}
                    <div className="relative md:col-span-2">
                        <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                            <ArrowUpDown className="w-4 h-4 text-slate-400" />
                        </div>
                        <select
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value);
                                setPage(1);
                            }}
                            className="block w-full rounded-xl ps-9 pe-3 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none cursor-pointer"
                        >
                            <option value="newest">{t('admin.courses.newest', 'الأحدث')}</option>
                            <option value="oldest">{isRTL ? 'الأقدم' : 'Oldest'}</option>
                            <option value="priceHigh">{t('admin.courses.priceHighToLow', 'الأغلى سعراً')}</option>
                            <option value="priceLow">{t('admin.courses.priceLowToHigh', 'الأرخص سعراً')}</option>
                            <option value="title">{t('admin.courses.titleAZ', 'الاسم (أ-ي)')}</option>
                        </select>
                    </div>

                    {/* Page Size */}
                    <div className="relative md:col-span-1">
                        <select
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value));
                                setPage(1);
                            }}
                            title={isRTL ? 'عدد الدورات في الصفحة' : 'Courses per page'}
                            className="block w-full rounded-xl px-3 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold text-center focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none cursor-pointer"
                        >
                            {PAGE_SIZE_OPTIONS.map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Active Filters & Result Summary */}
                <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-slate-500 dark:text-slate-400 font-medium inline-flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            {isRTL
                                ? `النتائج: ${pagination.total} دورة`
                                : `Results: ${pagination.total} courses`}
                        </span>

                        {categoryFilter !== 'all' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300 border border-primary-200/60 dark:border-primary-800/60">
                                {categoryOptions.find((c) => c.value === categoryFilter)?.label || categoryFilter}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCategoryFilter('all');
                                        setSubCategoryFilter('all');
                                        setPage(1);
                                    }}
                                    className="hover:text-primary-900 cursor-pointer"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}

                        {subCategoryFilter !== 'all' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                                {subcategoryOptions.find((s) => s.value === subCategoryFilter)?.label || subCategoryFilter}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSubCategoryFilter('all');
                                        setPage(1);
                                    }}
                                    className="hover:text-indigo-900 cursor-pointer"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}

                        {searchTerm.trim() && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                "{searchTerm.trim()}"
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="hover:text-slate-900 cursor-pointer"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                    </div>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={resetAllFilters}
                            className="font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                            {isRTL ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
                        </button>
                    )}
                </div>
            </div>

            {/* Content Area: Error / Loading / Empty / Grid or List */}
            <div>
                {fetchError && !loading ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 p-10 text-center space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
                            <AlertTriangle className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                {isRTL ? 'حدث خطأ أثناء جلب الدورات' : 'Failed to load courses'}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{fetchError}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => fetchCourses()}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-primary-600 hover:bg-primary-700 text-white transition-colors cursor-pointer"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span>{isRTL ? 'إعادة المحاولة' : 'Retry'}</span>
                        </button>
                    </div>
                ) : loading ? (
                    <div
                        className={
                            viewMode === 'grid'
                                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5'
                                : 'space-y-3'
                        }
                    >
                        {[...Array(viewMode === 'grid' ? 8 : 6)].map((_, idx) => (
                            <div
                                key={idx}
                                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 animate-pulse"
                            >
                                {viewMode === 'grid' ? (
                                    <div className="space-y-3">
                                        <div className="aspect-video bg-slate-200 dark:bg-slate-800 rounded-xl" />
                                        <div className="flex gap-2">
                                            <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-md w-20" />
                                            <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-md w-24" />
                                        </div>
                                        <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-4/5" />
                                        <div className="h-14 bg-slate-100 dark:bg-slate-800/80 rounded-xl" />
                                        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className="w-28 h-20 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                                            <div className="space-y-2 flex-1">
                                                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                                                <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                                            </div>
                                        </div>
                                        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-32" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : courses.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-12 text-center shadow-sm">
                        <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
                            <BookOpen className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                            {t('admin.courses.noCourses', 'لا توجد دورات مطابقة')}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">
                            {hasActiveFilters
                                ? (isRTL ? 'لم يتم العثور على دورات تطابق معايير البحث أو التصفية الحالية.' : 'No courses match your current search or filter criteria.')
                                : (isRTL ? 'لا توجد دورات مضافة على المنصة حالياً.' : 'No courses available yet.')}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetAllFilters}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300 hover:bg-primary-100 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                                <span>{t('admin.courses.clearSearch', 'إعادة ضبط الفلاتر')}</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div
                            className={
                                viewMode === 'grid'
                                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5'
                                    : 'space-y-3'
                            }
                        >
                            {courses.map((course) => (
                                <AdminCourseCard
                                    key={course._id}
                                    course={course}
                                    viewMode={viewMode}
                                    onStatusChange={handleStatusChange}
                                    onDelete={handleDelete}
                                    onToggleFeatured={handleToggleFeatured}
                                    onClone={(c) => setCloningCourse(c)}
                                />
                            ))}
                        </div>

                        {/* Pagination */}
                        {pagination.pages > 1 && (
                            <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                                    {isRTL
                                        ? `الصفحة ${page} من ${pagination.pages} (${pagination.total} دورة)`
                                        : `Page ${page} of ${pagination.pages} (${pagination.total} courses)`}
                                </span>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-40 cursor-pointer"
                                    >
                                        <PrevIcon className="w-4 h-4" />
                                        <span>{t('common.previous', 'السابق')}</span>
                                    </button>

                                    <div className="flex items-center gap-1 px-1">
                                        {[...Array(pagination.pages)].map((_, i) => {
                                            const pageNum = i + 1;
                                            if (
                                                pageNum === 1 ||
                                                pageNum === pagination.pages ||
                                                (pageNum >= page - 1 && pageNum <= page + 1)
                                            ) {
                                                return (
                                                    <button
                                                        key={pageNum}
                                                        type="button"
                                                        onClick={() => setPage(pageNum)}
                                                        className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                                            pageNum === page
                                                                ? 'bg-primary-600 text-white shadow-sm'
                                                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        {pageNum}
                                                    </button>
                                                );
                                            }
                                            if (pageNum === page - 2 || pageNum === page + 2) {
                                                return (
                                                    <span key={pageNum} className="text-slate-400 px-1 text-xs">
                                                        ...
                                                    </span>
                                                );
                                            }
                                            return null;
                                        })}
                                    </div>

                                    <button
                                        type="button"
                                        disabled={page >= pagination.pages}
                                        onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-40 cursor-pointer"
                                    >
                                        <span>{t('common.next', 'التالي')}</span>
                                        <NextIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Bulk Approve Confirmation Modal */}
            {showBulkApproveModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !isBulkApproving) {
                            setShowBulkApproveModal(false);
                        }
                    }}
                >
                    <div
                        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-5"
                        dir={isRTL ? 'rtl' : 'ltr'}
                    >
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-6 h-6" />
                            </div>
                            <div className="space-y-1 flex-1">
                                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                                    {isRTL ? 'تأكيد اعتماد جميع الدورات المعلقة' : 'Confirm Bulk Course Approval'}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {isRTL
                                        ? `سيتم اعتماد ونشر جميع الدورات قيد المراجعة (${stats.pending} دورة) وإشعار المحاضرين.`
                                        : `All ${stats.pending} pending courses will be approved, published, and instructors will be notified.`}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setShowBulkApproveModal(false)}
                                disabled={isBulkApproving}
                                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                            >
                                {isRTL ? 'إلغاء' : 'Cancel'}
                            </button>
                            <button
                                type="button"
                                onClick={handleBulkApprove}
                                disabled={isBulkApproving}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer disabled:opacity-50"
                            >
                                {isBulkApproving && <RotateCcw className="w-4 h-4 animate-spin" />}
                                <span>
                                    {isBulkApproving
                                        ? (isRTL ? 'جاري الاعتماد...' : 'Approving...')
                                        : (isRTL ? 'تأكيد واعتماد الكل' : 'Confirm & Approve All')}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Clone Course Modal */}
            <CloneCourseModal
                isOpen={!!cloningCourse}
                onClose={() => setCloningCourse(null)}
                course={cloningCourse}
                onSuccess={() => fetchCourses(true)}
                userRole="admin"
            />
        </div>
    );
};

export default CourseManagement;
