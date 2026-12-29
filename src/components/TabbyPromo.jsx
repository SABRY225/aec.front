import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X, CheckCircle2, ShieldCheck, Calendar, CreditCard, Sparkles } from 'lucide-react';

const TABBY_PUBLIC_KEY = import.meta.env.VITE_TABBY_PUBLIC_KEY || 'pk_test_01a0caa6-7b0e-7830-d0c4-c345462b4a9c';
const TABBY_MERCHANT_CODE = import.meta.env.VITE_TABBY_MERCHANT_CODE || 'OJDM3';
const TABBY_OFFICIAL_LOGO_URL =
    'https://mintcdn.com/tabby-5f40add6/1f-EIKwKexPNgWGm/logo/tabby-badge.svg?fit=max&auto=format&n=1f-EIKwKexPNgWGm&q=85&s=f9bf7cbe04bdae76df344b4746a6b12d';

const TabbyOfficialLogo = ({ className = 'h-6 w-auto' }) => {
    const [imgFailed, setImgFailed] = useState(false);

    if (imgFailed) {
        return (
            <span className="shrink-0 inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-[#3BFFC0] text-[#292929] font-black text-xs tracking-tight select-none">
                tabby
            </span>
        );
    }

    return (
        <img
            src={TABBY_OFFICIAL_LOGO_URL}
            alt="Tabby"
            className={`shrink-0 object-contain select-none ${className}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
        />
    );
};

/**
 * TabbyPromo component for Product, Card, and Cart pages.
 * Renders the official Tabby SDK widget (with official logo & native modal) when available,
 * and falls back to an interactive card with the official Tabby logo and dedicated Tabby modal
 * if the external SDK is slow, blocked, or declines to render.
 */
const TabbyPromo = ({
    price,
    currency = 'SAR',
    source = 'product',
    lang,
    className = '',
    customId
}) => {
    const { i18n } = useTranslation();
    const autoId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const safeBase = (customId || 'tabby-promo').replace(/[^a-zA-Z0-9_-]/g, '');
    const containerId = `${safeBase}-${autoId}`;
    const containerRef = useRef(null);
    const [sdkRendered, setSdkRendered] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const numericPrice = Number(price);
    const resolvedLang = lang || (i18n.language?.startsWith('en') ? 'en' : 'ar');
    const isAr = resolvedLang === 'ar';

    useEffect(() => {
        if (!isModalOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setIsModalOpen(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isModalOpen]);

    useEffect(() => {
        if (!numericPrice || numericPrice <= 0 || isNaN(numericPrice)) {
            return;
        }

        let isMounted = true;
        let initialized = false;
        let pollTimer = null;
        let observer = null;
        const checkTimers = [];

        setSdkRendered(false);

        const checkRendered = (el) => {
            if (!isMounted || !el) return;
            const hasShadow = Boolean(
                el.shadowRoot &&
                (el.shadowRoot.children.length > 0 || el.shadowRoot.textContent?.trim().length > 0)
            );
            const hasMediaOrInteractive = Boolean(
                el.querySelector('iframe, button, a, svg, img')
            );
            const hasText = Boolean(el.textContent && el.textContent.trim().length > 0);

            if (hasShadow || hasMediaOrInteractive || hasText) {
                setSdkRendered(true);
            }
        };

        const initTabby = () => {
            if (!isMounted || initialized || !window.TabbyPromo) return;
            const el = document.getElementById(containerId);
            if (!el) return;

            try {
                el.innerHTML = '';
                new window.TabbyPromo({
                    selector: `#${containerId}`,
                    currency: currency.toUpperCase(),
                    price: numericPrice.toFixed(2),
                    lang: resolvedLang,
                    source: source,
                    shouldInheritBg: false,
                    publicKey: TABBY_PUBLIC_KEY,
                    merchantCode: TABBY_MERCHANT_CODE
                });
                initialized = true;

                if (pollTimer) {
                    clearInterval(pollTimer);
                    pollTimer = null;
                }

                // Observe DOM mutations inside the Tabby container to detect when it renders
                if (typeof MutationObserver !== 'undefined') {
                    observer = new MutationObserver(() => checkRendered(el));
                    observer.observe(el, { childList: true, subtree: true });
                }
                checkTimers.push(setTimeout(() => checkRendered(el), 150));
                checkTimers.push(setTimeout(() => checkRendered(el), 600));
                checkTimers.push(setTimeout(() => checkRendered(el), 1500));
            } catch (err) {
                console.warn('TabbyPromo init error:', err);
            }
        };

        if (window.TabbyPromo) {
            initTabby();
        } else {
            let script =
                document.getElementById('tabby-promo-script') ||
                document.querySelector('script[src*="tabby-promo.js"]');
            if (!script) {
                script = document.createElement('script');
                script.id = 'tabby-promo-script';
                script.src = 'https://checkout.tabby.ai/tabby-promo.js';
                script.async = true;
                document.head.appendChild(script);
            }
            script.addEventListener('load', initTabby);

            let attempts = 0;
            pollTimer = setInterval(() => {
                attempts += 1;
                if (window.TabbyPromo) {
                    initTabby();
                } else if (attempts >= 20) {
                    clearInterval(pollTimer);
                    pollTimer = null;
                }
            }, 300);

            return () => {
                isMounted = false;
                script.removeEventListener('load', initTabby);
                if (pollTimer) clearInterval(pollTimer);
                if (observer) observer.disconnect();
                checkTimers.forEach(clearTimeout);
            };
        }

        return () => {
            isMounted = false;
            if (pollTimer) clearInterval(pollTimer);
            if (observer) observer.disconnect();
            checkTimers.forEach(clearTimeout);
        };
    }, [numericPrice, currency, source, resolvedLang, containerId]);

    if (!numericPrice || numericPrice <= 0 || isNaN(numericPrice)) {
        return null;
    }

    const installment = (numericPrice / 4).toFixed(2);
    const currencyText = currency.toUpperCase() === 'SAR' ? (isAr ? 'ر.س' : 'SAR') : currency.toUpperCase();

    const scheduleSteps = isAr
        ? [
              { label: 'اليوم', percent: '25%', amount: `${installment} ${currencyText}`, active: true },
              { label: 'بعد شهر', percent: '25%', amount: `${installment} ${currencyText}`, active: false },
              { label: 'بعد شهرين', percent: '25%', amount: `${installment} ${currencyText}`, active: false },
              { label: 'بعد 3 أشهر', percent: '25%', amount: `${installment} ${currencyText}`, active: false }
          ]
        : [
              { label: 'Today', percent: '25%', amount: `${installment} ${currencyText}`, active: true },
              { label: 'In 1 month', percent: '25%', amount: `${installment} ${currencyText}`, active: false },
              { label: 'In 2 months', percent: '25%', amount: `${installment} ${currencyText}`, active: false },
              { label: 'In 3 months', percent: '25%', amount: `${installment} ${currencyText}`, active: false }
          ];

    const openModal = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsModalOpen(true);
    };

    const closeModal = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setIsModalOpen(false);
    };

    return (
        <div
            className={`tabby-promo-wrapper ${className}`}
            dir={isAr ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Official Tabby SDK Container (kept out of display:none so SDK can mount & measure) */}
            <div
                id={containerId}
                ref={containerRef}
                className={sdkRendered ? 'block' : 'h-0 overflow-hidden opacity-0 pointer-events-none'}
            />

            {/* Interactive Fallback Promo Card with Official Tabby Logo & Dedicated Modal */}
            {!sdkRendered && (
                <button
                    type="button"
                    onClick={openModal}
                    className="w-full text-start flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-slate-200/90 hover:border-[#3BFFC0] bg-white hover:bg-emerald-50/20 text-[11px] leading-relaxed shadow-2xs transition-colors cursor-pointer group"
                    aria-label={isAr ? 'اعرف المزيد عن الدفع عبر تابي' : 'Learn more about paying with Tabby'}
                >
                    <div className="flex-1 min-w-0 text-slate-700">
                        {isAr ? (
                            <>
                                <span>قسّمها على </span>
                                <strong className="font-extrabold text-slate-900">4 دفعات</strong>
                                <span> بدون فوائد بقيمة </span>
                                <strong className="font-extrabold text-slate-900">
                                    {installment} {currencyText}
                                </strong>
                                <span>/شهر. </span>
                                <span className="underline underline-offset-2 font-semibold text-slate-900 group-hover:text-emerald-700">
                                    اعرف المزيد
                                </span>
                            </>
                        ) : (
                            <>
                                <span>Split in </span>
                                <strong className="font-extrabold text-slate-900">4 interest-free payments</strong>
                                <span> of </span>
                                <strong className="font-extrabold text-slate-900">
                                    {installment} {currencyText}
                                </strong>
                                <span>/mo. </span>
                                <span className="underline underline-offset-2 font-semibold text-slate-900 group-hover:text-emerald-700">
                                    Learn more
                                </span>
                            </>
                        )}
                    </div>
                    <TabbyOfficialLogo className="h-6 w-auto" />
                </button>
            )}

            {/* Dedicated Tabby Info Modal */}
            {isModalOpen && typeof document !== 'undefined' && createPortal(
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
                    dir={isAr ? 'rtl' : 'ltr'}
                    role="dialog"
                    aria-modal="true"
                    aria-label={isAr ? 'تفاصيل الدفع عبر تابي' : 'Tabby Payment Details'}
                    onClick={closeModal}
                >
                    <div
                        className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-br from-[#3BFFC0]/25 via-emerald-50 to-white px-6 pt-5 pb-4 border-b border-slate-100">
                            <div className="flex items-center justify-between gap-3">
                                <TabbyOfficialLogo className="h-7 w-auto" />
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                    aria-label={isAr ? 'إغلاق' : 'Close'}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <h3 className="mt-3 text-lg font-extrabold text-slate-900 leading-snug">
                                {isAr
                                    ? 'قسّم مشترياتك على 4 دفعات بدون فوائد'
                                    : 'Split your purchase into 4 interest-free payments'}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600 flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>
                                    {isAr
                                        ? 'بدون فوائد أو رسوم خفية • متوافق مع أحكام الشريعة الإسلامية'
                                        : 'No interest or hidden fees • Sharia-compliant'}
                                </span>
                            </p>
                        </div>

                        {/* Body */}
                        <div className="p-6 space-y-5">
                            {/* Payment Schedule */}
                            <div>
                                <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-3">
                                    <span className="flex items-center gap-1.5">
                                        <Calendar className="w-4 h-4 text-emerald-600" />
                                        {isAr ? 'جدول الدفعات الشهرية' : 'Payment Schedule'}
                                    </span>
                                    <span className="text-slate-500 font-semibold">
                                        {isAr ? 'الإجمالي:' : 'Total:'} {numericPrice.toFixed(2)} {currencyText}
                                    </span>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {scheduleSteps.map((step, idx) => (
                                        <div
                                            key={idx}
                                            className={`rounded-2xl p-2.5 text-center border ${
                                                step.active
                                                    ? 'bg-[#3BFFC0]/20 border-[#3BFFC0] text-slate-900'
                                                    : 'bg-slate-50 border-slate-200/80 text-slate-700'
                                            }`}
                                        >
                                            <div className="text-[10px] font-bold text-slate-500 mb-1">
                                                {step.label}
                                            </div>
                                            <div className="text-xs font-extrabold text-slate-900">
                                                {step.amount}
                                            </div>
                                            <div className="mt-1 text-[10px] font-semibold text-emerald-700">
                                                {step.percent}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* How it works */}
                            <div className="space-y-2.5 rounded-2xl bg-slate-50 p-4 border border-slate-100">
                                <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                                    <Sparkles className="w-4 h-4 text-emerald-600" />
                                    {isAr ? 'كيف تعمل تابي؟' : 'How Tabby works'}
                                </div>
                                <ul className="space-y-2 text-xs text-slate-600">
                                    <li className="flex items-start gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        <span>
                                            {isAr
                                                ? 'اختر «تابي» كطريقة دفع عند إتمام الطلب.'
                                                : 'Choose Tabby as your payment method at checkout.'}
                                        </span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <CreditCard className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        <span>
                                            {isAr
                                                ? 'أدخل بياناتك واربط بطاقتك البنكية (مدى، فيزا، أو ماستركارد).'
                                                : 'Enter your details and link any debit or credit card (Mada, Visa, Mastercard).'}
                                        </span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        <span>
                                            {isAr
                                                ? 'ادفع الدفعة الأولى اليوم، وسيتم سحب باقي الدفعات تلقائياً كل شهر.'
                                                : 'Pay the first installment today, and the rest will be charged automatically each month.'}
                                        </span>
                                    </li>
                                </ul>
                            </div>

                            {/* Footer Action */}
                            <button
                                type="button"
                                onClick={closeModal}
                                className="w-full py-3 rounded-xl bg-[#292929] hover:bg-slate-800 text-[#3BFFC0] font-bold text-sm transition-colors cursor-pointer"
                            >
                                {isAr ? 'حسناً، فهمت' : 'Got it'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default TabbyPromo;
