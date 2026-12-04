import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { toast } from 'react-toastify';
import {
  Percent,
  Plus,
  Pencil,
  Trash2,
  Search,
  Calendar,
  Clock,
  RefreshCw,
  X,
  Sparkles,
  Layers,
  BookOpen,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  Flame,
  Check,
  ChevronDown,
  ChevronUp,
  Tag,
  ArrowRight,
  TrendingDown
} from 'lucide-react';
import { discountService, categoryService } from '../../services/new-api';

const defaultForm = {
  title: '',
  description: '',
  discountPercentage: 20,
  scope: 'all', // 'all' | 'categories'
  categories: [],
  startDate: new Date().toISOString().slice(0, 16),
  endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
  isActive: true
};

const DiscountManagement = () => {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();

  // State
  const [campaigns, setCampaigns] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, active: 0, scheduled: 0, expired: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [formData, setFormData] = useState(defaultForm);
  const [submitting, setSubmitting] = useState(false);

  // Live preview state
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [showPreviewSection, setShowPreviewSection] = useState(false);

  // Snapshot modal state
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);

  // Delete confirmation modal state
  const [deletingCampaign, setDeletingCampaign] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Fetch campaigns
  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      const res = await discountService.getAllDiscounts({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search.trim() || undefined
      });
      if (res && res.success) {
        setCampaigns(res.data || []);
        if (res.stats) {
          setStats(res.stats);
        }
      }
    } catch (error) {
      console.error('Error fetching discount campaigns:', error);
      toast.error(t('admin.discounts.loadFailed', 'فشل في تحميل حملات التخفيض'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, t]);

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const cats = await categoryService.getCategories();
      setCategoriesList(Array.isArray(cats) ? cats : cats?.data || []);
    } catch (err) {
      console.error('Failed to load categories for discount selection:', err);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch live preview when modal scope/categories/percentage changes
  const runLivePreview = async () => {
    try {
      setPreviewLoading(true);
      const res = await discountService.previewDiscount({
        discountPercentage: formData.discountPercentage,
        scope: formData.scope,
        categories: formData.categories
      });
      if (res && res.success) {
        setPreviewData(res.data);
      }
    } catch (err) {
      console.error('Preview error:', err);
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    if (showModal && showPreviewSection) {
      const timer = setTimeout(() => {
        runLivePreview();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [formData.discountPercentage, formData.scope, formData.categories, showModal, showPreviewSection]);

  // Open Create/Edit modal
  const openModal = (campaign = null) => {
    if (campaign) {
      setEditingCampaign(campaign);
      setFormData({
        title: campaign.title || '',
        description: campaign.description || '',
        discountPercentage: campaign.discountPercentage || 20,
        scope: campaign.scope || 'all',
        categories: (campaign.categories || []).map(c => typeof c === 'object' ? c._id : c),
        startDate: campaign.startDate ? new Date(campaign.startDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
        endDate: campaign.endDate ? new Date(campaign.endDate).toISOString().slice(0, 16) : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
        isActive: campaign.isActive !== false
      });
    } else {
      setEditingCampaign(null);
      setFormData({
        ...defaultForm,
        startDate: new Date().toISOString().slice(0, 16),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
      });
    }
    setShowPreviewSection(false);
    setPreviewData(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCampaign(null);
    setFormData(defaultForm);
    setPreviewData(null);
  };

  // Quick duration helper (+1d, +3d, +7d, +14d, +30d)
  const applyDurationDays = (days) => {
    const start = formData.startDate ? new Date(formData.startDate) : new Date();
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
    setFormData(prev => ({
      ...prev,
      endDate: end.toISOString().slice(0, 16)
    }));
  };

  // Toggle category in multi-select
  const toggleCategory = (catId) => {
    setFormData(prev => {
      const exists = prev.categories.includes(catId);
      const newCats = exists ? prev.categories.filter(id => id !== catId) : [...prev.categories, catId];
      return { ...prev, categories: newCats };
    });
  };

  const selectAllCategories = () => {
    setFormData(prev => ({
      ...prev,
      categories: categoriesList.map(c => c._id)
    }));
  };

  const deselectAllCategories = () => {
    setFormData(prev => ({
      ...prev,
      categories: []
    }));
  };

  // Handle Create / Edit Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error(t('admin.discounts.titleRequired', 'يرجى إدخال عنوان حملة التخفيض'));
      return;
    }
    if (formData.discountPercentage < 1 || formData.discountPercentage > 99) {
      toast.error(t('admin.discounts.invalidPercentage', 'نسبة الخصم يجب أن تكون بين 1% و 99%'));
      return;
    }
    if (formData.scope === 'categories' && formData.categories.length === 0) {
      toast.error(t('admin.discounts.categoriesRequired', 'يرجى اختيار تصنيف واحد على الأقل'));
      return;
    }
    if (new Date(formData.endDate) <= new Date(formData.startDate)) {
      toast.error(t('admin.discounts.invalidDateRange', 'تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء'));
      return;
    }

    setSubmitting(true);
    try {
      if (editingCampaign) {
        await discountService.updateDiscount(editingCampaign._id, formData);
        toast.success(t('admin.discounts.updatedSuccess', 'تم تحديث حملة التخفيض بنجاح'));
      } else {
        await discountService.createDiscount(formData);
        toast.success(t('admin.discounts.createdSuccess', 'تم إنشاء وتفعيل حملة التخفيض بنجاح'));
      }
      closeModal();
      fetchCampaigns();
    } catch (error) {
      console.error('Error saving discount campaign:', error);
      toast.error(error.response?.data?.message || t('admin.discounts.saveFailed', 'حدث خطأ أثناء حفظ التخفيض'));
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle active/pause status
  const handleToggleStatus = async (campaign) => {
    try {
      await discountService.toggleDiscount(campaign._id);
      toast.success(
        campaign.isActive
          ? t('admin.discounts.paused', 'تم إيقاف العرض مؤقتاً واسترجاع الأسعار الأصلية')
          : t('admin.discounts.resumed', 'تم تفعيل العرض وتطبيق التخفيض على الدورات')
      );
      fetchCampaigns();
    } catch (error) {
      console.error('Error toggling discount status:', error);
      toast.error(error.response?.data?.message || t('admin.discounts.toggleFailed', 'فشل في تغيير حالة العرض'));
    }
  };

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deletingCampaign) return;
    setDeleteLoading(true);
    try {
      await discountService.deleteDiscount(deletingCampaign._id);
      toast.success(t('admin.discounts.deleted', 'تم حذف حملة التخفيض واسترجاع الأسعار الأصلية لجميع الدورات'));
      setDeletingCampaign(null);
      fetchCampaigns();
    } catch (error) {
      console.error('Error deleting discount campaign:', error);
      toast.error(error.response?.data?.message || t('admin.discounts.deleteFailed', 'فشل في حذف العرض'));
    } finally {
      setDeleteLoading(false);
    }
  };

  // Time remaining calculator helper
  const getTimeRemaining = (campaign) => {
    if (!campaign.isActive || campaign.status === 'cancelled') {
      return { text: t('admin.discounts.statusCancelled', 'متوقف'), color: 'text-amber-600 dark:text-amber-400' };
    }
    const now = new Date().getTime();
    const start = new Date(campaign.startDate).getTime();
    const end = new Date(campaign.endDate).getTime();

    if (now < start) {
      const diffHours = Math.ceil((start - now) / (1000 * 60 * 60));
      if (diffHours > 48) {
        return { text: `يبدأ خلال ${Math.floor(diffHours / 24)} يوم`, color: 'text-blue-600 dark:text-blue-400' };
      }
      return { text: `يبدأ خلال ${diffHours} ساعة`, color: 'text-blue-600 dark:text-blue-400' };
    }

    if (now >= end) {
      return { text: t('admin.discounts.statusExpired', 'منتهي'), color: 'text-slate-400' };
    }

    const diffMs = end - now;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(diffHours / 24);
    const hours = diffHours % 24;

    if (days > 0) {
      return { text: `متبقي ${days} يوم و ${hours} ساعة`, color: 'text-emerald-600 dark:text-emerald-400 font-medium' };
    }
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return { text: `متبقي ${hours} ساعة و ${minutes} دقيقة`, color: 'text-red-500 font-semibold animate-pulse' };
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-600/20">
            <Percent size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
                {t('admin.discounts.title', 'إدارة العروض والتخفيضات')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">
                {t('admin.discounts.badgeNew', 'نظام الأسعار التلقائي')}
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              {t('admin.discounts.subtitle', 'إنشاء وإدارة حملات التخفيض على كل الدورات أو تصنيفات محددة مع صلاحية زمنية واسترجاع تلقائي للأسعار الأصلية')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-stretch sm:self-auto">
          <button
            onClick={fetchCampaigns}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors shadow-sm disabled:opacity-50"
            title={t('common.refresh', 'تحديث')}
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={() => openModal()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-purple-600/25 transition-all"
          >
            <Plus size={18} />
            <span>{t('admin.discounts.createBtn', 'حملة تخفيض جديدة')}</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total */}
        <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
            <Tag size={22} />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('admin.discounts.totalCampaigns', 'إجمالي الحملات')}
            </div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">
              {stats.total}
            </div>
          </div>
        </div>

        {/* Active Now */}
        <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <Flame size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {t('admin.discounts.activeCampaigns', 'العروض النشطة حالياً')}
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
              {stats.active}
            </div>
          </div>
        </div>

        {/* Scheduled */}
        <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Calendar size={22} />
          </div>
          <div>
            <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
              {t('admin.discounts.scheduledCampaigns', 'العروض المجدولة')}
            </div>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300 mt-0.5">
              {stats.scheduled}
            </div>
          </div>
        </div>

        {/* Expired */}
        <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-500">
            <Clock size={22} />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('admin.discounts.expiredCampaigns', 'العروض المنتهية')}
            </div>
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-300 mt-0.5">
              {stats.expired}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: 'all', label: t('admin.discounts.filterAll', 'الكل') },
            { id: 'active', label: t('admin.discounts.filterActive', 'نشطة') },
            { id: 'scheduled', label: t('admin.discounts.filterScheduled', 'مجدولة') },
            { id: 'expired', label: t('admin.discounts.filterExpired', 'منتهية') },
            { id: 'cancelled', label: t('admin.discounts.filterPaused', 'متوقفة') }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                statusFilter === tab.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search size={16} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.discounts.searchPlaceholder', 'بحث باسم العرض...')}
            className={`w-full py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all ${
              isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>
      </div>

      {/* Campaigns Table / Cards */}
      <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start">
            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 text-start">{t('admin.discounts.colCampaign', 'العرض والخصم')}</th>
                <th className="px-6 py-4 text-start">{t('admin.discounts.colScope', 'نطاق التطبيق')}</th>
                <th className="px-6 py-4 text-start">{t('admin.discounts.colImpact', 'الدورات المشمولة')}</th>
                <th className="px-6 py-4 text-start">{t('admin.discounts.colValidity', 'فترة السريان والمتبقي')}</th>
                <th className="px-6 py-4 text-start">{t('admin.discounts.colStatus', 'الحالة')}</th>
                <th className="px-6 py-4 text-center">{t('admin.discounts.colActions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-20 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="animate-spin text-purple-600" size={32} />
                      <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                        {t('admin.discounts.loading', 'جاري تحميل حملات التخفيض...')}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : campaigns.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 max-w-sm mx-auto">
                      <div className="p-4 bg-purple-50 dark:bg-purple-950/30 rounded-full mb-3 text-purple-600">
                        <Percent size={36} className="opacity-70" />
                      </div>
                      <h3 className="font-semibold text-slate-700 dark:text-slate-200 text-base mb-1">
                        {t('admin.discounts.noCampaigns', 'لم يتم العثور على أي عروض')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                        {search
                          ? t('admin.discounts.noMatch', 'لا توجد نتائج تطابق بحثك الحالي')
                          : t('admin.discounts.createFirst', 'أنشئ أول حملة تخفيض وطبّق الخصم فوراً على دوراتك')}
                      </p>
                      <button
                        onClick={() => openModal()}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        {t('admin.discounts.createBtn', 'حملة تخفيض جديدة')}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                campaigns.map((camp) => {
                  const remaining = getTimeRemaining(camp);
                  return (
                    <tr key={camp._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors group">
                      {/* Title & Percentage Badge */}
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <div className="px-2.5 py-1.5 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-extrabold text-sm flex items-center gap-1 shadow-sm">
                            <TrendingDown size={14} />
                            <span>%{camp.discountPercentage}</span>
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 dark:text-white text-sm">
                              {camp.title}
                            </div>
                            {camp.description && (
                              <div className="text-slate-400 text-[11px] line-clamp-1 mt-0.5">
                                {camp.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Scope */}
                      <td className="px-6 py-4">
                        {camp.scope === 'all' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold text-xs border border-blue-200 dark:border-blue-900/50">
                            <BookOpen size={13} />
                            {t('admin.discounts.scopeAllCourses', 'كل الدورات بالمنصة')}
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {(camp.categories || []).map((cat, idx) => {
                              const name = typeof cat === 'object' ? (cat.name || cat.nameAr || 'قسم') : 'قسم';
                              return (
                                <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[11px] font-medium border border-purple-200 dark:border-purple-900/40">
                                  <Layers size={11} />
                                  {name}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      {/* Courses Impact */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {camp.appliedCoursesCount || camp.snapshot?.length || 0} دورة
                          </span>
                          {(camp.snapshot && camp.snapshot.length > 0) && (
                            <button
                              onClick={() => setSelectedSnapshot(camp)}
                              className="p-1 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors"
                              title={t('admin.discounts.viewSnapshot', 'معاينة قائمة الدورات والأسعار')}
                            >
                              <Eye size={15} />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Validity Dates & Countdown */}
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Calendar size={12} />
                            <span>
                              {new Date(camp.startDate).toLocaleDateString(isRTL ? 'ar-SA' : 'en-US', { month: 'short', day: 'numeric' })}
                              {' -> '}
                              {new Date(camp.endDate).toLocaleDateString(isRTL ? 'ar-SA' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                          <div className={`text-[11px] flex items-center gap-1 ${remaining.color}`}>
                            <Clock size={12} />
                            <span>{remaining.text}</span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        {camp.status === 'active' && camp.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            {t('admin.discounts.statusActive', 'نشط الآن')}
                          </span>
                        ) : camp.status === 'scheduled' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold border border-blue-200 dark:border-blue-800">
                            <Calendar size={12} />
                            {t('admin.discounts.statusScheduled', 'مجدول')}
                          </span>
                        ) : camp.status === 'expired' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-500 text-xs font-medium border border-slate-200 dark:border-slate-800">
                            <Clock size={12} />
                            {t('admin.discounts.statusExpired', 'منتهي')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-medium border border-amber-200 dark:border-amber-800">
                            <XCircle size={12} />
                            {t('admin.discounts.statusCancelled', 'متوقف مؤقتاً')}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Toggle Active / Pause */}
                          <button
                            onClick={() => handleToggleStatus(camp)}
                            className={`p-2 rounded-xl transition-colors ${
                              camp.isActive
                                ? 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                            title={camp.isActive ? t('admin.discounts.pauseBtn', 'إيقاف مؤقت واسترجاع الأسعار') : t('admin.discounts.resumeBtn', 'تفعيل وتطبيق التخفيض')}
                          >
                            {camp.isActive ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => openModal(camp)}
                            className="p-2 rounded-xl text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors"
                            title={t('admin.discounts.editBtn', 'تعديل العرض')}
                          >
                            <Pencil size={16} />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeletingCampaign(camp)}
                            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            title={t('admin.discounts.deleteBtn', 'حذف العرض')}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* Create / Edit Campaign Modal */}
      {/* ======================================================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="bg-white dark:bg-slate-950 w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400">
                  <Percent size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-lg">
                    {editingCampaign
                      ? t('admin.discounts.editModalTitle', 'تعديل حملة التخفيض')
                      : t('admin.discounts.createModalTitle', 'إنشاء حملة تخفيض جديدة')}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {t('admin.discounts.modalSubtitle', 'سيتم تطبيق التخفيض تلقائياً على أسعار الدورات وحفظ الأسعار الأصلية')}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Campaign Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('admin.discounts.fieldTitle', 'عنوان حملة التخفيض')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('admin.discounts.fieldTitlePlaceholder', 'مثال: عروض الجمعة البيضاء، تخفيضات اليوم الوطني، خصم نهاية العام')}
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('admin.discounts.fieldDescription', 'وصف العرض (اختياري)')}
                </label>
                <input
                  type="text"
                  placeholder={t('admin.discounts.fieldDescPlaceholder', 'ملاحظات أو نبذة عن العرض')}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                />
              </div>

              {/* Discount Percentage % */}
              <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 rounded-2xl border border-purple-100 dark:border-purple-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Sparkles size={14} className="text-purple-600" />
                    {t('admin.discounts.fieldPercentage', 'نسبة التخفيض (%)')}
                  </label>
                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-3 py-1 rounded-xl border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-extrabold text-base">
                    <span>%{formData.discountPercentage}</span>
                  </div>
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min="1"
                  max="99"
                  step="1"
                  value={formData.discountPercentage}
                  onChange={(e) => setFormData(prev => ({ ...prev, discountPercentage: Number(e.target.value) }))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />

                {/* Quick percentage presets */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">{t('admin.discounts.presets', 'خيارات سريعة:')}</span>
                  {[10, 20, 30, 50, 70].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, discountPercentage: val }))}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all ${
                        formData.discountPercentage === val
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-purple-400'
                      }`}
                    >
                      %{val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Scope Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('admin.discounts.fieldScope', 'تحديد الدورات المشمولة بالخصم')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* All Courses option */}
                  <label
                    className={`p-3.5 rounded-2xl border cursor-pointer flex items-center gap-3 transition-all ${
                      formData.scope === 'all'
                        ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-100 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="scope"
                      value="all"
                      checked={formData.scope === 'all'}
                      onChange={() => setFormData(prev => ({ ...prev, scope: 'all' }))}
                      className="accent-purple-600"
                    />
                    <div>
                      <div className="font-bold text-xs">{t('admin.discounts.scopeAllLabel', 'كل كورسات المنصة')}</div>
                      <div className="text-[11px] text-slate-400">{t('admin.discounts.scopeAllSub', 'تطبيق الخصم على جميع الكورسات الحالية')}</div>
                    </div>
                  </label>

                  {/* Categories option */}
                  <label
                    className={`p-3.5 rounded-2xl border cursor-pointer flex items-center gap-3 transition-all ${
                      formData.scope === 'categories'
                        ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-100 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="scope"
                      value="categories"
                      checked={formData.scope === 'categories'}
                      onChange={() => setFormData(prev => ({ ...prev, scope: 'categories' }))}
                      className="accent-purple-600"
                    />
                    <div>
                      <div className="font-bold text-xs">{t('admin.discounts.scopeCatLabel', 'تصنيفات محددة')}</div>
                      <div className="text-[11px] text-slate-400">{t('admin.discounts.scopeCatSub', 'تحديد تصنيف رئيسي أو عدة تصنيفات')}</div>
                    </div>
                  </label>
                </div>

                {/* Categories Picker if scope === 'categories' */}
                {formData.scope === 'categories' && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {t('admin.discounts.selectCategories', 'اختر التصنيفات:')} ({formData.categories.length} محددة)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={selectAllCategories}
                          className="text-[11px] text-purple-600 hover:underline font-medium"
                        >
                          {t('admin.discounts.selectAll', 'تحديد الكل')}
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={deselectAllCategories}
                          className="text-[11px] text-slate-400 hover:underline"
                        >
                          {t('admin.discounts.deselectAll', 'إلغاء التحديد')}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto p-1">
                      {categoriesList.map((cat) => {
                        const isSelected = formData.categories.includes(cat._id);
                        return (
                          <div
                            key={cat._id}
                            onClick={() => toggleCategory(cat._id)}
                            className={`p-2 rounded-xl text-xs font-medium cursor-pointer border flex items-center justify-between transition-all ${
                              isSelected
                                ? 'bg-purple-100/70 dark:bg-purple-950/60 border-purple-400 dark:border-purple-700 text-purple-900 dark:text-purple-200 shadow-xs'
                                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                            }`}
                          >
                            <span className="truncate">{cat.name || cat.nameAr}</span>
                            {isSelected && <Check size={14} className="text-purple-600 flex-shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Validity Dates (Start & End) */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Clock size={14} className="text-purple-600" />
                  {t('admin.discounts.validityTitle', 'فترة سريان وصلاحية التخفيض')}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {t('admin.discounts.startDate', 'تاريخ ووقت البدء')}
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.startDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {t('admin.discounts.endDate', 'تاريخ ووقت الانتهاء (استرجاع السعر الأصلي)')}
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.endDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                </div>

                {/* Quick duration presets */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">{t('admin.discounts.durationPresets', 'مدة سريعة:')}</span>
                  {[
                    { label: '+24 ساعة', days: 1 },
                    { label: '+3 أيام', days: 3 },
                    { label: '+7 أيام (أسبوع)', days: 7 },
                    { label: '+14 يوم (أسبوعين)', days: 14 },
                    { label: '+30 يوم (شهر)', days: 30 }
                  ].map(item => (
                    <button
                      key={item.days}
                      type="button"
                      onClick={() => applyDurationDays(item.days)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-purple-400 text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview Button & Accordion */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setShowPreviewSection(!showPreviewSection);
                    if (!showPreviewSection) runLivePreview();
                  }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Eye size={15} className="text-purple-600" />
                    <span>{t('admin.discounts.previewBtn', 'معاينة حية للدورات المتأثرة والأسعار')}</span>
                  </div>
                  {showPreviewSection ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {showPreviewSection && (
                  <div className="p-4 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
                    {previewLoading ? (
                      <div className="py-6 text-center flex items-center justify-center gap-2 text-xs text-purple-600">
                        <RefreshCw size={16} className="animate-spin" />
                        <span>{t('admin.discounts.previewLoading', 'جاري فحص الدورات وحساب الأسعار...')}</span>
                      </div>
                    ) : previewData ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <span>الدورات المؤهلة: {previewData.affectedCoursesCount} دورة</span>
                          <span className="text-emerald-600">نسبة الخصم: %{previewData.discountPercentage}</span>
                        </div>

                        {previewData.sampleCourses && previewData.sampleCourses.length > 0 ? (
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {previewData.sampleCourses.map((c, i) => (
                              <div key={i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs">
                                <span className="font-medium text-slate-800 dark:text-white truncate max-w-xs">{c.title}</span>
                                <div className="flex items-center gap-2">
                                  <span className="line-through text-slate-400">{c.originalPrice} ر.س</span>
                                  <ArrowRight size={12} className="text-purple-500" />
                                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{c.newPrice} ر.س</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 text-center py-3">
                            لا توجد دورات مدفوعة تطابق النطاق المحدد
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-900">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                >
                  {t('common.cancel', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-semibold shadow-md shadow-purple-600/20 flex items-center gap-2 disabled:opacity-50 transition-all"
                >
                  {submitting && <RefreshCw size={14} className="animate-spin" />}
                  <span>
                    {editingCampaign
                      ? t('admin.discounts.submitUpdate', 'حفظ التعديلات')
                      : t('admin.discounts.submitCreate', 'إنشاء وتطبيق التخفيض الآن')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Snapshot / Courses Impact Modal */}
      {/* ======================================================== */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="bg-white dark:bg-slate-950 w-full max-w-3xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">
                    الدورات المشمولة في: {selectedSnapshot.title}
                  </h3>
                  <p className="text-xs text-slate-400">
                    نسبة الخصم: %{selectedSnapshot.discountPercentage} — إجمالي الدورات: {selectedSnapshot.snapshot?.length || 0}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-900 text-slate-400 uppercase text-[10px]">
                    <th className="py-2.5 text-start font-bold">الدورة</th>
                    <th className="py-2.5 text-center font-bold">السعر الأصلي</th>
                    <th className="py-2.5 text-center font-bold">السعر بعد التخفيض</th>
                    <th className="py-2.5 text-center font-bold">مقدار التوفير</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {(selectedSnapshot.snapshot || []).map((item, idx) => {
                    const diff = (item.originalPrice || 0) - (item.discountedPrice || 0);
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                        <td className="py-3 font-medium text-slate-800 dark:text-white">
                          {item.courseTitle || item.courseId?.title || 'دورة تعليمية'}
                        </td>
                        <td className="py-3 text-center line-through text-slate-400">
                          {item.originalPrice} ر.س
                        </td>
                        <td className="py-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                          {item.discountedPrice} ر.س
                        </td>
                        <td className="py-3 text-center text-purple-600 font-semibold">
                          -{diff.toFixed(2)} ر.س
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-900 flex justify-end">
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Delete Confirmation Modal */}
      {/* ======================================================== */}
      {deletingCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="bg-white dark:bg-slate-950 w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="p-3 bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 rounded-2xl w-fit">
              <AlertCircle size={28} />
            </div>

            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-lg">
                {t('admin.discounts.deleteModalTitle', 'حذف حملة التخفيض واسترجاع الأسعار؟')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                هل أنت متأكد من حذف حملة <span className="font-bold text-slate-700 dark:text-slate-200">"{deletingCampaign.title}"</span>؟
                <br />
                <span className="text-red-600 dark:text-red-400 font-medium">
                  سيتم فوراً وبشكل تلقائي استرجاع الأسعار الأصلية لجميع الدورات المشمولة في هذه الحملة.
                </span>
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingCampaign(null)}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
              >
                {t('common.cancel', 'إلغاء')}
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-600/20 flex items-center gap-2 disabled:opacity-50 transition-all"
              >
                {deleteLoading && <RefreshCw size={14} className="animate-spin" />}
                <span>{t('admin.discounts.confirmDelete', 'نعم، احذف واسترجع الأسعار')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiscountManagement;
