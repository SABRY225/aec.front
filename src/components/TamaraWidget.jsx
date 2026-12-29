import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';

const TAMARA_PUBLIC_KEY =
    import.meta.env.VITE_TAMARA_PUBLIC_KEY || '99140079-110e-44c3-b720-a7be6e3ec543';

// Debounce global TamaraWidgetV2.refresh() so multiple cards mounting at once only trigger one scan
let tamaraRefreshTimer = null;
const scheduleTamaraRefresh = () => {
    if (tamaraRefreshTimer) clearTimeout(tamaraRefreshTimer);
    tamaraRefreshTimer = setTimeout(() => {
        if (window.TamaraWidgetV2 && typeof window.TamaraWidgetV2.refresh === 'function') {
            try {
                window.TamaraWidgetV2.refresh();
            } catch {
                // Ignore transient widget refresh errors
            }
        }
    }, 80);
};

/**
 * TamaraWidget component for Product, Card, and Checkout pages.
 * Renders the official Tamara v2 SDK widget when available, and always displays
 * a styled Tamara fallback snippet if the external SDK is slow, blocked, or declines to render.
 */
const TamaraWidget = ({ price, type = 'tamara-summary', inlineType = '2', className = '' }) => {
    const { isRTL } = useLanguage();
    const widgetRef = useRef(null);
    const [sdkRendered, setSdkRendered] = useState(false);
    const numericPrice = Number(price);

    useEffect(() => {
        if (!numericPrice || isNaN(numericPrice) || numericPrice <= 0) return;
        if (typeof window === 'undefined') return;

        window.tamaraWidgetConfig = {
            ...(window.tamaraWidgetConfig || {}),
            lang: isRTL ? 'ar' : 'en',
            country: window.tamaraWidgetConfig?.country || 'SA',
            publicKey: window.tamaraWidgetConfig?.publicKey || TAMARA_PUBLIC_KEY,
        };

        let isMounted = true;
        let pollTimer = null;
        let checkTimers = [];

        setSdkRendered(false);

        const checkIfRendered = () => {
            if (!isMounted || !widgetRef.current) return;
            const el = widgetRef.current;
            const hasShadowContent = Boolean(
                el.shadowRoot &&
                (el.shadowRoot.children.length > 0 || el.shadowRoot.textContent?.trim().length > 0)
            );
            const hasLightContent = Boolean(
                el.children.length > 0 || el.textContent?.trim().length > 0
            );
            if (hasShadowContent || hasLightContent) {
                setSdkRendered(true);
            }
        };

        const triggerRefresh = () => {
            if (!isMounted) return;
            if (window.TamaraWidgetV2 && typeof window.TamaraWidgetV2.refresh === 'function') {
                scheduleTamaraRefresh();
                if (pollTimer) {
                    clearInterval(pollTimer);
                    pollTimer = null;
                }
                checkTimers.push(setTimeout(checkIfRendered, 400));
                checkTimers.push(setTimeout(checkIfRendered, 1200));
                checkTimers.push(setTimeout(checkIfRendered, 2500));
            }
        };

        if (window.TamaraWidgetV2 && typeof window.TamaraWidgetV2.refresh === 'function') {
            triggerRefresh();
        } else {
            let script =
                document.getElementById('tamara-widget-script') ||
                document.querySelector('script[src*="tamara-widget.js"]');
            if (!script) {
                script = document.createElement('script');
                script.id = 'tamara-widget-script';
                script.src = 'https://cdn.tamara.co/widget-v2/tamara-widget.js';
                script.async = true;
                document.head.appendChild(script);
            }
            script.addEventListener('load', triggerRefresh);

            let attempts = 0;
            pollTimer = setInterval(() => {
                attempts += 1;
                if (window.TamaraWidgetV2 && typeof window.TamaraWidgetV2.refresh === 'function') {
                    triggerRefresh();
                } else if (attempts >= 20) {
                    clearInterval(pollTimer);
                    pollTimer = null;
                }
            }, 300);

            return () => {
                isMounted = false;
                script.removeEventListener('load', triggerRefresh);
                if (pollTimer) clearInterval(pollTimer);
                checkTimers.forEach(clearTimeout);
            };
        }

        return () => {
            isMounted = false;
            if (pollTimer) clearInterval(pollTimer);
            checkTimers.forEach(clearTimeout);
        };
    }, [numericPrice, isRTL, type, inlineType]);

    if (!numericPrice || isNaN(numericPrice) || numericPrice <= 0) return null;

    const installment = (numericPrice / 4).toFixed(2);

    return (
        <div
            className={`tamara-widget-container ${className}`}
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            {/* Official Tamara SDK Custom Element */}
            <div className={sdkRendered ? 'block' : 'sr-only'}>
                <tamara-widget
                    ref={widgetRef}
                    type={type}
                    amount={numericPrice.toFixed(2)}
                    inline-type={inlineType}
                />
            </div>

            {/* Mandatory Fallback Promo Card (shown until/unless official SDK renders) */}
            {!sdkRendered && (
                <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-slate-200/90 bg-white text-[11px] leading-relaxed shadow-2xs">
                    <div className="flex-1 min-w-0 text-slate-700">
                        {isRTL ? (
                            <>
                                <span>قسّم فاتورتك على </span>
                                <strong className="font-extrabold text-slate-900">4 دفعات</strong>
                                <span> بدون فوائد بقيمة </span>
                                <strong className="font-extrabold text-slate-900">
                                    {installment} ر.س
                                </strong>
                                <span>/شهر. متوافق مع الشريعة.</span>
                            </>
                        ) : (
                            <>
                                <span>Split into </span>
                                <strong className="font-extrabold text-slate-900">4 interest-free payments</strong>
                                <span> of </span>
                                <strong className="font-extrabold text-slate-900">
                                    {installment} SAR
                                </strong>
                                <span>/mo. Sharia-compliant.</span>
                            </>
                        )}
                    </div>
                    <span className="shrink-0 inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-gradient-to-r from-[#F9A8D4] via-[#FDBA74] to-[#6EE7B7] text-[#1E1E1E] font-black text-xs tracking-tight select-none">
                        {isRTL ? 'تمارا' : 'tamara'}
                    </span>
                </div>
            )}
        </div>
    );
};

export default TamaraWidget;
