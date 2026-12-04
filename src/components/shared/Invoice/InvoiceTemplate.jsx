import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../hooks/useLanguage';
import {
    Printer,
    Download,
    CheckCircle2,
    Calendar,
    FileText,
    Receipt,
    CreditCard,
    Hash,
    User,
    Mail,
    Phone,
    Globe,
    GraduationCap,
    Coins,
    Laptop,
    Radio,
    MapPin,
    ShieldCheck,
    Building2,
    Check
} from 'lucide-react';

/**
 * Official AEC Academy Tax Invoice Template
 * مصممة وفق المعايير المعتمدة للفواتير الضريبية المبسطة مع تعريب كامل وتكيف تلقائي مع لغة الموقع
 */
export const InvoiceTemplate = ({ invoiceData, showControls = true, onPrint }) => {
    const { t } = useTranslation();
    const { language, isRTL } = useLanguage();
    const invoiceRef = useRef(null);

    if (!invoiceData) return null;

    // Normalize invoice data
    const {
        invoiceNumber = 'INV-2026-00001',
        orderNumber = 'AEC-ORD-00001',
        issueDate = new Date(),
        paymentStatus = 'completed',
        student = {},
        courses = [],
        paymentMethod = 'mada',
        transactionRef = 'TXN-00000000',
        subtotal = 0,
        couponCode = null,
        discountAmount = 0,
        taxAmount = 0,
        grandTotal = 0,
        verificationUrl = ''
    } = invoiceData;

    // Format dates based on language
    const dateObj = issueDate ? new Date(issueDate) : new Date();

    const arabicMonths = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    const englishMonths = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const formattedDateAr = `${dateObj.getDate()} ${arabicMonths[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
    const formattedDateEn = `${englishMonths[dateObj.getMonth()]} ${dateObj.getDate()}, ${dateObj.getFullYear()}`;
    const primaryDate = isRTL ? formattedDateAr : formattedDateEn;
    const secondaryDate = isRTL ? formattedDateEn : formattedDateAr;

    // Normalize student info
    const studentName = student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || (isRTL ? 'المتدرب الكريم' : 'Valued Student');
    const studentEmail = student.email || '—';
    const studentPhone = student.phone ? (student.phoneCode ? `${student.phoneCode} ${student.phone}` : student.phone) : '—';

    // Format currency numbers
    const formatMoney = (amount) => {
        const num = Number(amount) || 0;
        return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const currencySymbol = isRTL ? 'ر.س' : 'SAR';

    // Normalize payment method label
    const getPaymentMethodDisplay = (gateway) => {
        const g = String(gateway || '').toLowerCase();
        if (g.includes('tabby')) return { ar: 'تابي (أقساط شهرية ميسرة)', en: 'Tabby (Monthly Installments)' };
        if (g.includes('tamara')) return { ar: 'تمارا (دفع ميسر / أقساط)', en: 'Tamara (Split in 4)' };
        if (g.includes('apple')) return { ar: 'أبل باي (Apple Pay)', en: 'Apple Pay' };
        if (g.includes('manual') || g.includes('admin')) return { ar: 'تسجيل إداري معتمد', en: 'Admin Manual Registration' };
        if (g.includes('bank') || g.includes('transfer')) return { ar: 'تحويل بنكي رسمي', en: 'Official Bank Transfer' };
        if (g.includes('visa') || g.includes('master')) return { ar: 'بطاقة ائتمانية (Visa / MasterCard)', en: 'Credit Card (Visa / MasterCard)' };
        return { ar: 'مدى / بطاقة بنكية (Mada)', en: 'Mada / Debit Card' };
    };

    const methodDisplay = getPaymentMethodDisplay(paymentMethod);

    // Calculate finances
    const calculatedSubtotal = subtotal > 0
        ? subtotal
        : (courses.length > 0 
            ? courses.reduce((sum, c) => sum + (Number(c.price) || Number(c.paymentAmount) || 0), 0)
            : grandTotal);

    const calculatedGrandTotal = grandTotal > 0 ? grandTotal : Math.max(0, calculatedSubtotal - (discountAmount || 0));

    // Standard Saudi VAT: 15% (Tax fraction = 15/115 of total inclusive)
    const calculatedVat = taxAmount > 0
        ? taxAmount
        : Math.round(((calculatedGrandTotal * 15) / 115) * 100) / 100;

    const calculatedNetBeforeTax = Math.max(0, calculatedGrandTotal - calculatedVat);

    // QR Verification Data
    const frontendBase = typeof window !== 'undefined' ? window.location.origin : 'https://aectraining.com.sa';
    const qrData = verificationUrl || `${frontendBase}/verify-enrollment/${orderNumber}`;
    const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(qrData)}&margin=4`;

    const handlePrint = () => {
        if (onPrint) {
            onPrint();
        } else {
            window.print();
        }
    };

    return (
        <div className={`relative ${isRTL ? 'font-arabic' : 'font-sans'} print:p-0`}>
            {/* Action Bar (Visible on screen only) */}
            {showControls && (
                <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-[#004C97] dark:text-blue-400 flex items-center justify-center">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 dark:text-white text-sm sm:text-base">
                                {isRTL ? 'فاتورة ضريبية رسمية مبسطة' : 'Simplified Official Tax Invoice'}
                            </h3>
                            <p className="text-xs text-slate-500 font-mono">{invoiceNumber}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#002D62] hover:bg-[#071942] text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                        >
                            <Printer className="w-4 h-4" />
                            <span>{isRTL ? 'طباعة الفاتورة (A4)' : 'Print Invoice (A4)'}</span>
                        </button>
                    </div>
                </div>
            )}

            {/* THE PRINTABLE INVOICE SHEET (A4 Standard) */}
            <div
                ref={invoiceRef}
                id="printable-invoice"
                dir={isRTL ? 'rtl' : 'ltr'}
                className="invoice-sheet bg-white text-slate-800 rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden mx-auto max-w-4xl p-6 sm:p-10 relative print:m-0 print:p-6 print:max-w-none print:shadow-none print:rounded-none print:border-none"
                style={{
                    minHeight: '270mm',
                    boxSizing: 'border-box'
                }}
            >
                {/* Decorative Top Accent Ribbons */}
                <div className="absolute top-0 right-0 w-36 h-36 overflow-hidden pointer-events-none">
                    <div className="absolute -top-14 -right-14 w-32 h-32 rounded-full border-8 border-[#E31B23]/20" />
                    <div className="absolute -top-20 -right-4 w-40 h-40 rounded-full border-8 border-[#002D62]/15" />
                </div>
                <div className="absolute top-0 left-0 w-32 h-32 overflow-hidden pointer-events-none">
                    <div className="absolute -top-10 -left-10 w-28 h-28 rounded-full bg-gradient-to-br from-[#002D62]/10 to-[#E31B23]/10" />
                </div>

                {/* 1. HEADER ROW: LOGO, ORGANIZATION DETAILS & INVOICE NUMBER */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 border-b border-slate-100 pb-6 relative z-10">
                    {/* Logo & Entity Name */}
                    <div className="flex items-center gap-4 text-center sm:text-start">
                        <img
                            src="/assets/logo.png"
                            alt="AEC Academy Logo"
                            className="h-14 sm:h-16 w-auto object-contain"
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/logo.png';
                            }}
                        />
                        <div className="border-s-2 border-slate-200 ps-3 hidden sm:block">
                            <h2 className="text-sm font-black text-[#002D62] tracking-tight">
                                {isRTL ? 'أكاديمية التعليم المتطور للتدريب' : 'Advanced Education Center (AEC)'}
                            </h2>
                            <p className="text-[11px] text-slate-500 font-medium">
                                {isRTL ? 'منشأة تدريبية معتمدة بالمملكة العربية السعودية' : 'Accredited Professional Training Institution - KSA'}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                {isRTL ? 'الرقم الضريبي: 311234567800003' : 'VAT No: 311234567800003'}
                            </p>
                        </div>
                    </div>

                    {/* Tax Badge & Invoice Details */}
                    <div className={`flex flex-col ${isRTL ? 'sm:items-end text-right' : 'sm:items-start text-left'}`}>
                        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#002D62] text-white text-[11px] font-black tracking-wide shadow-sm">
                            <ShieldCheck size={14} className="text-emerald-400" />
                            <span>{isRTL ? 'فاتورة ضريبية مبسطة' : 'Simplified Tax Invoice'}</span>
                        </div>

                        <div className="mt-3 space-y-1">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                <Receipt className="w-4 h-4 text-[#004C97]" />
                                <span className="font-semibold text-slate-500">
                                    {isRTL ? 'رقم الفاتورة:' : 'Invoice No:'}
                                </span>
                                <span className="font-mono font-black text-sm text-[#002D62]">
                                    {invoiceNumber}
                                </span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                                {isRTL ? 'تاريخ وساعة الإصدار: ' : 'Issued At: '} {primaryDate}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. INVOICE TITLE WITH BRAND ACCENT */}
                <div className="text-center my-6 relative z-10">
                    <h1 className="text-2xl sm:text-3xl font-black text-[#002D62] tracking-tight">
                        {isRTL ? 'إيصال سداد دورة تدريبية معتمدة' : 'Official Course Payment Receipt'}
                    </h1>
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                        <div className="w-12 h-1 bg-[#002D62] rounded-full" />
                        <div className="w-5 h-1 bg-[#E31B23] rounded-full" />
                    </div>
                </div>

                {/* 3. FOUR ESSENTIAL METRICS CARDS */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6 relative z-10">
                    {/* Invoice Number */}
                    <div className="bg-[#F4F8FC] border border-[#D5E5F5] rounded-2xl p-3 text-center">
                        <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#004C97] flex items-center justify-center mx-auto mb-1.5">
                            <Receipt className="w-4 h-4" />
                        </div>
                        <div className="text-[10px] font-bold text-slate-500">
                            {isRTL ? 'رقم الفاتورة' : 'Invoice Number'}
                        </div>
                        <div className="text-xs sm:text-sm font-mono font-black text-[#002D62] mt-0.5 truncate">
                            {invoiceNumber}
                        </div>
                    </div>

                    {/* Payment Status */}
                    <div className="bg-[#F4F8FC] border border-[#D5E5F5] rounded-2xl p-3 text-center">
                        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div className="text-[10px] font-bold text-slate-500">
                            {isRTL ? 'حالة السداد' : 'Payment Status'}
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-emerald-600 mt-0.5 flex items-center justify-center gap-1">
                            <Check size={14} className="stroke-[3]" />
                            <span>{isRTL ? 'مدفوعة بالكامل' : 'Paid in Full'}</span>
                        </div>
                    </div>

                    {/* Issue Date */}
                    <div className="bg-[#F4F8FC] border border-[#D5E5F5] rounded-2xl p-3 text-center">
                        <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#004C97] flex items-center justify-center mx-auto mb-1.5">
                            <Calendar className="w-4 h-4" />
                        </div>
                        <div className="text-[10px] font-bold text-slate-500">
                            {isRTL ? 'تاريخ الإصدار' : 'Issue Date'}
                        </div>
                        <div className="text-xs font-bold text-[#002D62] mt-0.5">
                            {primaryDate}
                        </div>
                        <div className="text-[9px] font-mono text-slate-400">
                            {secondaryDate}
                        </div>
                    </div>

                    {/* Order Reference */}
                    <div className="bg-[#F4F8FC] border border-[#D5E5F5] rounded-2xl p-3 text-center">
                        <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#004C97] flex items-center justify-center mx-auto mb-1.5">
                            <FileText className="w-4 h-4" />
                        </div>
                        <div className="text-[10px] font-bold text-slate-500">
                            {isRTL ? 'رقم الطلب المرجعي' : 'Order Reference'}
                        </div>
                        <div className="text-xs sm:text-sm font-mono font-black text-[#002D62] mt-0.5 truncate">
                            {orderNumber}
                        </div>
                    </div>
                </div>

                {/* 4. STUDENT / BILL-TO INFORMATION CARD */}
                <div className="border border-[#D5E5F5] rounded-2xl overflow-hidden bg-[#F4F8FC] my-6 relative z-10">
                    <div className="bg-[#002D62] text-white px-5 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-blue-200" />
                            <span className="font-bold text-xs sm:text-sm">
                                {isRTL ? 'بيانات المتدرب (المشتري)' : 'Student Details (Bill To)'}
                            </span>
                        </div>
                        <span className="text-[11px] text-blue-200 font-semibold hidden sm:inline">
                            {isRTL ? 'متدرب مسجل رسمياً' : 'Verified Enrolled Student'}
                        </span>
                    </div>

                    <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {/* Name */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white text-[#004C97] border border-[#D5E5F5] flex items-center justify-center shrink-0 shadow-xs">
                                <User className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[10px] font-bold text-slate-400 block">
                                    {isRTL ? 'الاسم الكامل' : 'Full Name'}
                                </span>
                                <div className="text-xs sm:text-sm font-extrabold text-[#002D62] truncate">
                                    {studentName}
                                </div>
                            </div>
                        </div>

                        {/* Email */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white text-[#004C97] border border-[#D5E5F5] flex items-center justify-center shrink-0 shadow-xs">
                                <Mail className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[10px] font-bold text-slate-400 block">
                                    {isRTL ? 'البريد الإلكتروني' : 'Email Address'}
                                </span>
                                <div className="text-xs sm:text-sm font-mono font-bold text-[#002D62] truncate" dir="ltr">
                                    {studentEmail}
                                </div>
                            </div>
                        </div>

                        {/* Phone */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white text-[#004C97] border border-[#D5E5F5] flex items-center justify-center shrink-0 shadow-xs">
                                <Phone className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[10px] font-bold text-slate-400 block">
                                    {isRTL ? 'رقم الجوال' : 'Phone Number'}
                                </span>
                                <div className="text-xs sm:text-sm font-mono font-bold text-[#002D62] truncate" dir="ltr">
                                    {studentPhone}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 5. COURSES TABLE */}
                <div className="border border-[#D5E5F5] rounded-2xl overflow-hidden my-6 relative z-10 shadow-xs">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-[#002D62] text-white font-bold text-[11px] sm:text-xs">
                                <th className="py-3.5 px-3 text-center w-12">#</th>
                                <th className="py-3.5 px-4 text-start">
                                    {isRTL ? 'اسم الدورة / الوصف والمسار' : 'Course Description & Training Track'}
                                </th>
                                <th className="py-3.5 px-3 text-center w-20">
                                    {isRTL ? 'الكمية' : 'Qty'}
                                </th>
                                <th className="py-3.5 px-4 text-center w-28">
                                    {isRTL ? 'سعر الوحدة' : 'Unit Price'}
                                </th>
                                <th className="py-3.5 px-4 text-end w-32">
                                    {isRTL ? 'الإجمالي' : 'Total'}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D5E5F5] bg-white">
                            {courses.length > 0 ? (
                                courses.map((course, idx) => {
                                    const title = course.title || course.name || (isRTL ? 'دورة تدريبية احترافية معتمدة' : 'Certified Professional Course');
                                    const price = Number(course.price) || Number(course.paymentAmount) || (calculatedSubtotal / courses.length);
                                    const courseType = course.courseType || 'recorded';

                                    const typeBadge = courseType === 'live'
                                        ? { label: isRTL ? 'بث مباشر تفاعلي (Online Live)' : 'Interactive Live Online', icon: Radio, bg: 'bg-purple-100 text-purple-700' }
                                        : courseType === 'onsite'
                                        ? { label: isRTL ? 'تدريب حضوري (Onsite)' : 'Onsite Classroom Training', icon: MapPin, bg: 'bg-amber-100 text-amber-700' }
                                        : { label: isRTL ? 'تدريب إلكتروني (مسجلة)' : 'Self-Paced Recorded Course', icon: Laptop, bg: 'bg-blue-100 text-blue-700' };

                                    const TypeIcon = typeBadge.icon;

                                    return (
                                        <tr key={course._id || idx} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="py-4 px-3 text-center font-mono font-bold text-[#002D62]">
                                                {idx + 1}
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                                                    {title}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${typeBadge.bg}`}>
                                                        <TypeIcon className="w-3 h-3" />
                                                        <span>{typeBadge.label}</span>
                                                    </span>
                                                    {course.instructor && (
                                                        <span className="text-[10px] text-slate-500">
                                                            {isRTL ? 'المحاضر:' : 'Instructor:'} {course.instructor.name || `${course.instructor.firstName || ''} ${course.instructor.lastName || ''}`.trim()}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-3 text-center font-mono font-bold text-slate-700">
                                                1
                                            </td>
                                            <td className="py-4 px-4 text-center font-mono font-bold text-slate-700">
                                                {formatMoney(price)} <span className="text-[10px] font-normal">{currencySymbol}</span>
                                            </td>
                                            <td className="py-4 px-4 text-end font-mono font-extrabold text-[#002D62]">
                                                {formatMoney(price)} <span className="text-[10px] font-normal">{currencySymbol}</span>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td className="py-4 px-3 text-center font-mono font-bold text-[#002D62]">1</td>
                                    <td className="py-4 px-4">
                                        <div className="font-bold text-slate-900 text-xs sm:text-sm">
                                            {isRTL ? 'دورة تدريبية معتمدة' : 'Certified Professional Course'}
                                        </div>
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                            {isRTL ? 'تدريب إلكتروني متقدم' : 'Advanced Professional Track'}
                                        </div>
                                    </td>
                                    <td className="py-4 px-3 text-center font-mono font-bold text-slate-700">1</td>
                                    <td className="py-4 px-4 text-center font-mono font-bold text-slate-700">
                                        {formatMoney(calculatedSubtotal)} <span className="text-[10px] font-normal">{currencySymbol}</span>
                                    </td>
                                    <td className="py-4 px-4 text-end font-mono font-extrabold text-[#002D62]">
                                        {formatMoney(calculatedSubtotal)} <span className="text-[10px] font-normal">{currencySymbol}</span>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* 6. PAYMENT INFO & FINANCIAL SUMMARY ROW */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6 relative z-10">
                    {/* Left Box: Payment Details */}
                    <div className="bg-[#F4F8FC] border border-[#D5E5F5] rounded-2xl p-4 flex flex-col justify-center space-y-3.5">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white border border-[#D5E5F5] text-[#004C97] flex items-center justify-center shrink-0 shadow-xs">
                                <CreditCard className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-[10px] font-bold text-slate-400">
                                    {isRTL ? 'طريقة السداد' : 'Payment Method'}
                                </div>
                                <div className="text-xs sm:text-sm font-bold text-[#002D62]">
                                    {isRTL ? methodDisplay.ar : methodDisplay.en}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-2.5 border-t border-[#D5E5F5]/60">
                            <div className="w-10 h-10 rounded-xl bg-white border border-[#D5E5F5] text-[#004C97] flex items-center justify-center shrink-0 shadow-xs">
                                <Hash className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[10px] font-bold text-slate-400">
                                    {isRTL ? 'الرقم المرجعي للعملية' : 'Transaction Reference'}
                                </div>
                                <div className="text-xs sm:text-sm font-mono font-black text-[#002D62] truncate">
                                    {transactionRef}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Box: Financial Summary */}
                    <div className="border border-[#D5E5F5] rounded-2xl overflow-hidden bg-white shadow-xs">
                        <div className="p-4 space-y-2.5 text-xs">
                            {/* Subtotal */}
                            <div className="flex items-center justify-between text-slate-600">
                                <span className="font-bold">
                                    {isRTL ? 'المجموع الفرعي (غير شامل الضريبة)' : 'Subtotal (Excl. VAT)'}
                                </span>
                                <span className="font-mono font-bold text-[#002D62]">
                                    {formatMoney(calculatedNetBeforeTax)} <span className="font-normal text-[10px]">{currencySymbol}</span>
                                </span>
                            </div>

                            {/* Discount Coupon (if applied) */}
                            {discountAmount > 0 && (
                                <div className="flex items-center justify-between text-[#E31B23]">
                                    <span className="font-bold">
                                        {isRTL ? `خصم الكوبون ${couponCode ? `(${couponCode})` : ''}` : `Coupon Discount ${couponCode ? `(${couponCode})` : ''}`}
                                    </span>
                                    <span className="font-mono font-bold">
                                        -{formatMoney(discountAmount)} <span className="font-normal text-[10px]">{currencySymbol}</span>
                                    </span>
                                </div>
                            )}

                            {/* VAT 15% */}
                            <div className="flex items-center justify-between text-slate-600">
                                <span className="font-bold">
                                    {isRTL ? 'ضريبة القيمة المضافة (15%)' : 'Value Added Tax (15% VAT)'}
                                </span>
                                <span className="font-mono font-bold text-[#002D62]">
                                    {formatMoney(calculatedVat)} <span className="font-normal text-[10px]">{currencySymbol}</span>
                                </span>
                            </div>
                        </div>

                        {/* Grand Total Bar */}
                        <div className="bg-[#002D62] text-white px-5 py-3.5 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Coins className="w-5 h-5 text-amber-400" />
                                <div>
                                    <div className="font-black text-xs sm:text-sm">
                                        {isRTL ? 'المبلغ الإجمالي النهائي' : 'Grand Total (VAT Incl.)'}
                                    </div>
                                    <div className="text-[10px] text-blue-200">
                                        {isRTL ? 'شامل ضريبة القيمة المضافة 15%' : 'Includes 15% VAT'}
                                    </div>
                                </div>
                            </div>
                            <div className="text-end">
                                <div className="text-lg sm:text-xl font-mono font-black text-white">
                                    {formatMoney(calculatedGrandTotal)} <span className="text-xs font-normal text-white/80">{currencySymbol}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 7. FOOTER SECTION: QR CODE & OFFICIAL ENTITY INFO */}
                <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 pt-6 border-t border-slate-100 my-4 relative z-10">
                    {/* Left: Dynamic QR Verification Code */}
                    <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-white border border-[#D5E5F5] rounded-xl shadow-xs shrink-0">
                            <img
                                src={qrCodeImageUrl}
                                alt="Verification QR Code"
                                className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
                            />
                        </div>
                        <div>
                            <div className="text-[11px] font-black text-[#002D62]">
                                {isRTL ? 'امسح للتحقق الرقمي' : 'Scan to Verify'}
                            </div>
                            <div className="text-[9px] text-slate-500 font-mono mt-0.5">
                                {orderNumber}
                            </div>
                            <div className="text-[9px] text-emerald-600 font-bold mt-0.5">
                                {isRTL ? '✓ فاتورة إلكترونية موثقة' : '✓ Verified Electronic Invoice'}
                            </div>
                        </div>
                    </div>

                    {/* Center: Appreciation Message & Verification Stamp */}
                    <div className="text-center sm:col-span-1">
                        <h4 className="font-black text-[#002D62] text-xs sm:text-sm">
                            {isRTL ? 'شكراً لاختياركم أكاديمية AEC' : 'Thank You for Choosing AEC Academy'}
                        </h4>
                        <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                            {isRTL ? 'نتمنى لكم مسيرة مهنية وتعليمية حافلة بالنجاح' : 'Wishing you a successful and rewarding learning journey'}
                        </p>
                    </div>

                    {/* Right: Contact & Portal Info */}
                    <div className={`text-center sm:text-end text-[10px] space-y-1 ${isRTL ? 'sm:text-end' : 'sm:text-end'}`}>
                        <div className="flex items-center justify-center sm:justify-end gap-1.5 text-slate-600">
                            <span className="font-mono">aectraining.com.sa</span>
                            <Globe className="w-3.5 h-3.5 text-[#004C97]" />
                        </div>
                        <div className="flex items-center justify-center sm:justify-end gap-1.5 text-slate-600">
                            <span className="font-mono">info@aectraining.com.sa</span>
                            <Mail className="w-3.5 h-3.5 text-[#E31B23]" />
                        </div>
                        <div className="text-[9px] text-slate-400">
                            {isRTL ? 'المملكة العربية السعودية - الرياض' : 'Riyadh, Kingdom of Saudi Arabia'}
                        </div>
                    </div>
                </div>

                {/* 8. BOTTOM ACCENT FOOTER WITH SIGNATURE / SLOGAN */}
                <div className="bg-gradient-to-r from-[#002D62] to-[#071942] text-white py-3.5 px-6 rounded-2xl flex items-center justify-between mt-6 relative z-10 shadow-md">
                    <div className="flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-amber-400" />
                        <span className="font-bold text-xs sm:text-sm">
                            {isRTL ? 'تعلم اليوم .. تصنع مستقبلك' : 'Learn Today .. Shape Your Tomorrow'}
                        </span>
                    </div>

                    <div className="text-end">
                        <div className="text-[11px] font-bold text-white">
                            {isRTL ? 'إدارة أكاديمية AEC' : 'AEC Academy Management'}
                        </div>
                        <div className="text-[8px] font-mono text-white/60">
                            {isRTL ? 'وثيقة سداد رسمية معتمدة' : 'Official Verified Payment Document'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Print Styles for Flawless Single A4 Print */}
            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 6mm;
                    }
                    body {
                        background: #ffffff !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    .no-print, nav, header, footer, aside, .modal-backdrop {
                        display: none !important;
                    }
                    #printable-invoice {
                        border: none !important;
                        box-shadow: none !important;
                        margin: 0 auto !important;
                        padding: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                }
            `}</style>
        </div>
    );
};

export default InvoiceTemplate;
