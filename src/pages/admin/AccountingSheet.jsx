import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { adminService } from '../../services/new-api';
import WhatsAppButton from '../../components/admin/WhatsAppButton';
import { toast } from 'react-toastify';
import { 
    FileSpreadsheet, Download, RefreshCw, Search,
    Calendar, DollarSign, Percent, ShieldCheck,
    Users, Briefcase, Award, Building, CreditCard, ChevronDown, 
    ChevronUp, Settings2, CheckCircle2
} from 'lucide-react';

const toAmount = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount : 0;
};

const formatCurrency = (val) => {
    const num = toAmount(val);
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatCourseType = (type) => {
    switch (type) {
        case 'live':
        case 'online':
            return 'أونلاين مباشر (Live)';
        case 'onsite':
        case 'offline':
            return 'حضوري / أوفلاين (Onsite)';
        case 'recorded':
            return 'مسجلة (Recorded)';
        default:
            return type || '—';
    }
};

const getGatewayBadge = (gw) => {
    const lower = String(gw || '').toLowerCase();
    if (lower === 'tamara') {
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">تمارا (Tamara)</span>;
    }
    if (lower === 'tabby') {
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">تابي (Tabby)</span>;
    }
    if (lower === 'paymob') {
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">باي موب (Paymob)</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300">تسجيل يدوي</span>;
};

const AccountingSheet = () => {
    const { i18n } = useTranslation();
    const isRTL = !i18n?.language || i18n.language.startsWith('ar');

    // Filter states
    const [timeRange, setTimeRange] = useState('currentMonth'); // 'currentMonth', 'lastMonth', 'thisYear', 'custom', 'all'
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [gatewayFilter, setGatewayFilter] = useState('all');

    // Data states
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [showRatesConfig, setShowRatesConfig] = useState(false);

    // Configurable percentage rates (Default matching the official sheet)
    const [rates, setRates] = useState({
        rateAhmed: 0.02,        // 2%
        rateAbuSalman: 0.05,    // 5%
        rateInstructors: 0.40,  // 40%
        rateOperations: 0.20,   // 20%
        rateDrAbdullah: 0.10,   // 10%
        rateVat: 0.15,          // 15%
        ratePaymob: 0.03,       // 3%
        rateTabbyTamara: 0.07   // 7%
    });

    const fetchData = useCallback(async (customDateRange = {}) => {
        try {
            setLoading(true);
            const params = {
                timeRange,
                gateway: gatewayFilter,
                ...rates
            };
            if (timeRange === 'custom') {
                if (customDateRange.startDate) params.startDate = customDateRange.startDate;
                if (customDateRange.endDate) params.endDate = customDateRange.endDate;
            }

            const res = await adminService.getAccountingSheet(params);
            if (res?.success) {
                setData(res);
            } else {
                toast.error(res?.message || 'فشل جلب بيانات شيت الحسابات');
            }
        } catch (error) {
            console.error('Failed to fetch accounting sheet data:', error);
            toast.error('حدث خطأ أثناء تحميل بيانات شيت الحسابات');
        } finally {
            setLoading(false);
        }
    }, [timeRange, gatewayFilter, rates]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleApplyCustomDates = () => {
        if (!customStartDate || !customEndDate) {
            toast.error('يرجى تحديد تاريخ البداية والنهاية');
            return;
        }
        if (new Date(customStartDate) > new Date(customEndDate)) {
            toast.error('تاريخ البداية لا يمكن أن يكون بعد تاريخ النهاية');
            return;
        }
        fetchData({ startDate: customStartDate, endDate: customEndDate });
    };

    // Filtered transactions client-side if search query is typed live
    const transactions = useMemo(() => {
        if (!data?.transactions) return [];
        if (!searchQuery.trim()) return data.transactions;
        const q = searchQuery.toLowerCase().trim();
        return data.transactions.filter(it => 
            (it.studentName || '').toLowerCase().includes(q) ||
            (it.phone || '').includes(q) ||
            (it.email || '').toLowerCase().includes(q) ||
            (it.coursesTitle || '').toLowerCase().includes(q) ||
            String(it.orderId || '').toLowerCase().includes(q)
        );
    }, [data, searchQuery]);

    // Recalculate summary if client-side search is applied
    const summary = useMemo(() => {
        return transactions.reduce((acc, it) => {
            acc.subtotal += toAmount(it.subtotal);
            acc.discountAmount += toAmount(it.discountAmount);
            acc.totalPaid += toAmount(it.totalPaid);
            acc.paymobFee += toAmount(it.paymobFee);
            acc.tabbyTamaraFee += toAmount(it.tabbyTamaraFee);
            acc.gatewayFees += toAmount(it.paymobFee) + toAmount(it.tabbyTamaraFee);
            acc.vat += toAmount(it.vat);
            acc.netAfterVat += toAmount(it.netAfterVat);
            acc.engAhmed += toAmount(it.engAhmed);
            acc.abuSalman += toAmount(it.abuSalman);
            acc.instructors += toAmount(it.instructors);
            acc.operations += toAmount(it.operations);
            acc.platformNetProfit += toAmount(it.platformNetProfit);
            acc.drAbdullah += toAmount(it.drAbdullah);
            return acc;
        }, {
            subtotal: 0, discountAmount: 0, totalPaid: 0, paymobFee: 0,
            tabbyTamaraFee: 0, gatewayFees: 0, vat: 0, netAfterVat: 0,
            engAhmed: 0, abuSalman: 0, instructors: 0, operations: 0,
            platformNetProfit: 0, drAbdullah: 0
        });
    }, [transactions]);

    // Excel Export matching exact columns A to U of user sheet
    const handleExportExcel = () => {
        if (!transactions || transactions.length === 0) {
            toast.warning('لا توجد بيانات لتصديرها');
            return;
        }

        try {
            setExporting(true);

            const headers = [
                'اسم الطالب بالكامل',
                'رقم الهاتف كاملاً',
                'الدورات المشتراة',
                'نوع الدورة (مسجلة / أونلاين / حضوري)',
                'التصنيف / المجال',
                'المبلغ الإجمالي الأصلي (Subtotal)',
                'قيمة الخصم',
                'المبلغ الصافي المدفوع (Total Paid)',
                'بوابة الدفع (Gateway)',
                'حالة الدفع (Status)',
                'تاريخ آخر تحديث (Updated At)',
                `Paymob ${(rates.ratePaymob * 100).toFixed(0)}%`,
                `Tabby or Tamara ${(rates.rateTabbyTamara * 100).toFixed(0)}%`,
                `قيمة الضريبة المضافة ${(rates.rateVat * 100).toFixed(0)}%`,
                'المبلغ الصافي المدفوع بعد خصم الضريبة',
                `نسبة م احمد ${(rates.rateAhmed * 100).toFixed(0)}%`,
                `نسبة أبو سلمان ${(rates.rateAbuSalman * 100).toFixed(0)}%`,
                `نسبة المحاضرين ${(rates.rateInstructors * 100).toFixed(0)}%`,
                `نسبة مرتبات العاملين والايجار والتشغيل ${(rates.rateOperations * 100).toFixed(0)}%`,
                'صافي أرباح المنصة',
                `نسبة دكتور عبداللة ${(rates.rateDrAbdullah * 100).toFixed(0)}%`
            ];

            const rows = transactions.map(item => {
                const dateStr = item.date ? new Date(item.date).toLocaleString(isRTL ? 'ar-SA' : 'en-US') : '—';
                const phoneStr = item.phone ? `="${item.phone}"` : '—';

                return [
                    item.studentName || '—',
                    phoneStr,
                    item.coursesTitle || '—',
                    formatCourseType(item.courseType),
                    item.category || '—',
                    (item.subtotal || 0).toFixed(2),
                    (item.discountAmount || 0).toFixed(2),
                    (item.totalPaid || 0).toFixed(2),
                    item.gateway || '—',
                    item.status || 'مكتمل',
                    dateStr,
                    (item.paymobFee || 0).toFixed(2),
                    (item.tabbyTamaraFee || 0).toFixed(2),
                    (item.vat || 0).toFixed(2),
                    (item.netAfterVat || 0).toFixed(2),
                    (item.engAhmed || 0).toFixed(2),
                    (item.abuSalman || 0).toFixed(2),
                    (item.instructors || 0).toFixed(2),
                    (item.operations || 0).toFixed(2),
                    (item.platformNetProfit || 0).toFixed(2),
                    (item.drAbdullah || 0).toFixed(2)
                ];
            });

            // Summary row at the bottom (Row 32 in Excel)
            const summaryRow = [
                'الإجمالي الكلي',
                '',
                '',
                '',
                '',
                (summary.subtotal || 0).toFixed(2),
                (summary.discountAmount || 0).toFixed(2),
                (summary.totalPaid || 0).toFixed(2),
                '',
                '',
                '',
                (summary.paymobFee || 0).toFixed(2),
                (summary.tabbyTamaraFee || 0).toFixed(2),
                (summary.vat || 0).toFixed(2),
                (summary.netAfterVat || 0).toFixed(2),
                (summary.engAhmed || 0).toFixed(2),
                (summary.abuSalman || 0).toFixed(2),
                (summary.instructors || 0).toFixed(2),
                (summary.operations || 0).toFixed(2),
                (summary.platformNetProfit || 0).toFixed(2),
                (summary.drAbdullah || 0).toFixed(2)
            ];

            const escapeCSV = (value) => {
                const str = String(value ?? '').replace(/"/g, '""');
                return `"${str}"`;
            };

            const csvContent = '\uFEFF' + [
                headers.map(escapeCSV).join(','),
                ...rows.map(row => row.map(escapeCSV).join(',')),
                summaryRow.map(escapeCSV).join(',')
            ].join('\r\n');

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `حسابات_المنصة_${data?.periodName || 'شيت'}_${new Date().toISOString().slice(0, 10)}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast.success(`تم تصدير شيت الحسابات بنجاح (${transactions.length} عملية)`);
        } catch (error) {
            console.error('Export error:', error);
            toast.error('حدث خطأ أثناء تصدير شيت الحسابات');
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-12">
            {/* Page Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-3.5">
                    <div className="p-3 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-sm">
                        <FileSpreadsheet size={28} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">شيت الحسابات</h1>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                                {data?.periodName || 'الشهر الحالي'}
                            </span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                            حسابات وأرباح المنصة وتوزيع الإيرادات والضرائب ونسب الشركاء والمحاضرين وصافي أرباح المنصة
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setShowRatesConfig(!showRatesConfig)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors border ${
                            showRatesConfig
                                ? 'bg-slate-800 border-slate-800 text-white dark:bg-white dark:text-slate-900'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-300'
                        }`}
                    >
                        <Settings2 size={15} />
                        <span>إعدادات النسب</span>
                        {showRatesConfig ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>

                    <button
                        type="button"
                        onClick={handleExportExcel}
                        disabled={exporting || transactions.length === 0}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition-all shadow-sm shadow-emerald-600/20 active:scale-95 cursor-pointer"
                        title="تصدير شيت إكسيل مطابق للمعايير المحاسبية"
                    >
                        <Download size={15} />
                        <span>{exporting ? 'جاري التصدير...' : 'تصدير شيت الإكسيل (Excel)'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => fetchData(timeRange === 'custom'
                            ? { startDate: customStartDate, endDate: customEndDate }
                            : {})}
                        disabled={loading}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        title="تحديث البيانات"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {/* Rates Configuration Drawer */}
            {showRatesConfig && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in slide-in-from-top-3 duration-300">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Settings2 size={18} className="text-blue-500" />
                            <h3 className="font-bold text-sm text-slate-800 dark:text-white">نسب وتوزيعات شيت الحسابات الرسمية</h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setRates({
                                    rateAhmed: 0.02,
                                    rateAbuSalman: 0.05,
                                    rateInstructors: 0.40,
                                    rateOperations: 0.20,
                                    rateDrAbdullah: 0.10,
                                    rateVat: 0.15,
                                    ratePaymob: 0.03,
                                    rateTabbyTamara: 0.07
                                });
                                toast.info('تمت استعادة النسب الافتراضية');
                            }}
                            className="text-xs text-blue-600 hover:underline"
                        >
                            استعادة النسب الافتراضية
                        </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">Paymob %</label>
                            <input
                                type="number"
                                step="0.5"
                                value={rates.ratePaymob * 100}
                                onChange={(e) => setRates({ ...rates, ratePaymob: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">Tabby/Tamara %</label>
                            <input
                                type="number"
                                step="0.5"
                                value={rates.rateTabbyTamara * 100}
                                onChange={(e) => setRates({ ...rates, rateTabbyTamara: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">الضريبة 15%</label>
                            <input
                                type="number"
                                step="1"
                                value={rates.rateVat * 100}
                                onChange={(e) => setRates({ ...rates, rateVat: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">م/ أحمد %</label>
                            <input
                                type="number"
                                step="0.5"
                                value={rates.rateAhmed * 100}
                                onChange={(e) => setRates({ ...rates, rateAhmed: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">أبو سلمان %</label>
                            <input
                                type="number"
                                step="0.5"
                                value={rates.rateAbuSalman * 100}
                                onChange={(e) => setRates({ ...rates, rateAbuSalman: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">المحاضرين %</label>
                            <input
                                type="number"
                                step="1"
                                value={rates.rateInstructors * 100}
                                onChange={(e) => setRates({ ...rates, rateInstructors: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">تشغيل وإيجار %</label>
                            <input
                                type="number"
                                step="1"
                                value={rates.rateOperations * 100}
                                onChange={(e) => setRates({ ...rates, rateOperations: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                            <label className="text-[11px] font-medium text-slate-500 block mb-1">د/ عبدالله %</label>
                            <input
                                type="number"
                                step="1"
                                value={rates.rateDrAbdullah * 100}
                                onChange={(e) => setRates({ ...rates, rateDrAbdullah: Number(e.target.value) / 100 })}
                                className="w-full text-center font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Period Filters & Controls */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Period Pills */}
                <div className="flex items-center gap-1.5 flex-wrap bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button
                        type="button"
                        onClick={() => setTimeRange('currentMonth')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            timeRange === 'currentMonth'
                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        الشهر الحالي
                    </button>
                    <button
                        type="button"
                        onClick={() => setTimeRange('lastMonth')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            timeRange === 'lastMonth'
                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        الشهر السابق
                    </button>
                    <button
                        type="button"
                        onClick={() => setTimeRange('thisYear')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            timeRange === 'thisYear'
                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        هذا العام
                    </button>
                    <button
                        type="button"
                        onClick={() => setTimeRange('all')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            timeRange === 'all'
                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        كافة الفترات (الكل)
                    </button>
                    <button
                        type="button"
                        onClick={() => setTimeRange('custom')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            timeRange === 'custom'
                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        فترة مخصصة...
                    </button>
                </div>

                {/* Gateway Filter & Search */}
                <div className="flex items-center gap-2">
                    <select
                        value={gatewayFilter}
                        onChange={(e) => setGatewayFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 outline-none"
                    >
                        <option value="all">كل بوابات الدفع</option>
                        <option value="paymob">باي موب (Paymob)</option>
                        <option value="tamara">تمارا (Tamara)</option>
                        <option value="tabby">تابي (Tabby)</option>
                        <option value="يدوي">تسجيل يدوي</option>
                    </select>

                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                        <input
                            type="text"
                            placeholder="بحث بالطالب، الهاتف، الدورة..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-3 pr-9 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                        />
                    </div>
                </div>
            </div>

            {/* Custom Date Pickers (if timeRange === 'custom') */}
            {timeRange === 'custom' && (
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 flex flex-wrap items-center gap-3 animate-in fade-in duration-200">
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                        <Calendar size={15} />
                        تحديد الفترة المخصصة:
                    </span>
                    <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-600 dark:text-slate-400">من:</label>
                        <input
                            type="date"
                            value={customStartDate}
                            onChange={(e) => setCustomStartDate(e.target.value)}
                            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-600 dark:text-slate-400">إلى:</label>
                        <input
                            type="date"
                            value={customEndDate}
                            onChange={(e) => setCustomEndDate(e.target.value)}
                            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={handleApplyCustomDates}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                    >
                        تطبيق التاريخ
                    </button>
                </div>
            )}

            {/* KPI Cards (Totals row) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {/* 1. Total Paid (H) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">إجمالي التحصيل (شامل الضريبة)</span>
                        <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
                            <DollarSign size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-slate-800 dark:text-white">
                        {formatCurrency(summary.totalPaid)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود H في الشيت</span>
                </div>

                {/* 2. VAT 15% (N) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">الضريبة المضافة (15%)</span>
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
                            <Percent size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
                        {formatCurrency(summary.vat)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود N (H*15%/1.15)</span>
                </div>

                {/* 3. Net After VAT (O) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">الصافي بعد خصم الضريبة</span>
                        <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600">
                            <CheckCircle2 size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
                        {formatCurrency(summary.netAfterVat)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود O (H - N)</span>
                </div>

                {/* 4. Gateway Fees (L + M) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">رسوم بوابات الدفع</span>
                        <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">
                            <CreditCard size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400">
                        {formatCurrency(summary.gatewayFees)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">L (Paymob) + M (Tabby/Tamara)</span>
                </div>

                {/* 5. Platform Net Profit (T) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-emerald-300 dark:border-emerald-800/80 shadow-md bg-gradient-to-br from-emerald-50/40 to-transparent dark:from-emerald-950/20">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">صافي أرباح المنصة</span>
                        <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-sm">
                            <Award size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
                        {formatCurrency(summary.platformNetProfit)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">العمود T في الشيت</span>
                </div>

                {/* 6. Eng. Ahmed 2% (P) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">نسبة م/ أحمد (2%)</span>
                        <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600">
                            <Briefcase size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400">
                        {formatCurrency(summary.engAhmed)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود P (O * 2%)</span>
                </div>

                {/* 7. Abu Salman 5% (Q) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">نسبة أبو سلمان (5%)</span>
                        <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
                            <ShieldCheck size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(summary.abuSalman)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود Q (O * 5%)</span>
                </div>

                {/* 8. Instructors 40% (R) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">نسبة المحاضرين (40%)</span>
                        <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600">
                            <Users size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-teal-600 dark:text-teal-400">
                        {formatCurrency(summary.instructors)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود R (O * 40%)</span>
                </div>

                {/* 9. Operations & Rent 20% (S) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">التشغيل والإيجار والرواتب (20%)</span>
                        <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600">
                            <Building size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-cyan-600 dark:text-cyan-400">
                        {formatCurrency(summary.operations)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود S (O * 20%)</span>
                </div>

                {/* 10. Dr. Abdullah 10% (U) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500">نسبة د/ عبدالله (10%)</span>
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
                            <Award size={16} />
                        </div>
                    </div>
                    <p className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
                        {formatCurrency(summary.drAbdullah)} <span className="text-xs font-normal text-slate-400">SAR</span>
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">العمود U (T * 10%)</span>
                </div>
            </div>

            {/* Table Section */}
            <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-slate-800 dark:text-white">
                            جدول تفاصيل العمليات والمعاملات
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {transactions.length} عملية
                        </span>
                    </div>
                </div>

                {loading ? (
                    <div className="p-16 flex justify-center items-center">
                        <RefreshCw className="animate-spin text-emerald-600" size={32} />
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="p-16 text-center text-slate-400">
                        <FileSpreadsheet size={48} className="mx-auto mb-3 opacity-30" />
                        <p className="font-medium text-slate-600 dark:text-slate-300">لا توجد عمليات دفع أو تسجيل في هذه الفترة</p>
                        <p className="text-xs text-slate-400 mt-1">جرّب تغيير الفترة الزمنية من الشريط أعلاه لعرض السجلات السابقة أو اختر &quot;كافة الفترات&quot;</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                                <tr>
                                    <th className="p-3.5">#</th>
                                    <th className="p-3.5">اسم الطالب</th>
                                    <th className="p-3.5">الهاتف</th>
                                    <th className="p-3.5 min-w-[200px]">الدورات المشتراة</th>
                                    <th className="p-3.5">نوع الدورة</th>
                                    <th className="p-3.5">البوابة</th>
                                    <th className="p-3.5">المبلغ المدفوع (H)</th>
                                    <th className="p-3.5">Paymob 3% (L)</th>
                                    <th className="p-3.5">Tabby/Tam 7% (M)</th>
                                    <th className="p-3.5">الضريبة 15% (N)</th>
                                    <th className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300">الصافي بعد الضريبة (O)</th>
                                    <th className="p-3.5">م/ أحمد 2% (P)</th>
                                    <th className="p-3.5">أبو سلمان 5% (Q)</th>
                                    <th className="p-3.5">المحاضرين 40% (R)</th>
                                    <th className="p-3.5">التشغيل 20% (S)</th>
                                    <th className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold">صافي المنصة (T)</th>
                                    <th className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-bold">د/ عبدالله 10% (U)</th>
                                    <th className="p-3.5">التاريخ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {transactions.map((it, idx) => (
                                    <tr key={it._id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors whitespace-nowrap">
                                        <td className="p-3.5 text-slate-400 font-mono">{idx + 1}</td>
                                        <td className="p-3.5">
                                            <div className="font-semibold text-slate-800 dark:text-white">{it.studentName}</div>
                                            <div className="text-[10px] text-slate-400">{it.email}</div>
                                        </td>
                                        <td className="p-3.5 font-mono text-slate-600 dark:text-slate-300">
                                            <div className="flex items-center gap-1.5">
                                                <span dir="ltr">{it.phone || '—'}</span>
                                                {it.phone && it.phone !== '—' && (
                                                    <WhatsAppButton
                                                        phone={it.phone}
                                                        name={it.studentName || ''}
                                                        message={`مرحباً ${it.studentName || ''}، نتواصل معك من أكاديمية AEC بخصوص "${it.coursesTitle || ''}".`}
                                                        variant="icon"
                                                        className="w-6 h-6"
                                                    />
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-3.5 max-w-xs truncate" title={it.coursesTitle}>
                                            <span className="font-medium text-slate-800 dark:text-slate-200">{it.coursesTitle}</span>
                                        </td>
                                        <td className="p-3.5">
                                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                                {formatCourseType(it.courseType)}
                                            </span>
                                        </td>
                                        <td className="p-3.5">{getGatewayBadge(it.gateway)}</td>
                                        <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(it.totalPaid)}
                                        </td>
                                        <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">
                                            {formatCurrency(it.paymobFee)}
                                        </td>
                                        <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">
                                            {formatCurrency(it.tabbyTamaraFee)}
                                        </td>
                                        <td className="p-3.5 font-mono text-amber-600 dark:text-amber-400">
                                            {formatCurrency(it.vat)}
                                        </td>
                                        <td className="p-3.5 font-mono font-semibold bg-blue-50/30 dark:bg-blue-950/10 text-blue-700 dark:text-blue-300">
                                            {formatCurrency(it.netAfterVat)}
                                        </td>
                                        <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">
                                            {formatCurrency(it.engAhmed)}
                                        </td>
                                        <td className="p-3.5 font-mono text-slate-600 dark:text-slate-400">
                                            {formatCurrency(it.abuSalman)}
                                        </td>
                                        <td className="p-3.5 font-mono text-teal-600 dark:text-teal-400">
                                            {formatCurrency(it.instructors)}
                                        </td>
                                        <td className="p-3.5 font-mono text-cyan-600 dark:text-cyan-400">
                                            {formatCurrency(it.operations)}
                                        </td>
                                        <td className="p-3.5 font-mono font-bold bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300">
                                            {formatCurrency(it.platformNetProfit)}
                                        </td>
                                        <td className="p-3.5 font-mono font-bold bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300">
                                            {formatCurrency(it.drAbdullah)}
                                        </td>
                                        <td className="p-3.5 text-slate-500 whitespace-nowrap">
                                            {it.date ? new Date(it.date).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
                                                year: 'numeric', month: '2-digit', day: '2-digit'
                                            }) : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            {/* Summary Footer Row */}
                            <tfoot className="bg-slate-100 dark:bg-slate-900 border-t-2 border-slate-300 dark:border-slate-700 font-bold whitespace-nowrap text-slate-900 dark:text-white">
                                <tr>
                                    <td colSpan="6" className="p-3.5 text-right font-extrabold text-sm">الإجمالي الكلي للفترة</td>
                                    <td className="p-3.5 font-mono text-sm">{formatCurrency(summary.totalPaid)}</td>
                                    <td className="p-3.5 font-mono">{formatCurrency(summary.paymobFee)}</td>
                                    <td className="p-3.5 font-mono">{formatCurrency(summary.tabbyTamaraFee)}</td>
                                    <td className="p-3.5 font-mono text-amber-600 dark:text-amber-400">{formatCurrency(summary.vat)}</td>
                                    <td className="p-3.5 font-mono text-blue-700 dark:text-blue-300 bg-blue-100/50 dark:bg-blue-900/30">{formatCurrency(summary.netAfterVat)}</td>
                                    <td className="p-3.5 font-mono">{formatCurrency(summary.engAhmed)}</td>
                                    <td className="p-3.5 font-mono">{formatCurrency(summary.abuSalman)}</td>
                                    <td className="p-3.5 font-mono text-teal-600">{formatCurrency(summary.instructors)}</td>
                                    <td className="p-3.5 font-mono text-cyan-600">{formatCurrency(summary.operations)}</td>
                                    <td className="p-3.5 font-mono font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-900/40">{formatCurrency(summary.platformNetProfit)}</td>
                                    <td className="p-3.5 font-mono font-extrabold text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-900/40">{formatCurrency(summary.drAbdullah)}</td>
                                    <td className="p-3.5"></td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AccountingSheet;

