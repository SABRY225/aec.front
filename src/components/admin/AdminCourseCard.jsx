import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { useCategoryLookup } from '../../context/CategoryLookupContext';
import { Link } from 'react-router-dom';
import {
    CheckCircle2,
    Clock,
    XCircle,
    Pencil,
    Trash2,
    Eye,
    Star,
    Copy,
    Layers,
    FolderOpen,
    Users,
    Sparkles,
    Loader2,
    ChevronDown,
    SlidersHorizontal,
    ExternalLink
} from 'lucide-react';

const formatDurationHours = (durationMinutes, isRTL) => {
    const mins = Number(durationMinutes || 0);
    if (!mins || mins <= 0 || Number.isNaN(mins)) {
        return isRTL ? '0' : '0';
    }
    const hours = mins / 60;
    const rounded = Math.round(hours * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

const AdminCourseCard = ({
    course,
    onStatusChange,
    onDelete,
    onToggleFeatured,
    onClone,
    viewMode = 'grid'
}) => {
    const { t } = useTranslation();
    const { isRTL } = useLanguage();
    const { localizeCategory, localizeSubcategory } = useCategoryLookup();
    const [actionLoading, setActionLoading] = useState(false);
    const [imgError, setImgError] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return;
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [menuOpen]);

    const isApproved = course.status === 'approved' || course.status === 'published';

    const statusLabel = (status) => {
        const map = {
            approved: t('admin.courses.approved', 'معتمد'),
            published: t('admin.courses.approved', 'معتمد'),
            pending: t('admin.courses.pendingStatus', 'قيد المراجعة'),
            rejected: t('admin.courses.rejected', 'مرفوض'),
            draft: t('admin.courses.draft', 'مسودة')
        };
        return map[status] || status;
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'approved':
            case 'published':
                return {
                    badge: 'bg-emerald-50/95 text-emerald-700 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
                    dot: 'bg-emerald-500'
                };
            case 'pending':
            case 'draft':
                return {
                    badge: 'bg-amber-50/95 text-amber-700 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800',
                    dot: 'bg-amber-500 animate-pulse'
                };
            case 'rejected':
                return {
                    badge: 'bg-rose-50/95 text-rose-700 border-rose-200 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800',
                    dot: 'bg-rose-500'
                };
            default:
                return {
                    badge: 'bg-slate-50/95 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
                    dot: 'bg-slate-400'
                };
        }
    };

    const handleAction = async (action) => {
        setMenuOpen(false);
        if (action === 'clone') {
            if (onClone) onClone(course);
            return;
        }
        setActionLoading(true);
        try {
            switch (action) {
                case 'approve':
                    await onStatusChange(course._id, 'approved');
                    break;
                case 'pending':
                    await onStatusChange(course._id, 'pending');
                    break;
                case 'reject':
                    await onStatusChange(course._id, 'rejected');
                    break;
                case 'delete':
                    await onDelete(course._id);
                    break;
                case 'toggle-featured':
                    await onToggleFeatured(course._id);
                    break;
                default:
                    break;
            }
        } catch (error) {
            console.error('Error executing course action:', error);
        } finally {
            setActionLoading(false);
        }
    };

    const formatPrice = (price) => {
        const val = Number(price || 0);
        return isRTL ? `${val.toLocaleString()} ر.س` : `${val.toLocaleString()} SAR`;
    };

    const getPricingDisplay = () => {
        if (course.hasPricingOverride && course.coursePricing?.length > 0) {
            const prices = course.coursePricing.map((rule) => Number(rule.price || 0));
            const minPrice = Math.min(...prices);
            const maxPrice = Math.max(...prices);
            if (minPrice === maxPrice) return formatPrice(minPrice);
            return `${formatPrice(minPrice)} - ${formatPrice(maxPrice)}`;
        }
        return formatPrice(course.price);
    };

    const statusStyle = getStatusStyle(course.status);
    const categoryLabel = course.category ? localizeCategory(course.category) : '';
    const subCategoryLabel = course.subCategory ? localizeSubcategory(course.subCategory, course.category) : '';
    const reviewCount = Number(course.reviewCount ?? course.totalRatings ?? 0);
    const studentCount = Number(course.enrollmentCount ?? 0);
    const hoursCount = formatDurationHours(course.duration, isRTL);

    const renderOptionsMenu = (alignEnd = false) => (
        <div
            ref={menuRef}
            className={`relative ${viewMode === 'grid' ? 'w-full' : 'shrink-0'}`}
        >
            <button
                type="button"
                disabled={actionLoading}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all cursor-pointer disabled:opacity-50 ${
                    viewMode === 'grid'
                        ? 'w-full px-4 py-2.5 bg-slate-900 hover:bg-primary-600 dark:bg-slate-800 dark:hover:bg-primary-600 text-white shadow-sm'
                        : 'px-3.5 py-2 bg-slate-900 hover:bg-primary-600 dark:bg-slate-800 dark:hover:bg-primary-600 text-white shadow-sm'
                }`}
            >
                {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <SlidersHorizontal className="w-4 h-4" />
                )}
                <span>{isRTL ? 'خيارات الدورة' : 'Options'}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`} />
            </button>

            {menuOpen && (
                <div
                    className={`absolute z-40 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 shadow-xl py-1.5 ${
                        alignEnd ? 'end-0' : 'inset-x-0 w-full min-w-[210px]'
                    }`}
                >
                    {/* View Course */}
                    <Link
                        to={`/admin/courses/${course._id}`}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                    >
                        <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <Eye className="w-3.5 h-3.5" />
                        </span>
                        <span>{t('admin.courses.view', 'عرض تفاصيل الدورة')}</span>
                    </Link>

                    {/* Edit Course */}
                    <Link
                        to={`/admin/courses/${course._id}/edit`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors"
                    >
                        <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                            <Pencil className="w-3.5 h-3.5" />
                        </span>
                        <span>{t('admin.courses.edit', 'تعديل الدورة')}</span>
                    </Link>

                    {/* Public Preview */}
                    <Link
                        to={`/course/${course._id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                    >
                        <span className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                            <ExternalLink className="w-3.5 h-3.5" />
                        </span>
                        <span>{isRTL ? 'معاينة صفحة الدورة' : 'Preview Public Page'}</span>
                    </Link>

                    {/* Clone Course */}
                    <button
                        type="button"
                        onClick={() => handleAction('clone')}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer text-start"
                    >
                        <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <Copy className="w-3.5 h-3.5" />
                        </span>
                        <span>{t('admin.courses.clone', 'استنساخ الدورة')}</span>
                    </button>

                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                    {/* Status Controls */}
                    {!isApproved ? (
                        <>
                            <button
                                type="button"
                                onClick={() => handleAction('approve')}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer text-start"
                            >
                                <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                </span>
                                <span>{t('admin.courses.approve', 'اعتماد الدورة')}</span>
                            </button>

                            {course.status !== 'rejected' && (
                                <button
                                    type="button"
                                    onClick={() => handleAction('reject')}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer text-start"
                                >
                                    <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                                        <XCircle className="w-3.5 h-3.5" />
                                    </span>
                                    <span>{t('admin.courses.reject', 'رفض الدورة')}</span>
                                </button>
                            )}
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => handleAction('pending')}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer text-start"
                            >
                                <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                    <Clock className="w-3.5 h-3.5" />
                                </span>
                                <span>{t('admin.courses.pendingStatus', 'تعليق للمراجعة')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleAction('toggle-featured')}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer text-start"
                            >
                                <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center shrink-0">
                                    <Star className={`w-3.5 h-3.5 ${course.featured ? 'fill-amber-500' : ''}`} />
                                </span>
                                <span>
                                    {course.featured
                                        ? t('admin.courses.unfeature', 'إلغاء التمييز')
                                        : t('admin.courses.feature', 'تمييز الدورة')}
                                </span>
                            </button>
                        </>
                    )}

                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                    {/* Delete Course */}
                    <button
                        type="button"
                        onClick={() => handleAction('delete')}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer text-start"
                    >
                        <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                            <Trash2 className="w-3.5 h-3.5" />
                        </span>
                        <span>{t('admin.courses.delete', 'حذف الدورة')}</span>
                    </button>
                </div>
            )}
        </div>
    );

    // ==========================================
    // LIST VIEW
    // ==========================================
    if (viewMode === 'list') {
        return (
            <div
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 group"
                dir={isRTL ? 'rtl' : 'ltr'}
            >
                {/* Thumbnail + Categories + Title */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="relative w-28 h-20 sm:w-36 sm:h-22 rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
                        {course.thumbnail && !imgError ? (
                            <img
                                src={course.thumbnail}
                                alt={course.title}
                                onError={() => setImgError(true)}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-slate-400 font-bold text-xl">
                                {course.title?.charAt(0)?.toUpperCase() || 'C'}
                            </div>
                        )}
                        {course.featured && (
                            <div className="absolute top-1.5 start-1.5 bg-amber-500 text-white p-1 rounded-md shadow-sm">
                                <Sparkles className="w-3 h-3 fill-white" />
                            </div>
                        )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusStyle.badge}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                                {statusLabel(course.status)}
                            </span>
                            {categoryLabel && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-2 py-0.5 rounded-md">
                                    <FolderOpen className="w-3 h-3" />
                                    {categoryLabel}
                                </span>
                            )}
                            {subCategoryLabel && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                                    <Layers className="w-3 h-3" />
                                    {subCategoryLabel}
                                </span>
                            )}
                        </div>

                        <Link
                            to={`/admin/courses/${course._id}`}
                            className="block font-bold text-slate-900 dark:text-white text-base hover:text-primary-600 dark:hover:text-primary-400 transition-colors line-clamp-1"
                        >
                            {course.title}
                        </Link>
                    </div>
                </div>

                {/* Metrics Strip */}
                <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200/80 dark:divide-slate-700/80 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-2 py-2 shrink-0 min-w-[230px]">
                    <div className="flex flex-col items-center px-2">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            {reviewCount}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {isRTL ? 'تقييم' : 'Reviews'}
                        </span>
                    </div>
                    <div className="flex flex-col items-center px-2">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
                            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            {studentCount}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {isRTL ? 'طالب' : 'Students'}
                        </span>
                    </div>
                    <div className="flex flex-col items-center px-2">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
                            <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            {hoursCount}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {isRTL ? 'ساعة' : 'Hours'}
                        </span>
                    </div>
                </div>

                {/* Options Dropdown */}
                {renderOptionsMenu(true)}
            </div>
        );
    }

    // ==========================================
    // GRID VIEW (Default)
    // Structure:
    // 1. Image
    // 2. Primary & Sub Category
    // 3. Title
    // 4. Stats Box (Reviews, Students, Hours)
    // 5. Options Button with Full Action Menu
    // ==========================================
    return (
        <div
            className={`relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 flex flex-col group ${menuOpen ? 'z-30' : 'z-0'}`}
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            {/* 1. Course Image */}
            <div className="relative aspect-video w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                {course.thumbnail && !imgError ? (
                    <img
                        src={course.thumbnail}
                        alt={course.title}
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <div className="w-12 h-12 rounded-2xl bg-white/80 dark:bg-slate-800 flex items-center justify-center text-xl font-extrabold text-primary-600 dark:text-primary-400 shadow-sm">
                            {course.title?.charAt(0)?.toUpperCase() || 'C'}
                        </div>
                    </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent pointer-events-none" />

                {/* Status Badge (Top-Start) */}
                <div className="absolute top-3 start-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-sm border ${statusStyle.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                        <span>{statusLabel(course.status)}</span>
                    </span>
                </div>

                {/* Featured Badge (Top-End) */}
                {course.featured && (
                    <div className="absolute top-3 end-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white shadow-md">
                            <Sparkles className="w-3 h-3 fill-white" />
                            <span>{t('admin.courses.featured', 'مميّز')}</span>
                        </span>
                    </div>
                )}

                {/* Price Pill (Bottom-End) */}
                <div className="absolute bottom-2.5 end-2.5">
                    <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-extrabold bg-slate-950/80 text-white backdrop-blur-md border border-white/10">
                        {getPricingDisplay()}
                    </span>
                </div>
            </div>

            {/* Card Body */}
            <div className="p-4 flex-1 flex flex-col gap-3">
                {/* 2. Primary Category & Subcategory */}
                <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
                    {categoryLabel && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-2.5 py-1 rounded-lg border border-primary-100 dark:border-primary-900/50">
                            <FolderOpen className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[130px]">{categoryLabel}</span>
                        </span>
                    )}
                    {subCategoryLabel && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                            <Layers className="w-3 h-3 shrink-0 text-slate-400" />
                            <span className="truncate max-w-[130px]">{subCategoryLabel}</span>
                        </span>
                    )}
                </div>

                {/* 3. Course Title */}
                <Link
                    to={`/admin/courses/${course._id}`}
                    className="block font-extrabold text-slate-900 dark:text-white text-[15px] leading-snug hover:text-primary-600 dark:hover:text-primary-400 transition-colors line-clamp-2 min-h-[42px]"
                    title={course.title}
                >
                    {course.title}
                </Link>

                {/* 4. Metrics Box (Reviews, Enrolled Students, Hours) */}
                <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200/80 dark:divide-slate-700/80 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 py-2.5 px-1 text-center">
                    {/* Reviews Count */}
                    <div className="flex flex-col items-center justify-center px-1">
                        <div className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                            <span>{reviewCount}</span>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                            {isRTL ? 'التقييمات' : 'Reviews'}
                        </span>
                    </div>

                    {/* Enrolled Students */}
                    <div className="flex flex-col items-center justify-center px-1">
                        <div className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
                            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{studentCount}</span>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                            {isRTL ? 'الطلاب' : 'Students'}
                        </span>
                    </div>

                    {/* Duration Hours */}
                    <div className="flex flex-col items-center justify-center px-1">
                        <div className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-white">
                            <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span>{hoursCount}</span>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                            {isRTL ? 'الساعات' : 'Hours'}
                        </span>
                    </div>
                </div>

                {/* 5. Options Button with Dropdown Menu */}
                <div className="mt-auto pt-1">
                    {renderOptionsMenu(false)}
                </div>
            </div>
        </div>
    );
};

export default AdminCourseCard;
