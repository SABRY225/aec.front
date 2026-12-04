import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { toast } from 'react-toastify';
import { 
    FileSpreadsheet, 
    X, 
    Calendar, 
    Download, 
    Loader2, 
    CheckCircle2, 
    Clock, 
    Layers 
} from 'lucide-react';
import { getCurrentMonthRange } from '../../utils/excelExportHelper';

/**
 * Reusable Excel / CSV Export Modal with period selection:
 * - Current Month (افتراضي: الشهر الحالي)
 * - Custom Date Range (فترة مخصصة)
 * - All Time (كافة البيانات)
 */
const ExportExcelModal = ({
    isOpen,
    onClose,
    onExport,
    isExporting = false,
    title,
    subtitle,
    recordCount = null,
    extraOptions = null
}) => {
    const { t } = useTranslation();
    const { isRTL } = useLanguage();

    const currentMonth = getCurrentMonthRange(isRTL);
    const [period, setPeriod] = useState('current_month'); // 'current_month' | 'custom' | 'all'
    const [startDate, setStartDate] = useState(currentMonth.startDate);
    const [endDate, setEndDate] = useState(currentMonth.endDate);

    if (!isOpen) return null;

    const handleConfirm = async () => {
        if (period === 'custom') {
            if (!startDate || !endDate) {
                toast.error(t('common.exportDatesRequired', 'يرجى تحديد تاريخ البداية والنهاية للفترة المخصصة'));
                return;
            }
            if (new Date(startDate) > new Date(endDate)) {
                toast.error(t('common.exportDatesInvalid', 'تاريخ البداية لا يمكن أن يكون بعد تاريخ النهاية'));
                return;
            }
        }

        try {
            await onExport({
                period,
                startDate: period === 'custom' ? startDate : (period === 'current_month' ? currentMonth.startDate : undefined),
                endDate: period === 'custom' ? endDate : (period === 'current_month' ? currentMonth.endDate : undefined),
                monthName: currentMonth.monthName
            });
        } catch (error) {
            console.error('Export error in modal:', error);
        }
    };

    return (
        <div 
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transform animate-in zoom-in-95 duration-200">
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850">
                    <div className="flex items-center gap-3.5">
                        <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-sm">
                            <FileSpreadsheet size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                {title || t('common.exportExcelTitle', 'تصدير شيت إكسيل (Excel Export)')}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {subtitle || t('common.exportExcelSubtitle', 'حدد الفترة الزمنية المراد تصدير بياناتها')}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => !isExporting && onClose()}
                        disabled={isExporting}
                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 space-y-4">
                    {recordCount !== null && (
                        <div className="text-xs bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 px-3.5 py-2 rounded-xl flex items-center justify-between border border-slate-200/60 dark:border-slate-700/60">
                            <span>{t('common.currentMatchingRecords', 'البيانات المعروضة حالياً:')}</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                {recordCount.toLocaleString()}
                            </span>
                        </div>
                    )}

                    <div className="space-y-3">
                        {/* Option 1: Current Month */}
                        <div
                            onClick={() => !isExporting && setPeriod('current_month')}
                            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                                period === 'current_month'
                                    ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-sm'
                                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                            }`}
                        >
                            <input
                                type="radio"
                                id="period_current_month"
                                name="export_period_selection"
                                checked={period === 'current_month'}
                                onChange={() => setPeriod('current_month')}
                                className="mt-1 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                            />
                            <div className="flex-1">
                                <label 
                                    htmlFor="period_current_month" 
                                    className="font-bold text-sm text-slate-900 dark:text-white cursor-pointer flex items-center gap-2"
                                >
                                    <Clock size={16} className="text-emerald-600 dark:text-emerald-400" />
                                    <span>{t('common.currentMonth', 'الشهر الحالي')} ({currentMonth.monthName})</span>
                                    <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full">
                                        افتراضي
                                    </span>
                                </label>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    تصدير بيانات شهر <strong>{currentMonth.monthName}</strong> (من 01 حتى نهاية الشهر)
                                </p>
                            </div>
                        </div>

                        {/* Option 2: Custom Date Range */}
                        <div
                            className={`p-4 rounded-2xl border-2 transition-all ${
                                period === 'custom'
                                    ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-sm'
                                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                            }`}
                        >
                            <div 
                                className="flex items-start gap-3.5 cursor-pointer"
                                onClick={() => !isExporting && setPeriod('custom')}
                            >
                                <input
                                    type="radio"
                                    id="period_custom"
                                    name="export_period_selection"
                                    checked={period === 'custom'}
                                    onChange={() => setPeriod('custom')}
                                    className="mt-1 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                                />
                                <div className="flex-1">
                                    <label 
                                        htmlFor="period_custom" 
                                        className="font-bold text-sm text-slate-900 dark:text-white cursor-pointer flex items-center gap-2"
                                    >
                                        <Calendar size={16} className="text-emerald-600 dark:text-emerald-400" />
                                        <span>{t('common.customPeriod', 'فترة مخصصة (تحديد التواريخ)')}</span>
                                    </label>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        تحديد تاريخ بداية وتاريخ نهاية مخصصين بدقة
                                    </p>
                                </div>
                            </div>

                            {period === 'custom' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-3 border-t border-emerald-200/50 dark:border-emerald-800/40">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                            من تاريخ:
                                        </label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            onChange={(e) => setStartDate(e.target.value)}
                                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                            إلى تاريخ:
                                        </label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Option 3: All Time */}
                        <div
                            onClick={() => !isExporting && setPeriod('all')}
                            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                                period === 'all'
                                    ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-sm'
                                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                            }`}
                        >
                            <input
                                type="radio"
                                id="period_all"
                                name="export_period_selection"
                                checked={period === 'all'}
                                onChange={() => setPeriod('all')}
                                className="mt-1 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                            />
                            <div className="flex-1">
                                <label 
                                    htmlFor="period_all" 
                                    className="font-bold text-sm text-slate-900 dark:text-white cursor-pointer flex items-center gap-2"
                                >
                                    <Layers size={16} className="text-emerald-600 dark:text-emerald-400" />
                                    <span>{t('common.allPeriods', 'كافة الفترات (جميع البيانات)')}</span>
                                </label>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    تصدير كامل البيانات المسجلة بالمنصة دون تقيد بفترة معينة
                                </p>
                            </div>
                        </div>
                    </div>

                    {extraOptions}

                    <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 dark:border-blue-900/50 flex items-center gap-2.5 text-xs text-blue-700 dark:text-blue-300">
                        <CheckCircle2 size={16} className="shrink-0 text-blue-500" />
                        <span>يتم تجهيز الملف متوافقاً كلياً مع برامج Microsoft Excel بترميز UTF-8 مع الحفاظ التام على النصوص العربية.</span>
                    </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isExporting}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                        {t('common.cancel', 'إلغاء')}
                    </button>

                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isExporting}
                        className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isExporting ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                <span>{t('common.exporting', 'جاري التصدير...')}</span>
                            </>
                        ) : (
                            <>
                                <Download size={16} />
                                <span>{t('common.downloadExcel', 'تصدير وتحميل الإكسيل')}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ExportExcelModal;

