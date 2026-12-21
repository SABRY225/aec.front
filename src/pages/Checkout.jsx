import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useCart } from '../context/CartContext';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { paymentService, couponService } from '../services/new-api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../hooks/useLanguage';
import { 
    CreditCard, 
    ShieldCheck, 
    Lock, 
    Tag, 
    ArrowLeft, 
    ArrowRight, 
    Trash2, 
    CheckCircle2, 
    Sparkles, 
    Loader2,
    ShoppingBag,
    Receipt,
    Gift
} from 'lucide-react';
import TamaraWidget from '../components/TamaraWidget';
import TabbyPromo from '../components/TabbyPromo';
import TabbyCard from '../components/TabbyCard';
import { userRewardsService } from '../services/rewards.service';

const Checkout = () => {
    const { t } = useTranslation();
    const { isRTL, language } = useLanguage();
    const { cartItems, removeFromCart, getTotalPrice } = useCart();
    const navigate = useNavigate();
    const location = useLocation();
    const { isAuthenticated, loading } = useAuth();
    
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);
    const [couponCode, setCouponCode] = useState(() => {
        try {
            return localStorage.getItem('referralCode') || '';
        } catch {
            return '';
        }
    });
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
    const [rewardsInfo, setRewardsInfo] = useState(null);
    const [usePoints, setUsePoints] = useState(false);
    
    // Payment method selection: 'paymob' | 'tabby' | 'tamara'
    const [paymentMethod, setPaymentMethod] = useState('paymob');

    // Load user reward points on authentication
    useEffect(() => {
        if (isAuthenticated) {
            userRewardsService.getMyRewards().then(res => {
                if (res?.data) setRewardsInfo(res.data);
            }).catch(() => {});
        }
    }, [isAuthenticated]);

    // Tax calculation (15%) — tax is applied after coupon and points discount
    const TAX_RATE = 0.15;
    const cartSubtotal = getTotalPrice();
    const subtotal = appliedCoupon?.subtotal ?? cartSubtotal;
    const discountAmount = appliedCoupon?.discountAmount || 0;
    const discountedSubtotal = Math.max(0, subtotal - discountAmount);

    // Points discount calculation
    const availablePoints = rewardsInfo?.rewardPoints || 0;
    const minPointsRequired = rewardsInfo?.minPointsToRedeem || 50;
    const sarPerPoint = rewardsInfo?.sarPerPoint || 0.1;
    const maxDiscountPercentage = rewardsInfo?.maxDiscountPercentage || 50;
    const canRedeemPoints = availablePoints >= minPointsRequired;

    let pointsDiscountAmount = 0;
    let pointsToRedeem = 0;

    if (usePoints && canRedeemPoints && discountedSubtotal > 0) {
        const rawPointsVal = availablePoints * sarPerPoint;
        const maxAllowed = (discountedSubtotal * maxDiscountPercentage) / 100;
        pointsDiscountAmount = Math.min(rawPointsVal, maxAllowed);
        pointsToRedeem = sarPerPoint > 0 ? Math.ceil(pointsDiscountAmount / sarPerPoint) : 0;
        pointsToRedeem = Math.min(pointsToRedeem, availablePoints);
        pointsDiscountAmount = Math.round(pointsDiscountAmount * 100) / 100;
    }

    const finalSubtotalAfterPoints = Math.max(0, discountedSubtotal - pointsDiscountAmount);
    const taxAmount = Math.round(finalSubtotalAfterPoints * TAX_RATE * 100) / 100;
    const totalWithTax = Math.max(0, Math.round((finalSubtotalAfterPoints + taxAmount) * 100) / 100);

    // Installment calculation for Tabby / Tamara (4 equal payments)
    const installmentAmount = (totalWithTax / 4).toFixed(2);

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            const intendedPath = `${location.pathname}${location.search || ''}`;
            localStorage.setItem('lastPath', intendedPath);
            navigate(`/login?redirect=${encodeURIComponent(intendedPath)}`, { replace: true });
            return;
        }

        // If cart is empty, redirect to explore page
        if (!loading && cartItems.length === 0) {
            navigate('/explore');
        }
    }, [cartItems, navigate, isAuthenticated, loading, location.pathname, location.search]);

    // Clear applied coupon if cart contents change
    useEffect(() => {
        if (appliedCoupon) {
            setAppliedCoupon(null);
            setCouponCode('');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cartItems.length, cartSubtotal]);

    const handleCheckout = async () => {
        if (cartItems.length === 0) {
            toast.error(t('checkout.toast.emptyCart', 'سلة التسوق فارغة!'));
            return;
        }



        setIsProcessingPayment(true);
        
        try {
            const lang=localStorage.getItem('aec-language')
            const courseIds = cartItems.map(course => course._id);
            const selectedFormats = cartItems.reduce((acc, item) => {
                if (item?._id && item?.selectedFormat) {
                    acc[item._id] = item.selectedFormat;
                }
                return acc;
            }, {});
            const paymentData = await paymentService.createCheckoutSession(
                courseIds,
                appliedCoupon?.code || null,
                paymentMethod,
                lang,
                usePoints ? pointsToRedeem : 0,
                selectedFormats
            );
            
            // Redirect to payment page (Paymob uses iframURL, Tabby uses paymentUrl)
            const redirectUrl = paymentData.iframURL || paymentData.paymentUrl;
            if (redirectUrl) {
                // Store order ID and payment details in localStorage
                localStorage.setItem('pendingOrderId', paymentData.orderId);
                localStorage.setItem('pendingCourseIds', JSON.stringify(courseIds));
                localStorage.setItem('selectedPaymentMethod', paymentMethod);
                
                // Redirect to payment page
                window.location.href = redirectUrl;
            } else {
                throw new Error('Payment URL not received');
            }
            
        } catch (error) {
            console.error('Checkout error:', error);
            const message =
                error.response?.data?.message ||
                t('checkout.toast.paymentFailed', 'تعذّر بدء الدفع. حاول مرة أخرى.');
            toast.error(message);
            setIsProcessingPayment(false);
        }
    };

    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) {
            toast.error(t('checkout.toast.enterCoupon', 'يرجى إدخال رمز الخصم'));
            return;
        }

        if (cartItems.length === 0) {
            toast.error(t('checkout.toast.emptyCart', 'سلة التسوق فارغة!'));
            return;
        }

        setIsApplyingCoupon(true);

        try {
            const courseIds = cartItems.map((course) => course._id);
            const result = await couponService.validateCoupon(
                couponCode.trim(),
                courseIds
            );

            if (!result.success) {
                throw new Error(result.message || t('checkout.toast.invalidCoupon', 'قسيمة غير صالحة.'));
            }

            setAppliedCoupon({
                code: result.data.code,
                discountType: result.data.discountType,
                discountValue: result.data.discountValue,
                discountAmount: result.data.discountAmount,
                subtotal: result.data.subtotal,
                taxAmount: result.data.taxAmount,
                total: result.data.total,
            });
            setCouponCode(result.data.code);
            toast.success(result.message || t('checkout.toast.couponApplied', 'تم تطبيق القسيمة بنجاح.'));
        } catch (error) {
            console.error('Coupon apply error:', error);
            setAppliedCoupon(null);
            const message =
                error.response?.data?.message ||
                error.message ||
                t('checkout.toast.invalidCoupon', 'قسيمة غير صالحة.');
            toast.error(message);
        } finally {
            setIsApplyingCoupon(false);
        }
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponCode('');
        toast.info(t('checkout.toast.couponRemoved', 'تم إزالة القسيمة'));
    };

    const BackIcon = isRTL ? ArrowRight : ArrowLeft;

    return (
        <div 
            className="min-h-screen bg-slate-50/70 dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8 transition-colors"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Navigation Back button */}
                <div className="flex items-center justify-between">
                    <button 
                        onClick={() => navigate(-1)} 
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors group"
                    >
                        <BackIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:translate-x-1" />
                        <span>{t('checkout.back', 'العودة')}</span>
                    </button>

                    {/* Step indicator */}
                    <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-400 dark:text-slate-500">
                        <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            {isRTL ? 'السلة' : 'Cart'}
                        </span>
                        <span>/</span>
                        <span className="text-primary-600 dark:text-primary-400 font-bold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-primary-600 animate-pulse"></span>
                            {isRTL ? 'إتمام الشراء والدفع' : 'Payment'}
                        </span>
                        <span>/</span>
                        <span>{isRTL ? 'تأكيد التسجيل' : 'Confirmation'}</span>
                    </div>
                </div>

                {/* Page Title */}
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                        {t('checkout.title', 'إتمام الشراء والدفع')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {t('checkout.selectPaymentMethodSub', 'جميع المعاملات المالية مشفرة ومحمية بأعلى معايير الأمان المصرفي SSL')}
                    </p>
                </div>

                {/* Main Content Layout */}
                <div className="flex flex-col lg:flex-row gap-8 items-start">
                    {/* Left Column: Payment Methods & Cart Items */}
                    <div className="w-full lg:w-2/3 space-y-6">
                        
                        {/* ======================================================== */}
                        {/* SECTION 1: PAYMENT METHOD SELECTION */}
                        {/* ======================================================== */}
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 space-y-5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2.5 rounded-2xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
                                        <CreditCard className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                            {t('checkout.selectPaymentMethod', 'اختر طريقة الدفع')}
                                        </h2>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            {isRTL ? 'اختر الوسيلة الأنسب لك لإتمام عملية الدفع بأمان' : 'Choose your preferred secure payment method'}
                                        </p>
                                    </div>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200/60 dark:border-emerald-800/60">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>{isRTL ? 'دفع مشفّر وآمن' : 'SSL Encrypted'}</span>
                                </span>
                            </div>

                            {/* Installments Notice Banner */}
                            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-orange-50 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-orange-950/20 border border-emerald-200/80 dark:border-emerald-800/60 flex items-start gap-3.5">
                                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div className="flex-1 text-xs">
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                                            {isRTL ? 'جميع طرق الدفع والتقسيط عبر تابي (Tabby) وتمارا (Tamara) متاحة الآن!' : 'All Payment & Installment Options (Tabby & Tamara) are Now Live!'}
                                        </h4>
                                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                                            {isRTL ? 'دفع فوري وتقسيط' : 'Instant & Installments'}
                                        </span>
                                    </div>
                                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                                        {isRTL 
                                            ? 'اختر الطريقة الأنسب لك: ادفع فورياً عبر Apple Pay أو البطاقة البنكية (مدى/فيزا/ماستركارد)، أو قسّم مشترياتك عبر تابي أو تمارا.' 
                                            : 'Choose what suits you best: pay instantly via Apple Pay or card (Mada/Visa/Mastercard), or split into installments via Tabby or Tamara.'}
                                    </p>
                                </div>
                            </div>

                            {/* 4 Payment Options */}
                            <div className="grid gap-3.5">
                                {/* Apple Pay via Paymob - ACTIVE */}
                                <label 
                                    className={`relative flex items-start gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                                        paymentMethod === 'apple_pay'
                                            ? 'border-black dark:border-white bg-slate-50 dark:bg-slate-800/60 shadow-md ring-2 ring-black/10 dark:ring-white/10'
                                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                                    }`}
                                >
                                    <input 
                                        type="radio" 
                                        name="paymentMethod" 
                                        value="apple_pay" 
                                        checked={paymentMethod === 'apple_pay'}
                                        onChange={() => setPaymentMethod('apple_pay')}
                                        className="mt-1 w-4 h-4 text-black focus:ring-black cursor-pointer"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900 dark:text-white text-base">
                                                    Apple Pay
                                                </span>
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-black text-white dark:bg-white dark:text-black">
                                                    {isRTL ? 'نقرة واحدة' : '1-Click'}
                                                </span>
                                            </div>

                                            {/* Official Apple Pay Badge */}
                                            <div className="flex items-center">
                                                <div className="h-7 px-2.5 bg-black text-white rounded-md flex items-center justify-center font-bold text-xs tracking-tight shadow-sm">
                                                    <svg className="w-3.5 h-3.5 mr-1 fill-current" viewBox="0 0 170 170">
                                                        <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.58-7.77-11.65-14.18-5.99-9.46-10.77-20.29-14.34-32.48-3.57-12.2-5.36-23.83-5.36-34.9 0-14.36 3.47-26.68 10.41-36.96 6.94-10.28 15.86-15.54 26.77-15.77 4.13 0 9.07 1.13 14.82 3.41 5.75 2.27 9.4 3.46 10.95 3.56 1.96 0 5.86-1.25 11.71-3.76 5.85-2.5 10.82-3.68 14.92-3.53 11.21.57 20.35 4.54 27.42 11.91-9.78 5.88-14.57 14.24-14.37 25.07.2 9.04 3.74 16.59 10.63 22.65 6.89 6.06 14.88 9.38 23.97 9.96-2.07 6.1-4.46 12.33-7.17 18.68zM119.22 31.84c0-7.18 2.61-13.79 7.82-19.82 5.21-6.03 11.61-9.69 19.2-10.97.1 1.13.16 2.05.16 2.76 0 7.07-2.73 13.84-8.19 20.31-5.46 6.47-11.77 10.05-18.93 10.73-.06-.82-.06-1.82-.06-3.01z"/>
                                                    </svg>
                                                    <span>Pay</span>
                                                </div>
                                            </div>
                                        </div>

                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {isRTL 
                                                ? 'ادفع بسرعة وأمان عبر Apple Pay باستخدام Face ID أو Touch ID وبطاقاتك المحفوظة'
                                                : 'Fast and secure checkout with Apple Pay using Touch ID or Face ID'}
                                        </p>
                                    </div>
                                </label>

                                {/* 1. Paymob (Cards / Mada / Visa / Mastercard) - ACTIVE */}
                                <label 
                                    className={`relative flex items-start gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                                        paymentMethod === 'paymob'
                                            ? 'border-primary-600 bg-primary-50/20 dark:bg-primary-950/20 shadow-md ring-2 ring-primary-500/10'
                                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                                    }`}
                                >
                                    <input 
                                        type="radio" 
                                        name="paymentMethod" 
                                        value="paymob" 
                                        checked={paymentMethod === 'paymob'}
                                        onChange={() => setPaymentMethod('paymob')}
                                        className="mt-1 w-4 h-4 text-primary-600 focus:ring-primary-500 cursor-pointer"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900 dark:text-white text-base">
                                                    {t('checkout.paymobTitle', 'فيزا أو بطاقة بنكية')}
                                                </span>
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">
                                                    {t('checkout.paymobBadge', 'فوري ومباشر')}
                                                </span>
                                            </div>

                                            {/* Card Brand Badges */}
                                            <div className="flex items-center gap-1.5">
                                                {/* Mada Badge */}
                                                <span className="">
                                                    <img src='https://cdn.prod.website-files.com/69425f6d131b9d00a72f1b1e/69ca1d2e43942239354b7220_67433ffa1de0e95197cee96b_639b9ad5322b3527747c4903_APMsLPMs%252520-%252520Website%252520Logo%252520Template.png' alt='made' className='w-10 h-6'/>
                                                </span>
                                                {/* VISA Badge */}
                                                <span >
                                                    <img src='https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Visa_Inc._logo_%282021%E2%80%93present%29.svg/3840px-Visa_Inc._logo_%282021%E2%80%93present%29.svg.png?utm_source=ar.wikipedia.org&utm_campaign=index&utm_content=thumbnail' alt='made' className='w-10 h-5'/>
                                                </span>
                                                {/* Mastercard Badge */}
                                                 <span >
                                                    <img src='https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/MasterCard_Logo.svg/1280px-MasterCard_Logo.svg.png?utm_source=ar.wikipedia.org&utm_campaign=index&utm_content=thumbnail' alt='made' className='w-10 h-6'/>
                                                </span>
                                            </div>
                                        </div>

                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {t('checkout.paymobDesc', 'مدى، فيزا، ماستركارد، وبطاقات الدفع المباشر عبر Paymob الآمن')}
                                        </p>
                                    </div>
                                </label>

                                {/* 2. Tabby (Installments - ACTIVE) */}
                                <label 
                                    className={`relative flex items-start gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                                        paymentMethod === 'tabby'
                                            ? 'border-[#39E992] bg-emerald-50/20 dark:bg-emerald-950/20 shadow-md ring-2 ring-[#39E992]/20'
                                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                                    }`}
                                >
                                    <input 
                                        type="radio" 
                                        name="paymentMethod" 
                                        value="tabby" 
                                        checked={paymentMethod === 'tabby'}
                                        onChange={() => setPaymentMethod('tabby')}
                                        className="mt-1 w-4 h-4 text-emerald-600 focus:ring-[#39E992] cursor-pointer"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900 dark:text-white text-base">
                                                    {isRTL ? 'ادفع لاحقاً مع تابي' : 'Pay later with Tabby'}
                                                </span>
                                            </div>

                                            {/* Official Tabby logo */}
                                            <img
                                                src="https://mintcdn.com/tabby-5f40add6/1f-EIKwKexPNgWGm/logo/tabby-badge.svg?fit=max&auto=format&n=1f-EIKwKexPNgWGm&q=85&s=f9bf7cbe04bdae76df344b4746a6b12d"
                                                alt="Tabby"
                                                className="h-6 w-auto"
                                            />
                                        </div>

                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {isRTL ? 'قسّم مشترياتك على دفعات ميسّرة مع تابي' : 'Split your purchase into easy installments with Tabby'}
                                        </p>

                                        {/* Official Tabby checkout snippet (Issue #1, Issue #4) */}
                                        {paymentMethod === 'tabby' && totalWithTax > 0 && (
                                            <div className="mt-3">
                                                <TabbyCard
                                                    price={totalWithTax}
                                                    currency="SAR"
                                                    lang={language}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </label>

                                {/* 3. Tamara (Installments - ACTIVE) */}
                                <label 
                                    className={`relative flex items-start gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                                        paymentMethod === 'tamara'
                                            ? 'border-[#FF5C39] bg-orange-50/25 dark:bg-orange-950/20 shadow-md ring-2 ring-[#FF5C39]/15'
                                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                                    }`}
                                >
                                    <input 
                                        type="radio" 
                                        name="paymentMethod" 
                                        value="tamara" 
                                        checked={paymentMethod === 'tamara'}
                                        onChange={() => setPaymentMethod('tamara')}
                                        className="mt-1 w-4 h-4 text-[#FF5C39] focus:ring-[#FF5C39] cursor-pointer"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900 dark:text-white text-base">
                                                    {t('checkout.tamaraTitle', 'تمارا (Tamara)')}
                                                </span>
                                                <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/80 text-[#FF5C39]">
                                                    <Sparkles className="w-3 h-3" />
                                                    <span>{isRTL ? 'قسّم على 4 دفعات' : 'Split in 4'}</span>
                                                </span>
                                            </div>

                                            {/* Tamara Logo Badge */}
                                            <span>
                                                <img src='https://marketplace.botble.com/storage/products/5X7DtvACvJXV3UNc1s4so791hqFQ0oT5bZmSDuzp.png' alt='Tamara' className='w-16 h-7' />
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {t('checkout.tamaraDesc', 'قسّم مشترياتك على 4 دفعات شهرية ميسرة بدون أي فوائد أو رسوم تأخير')}
                                        </p>

                                        {/* Installment breakdown highlight */}
                                        <div className="mt-3 p-2.5 sm:p-3 rounded-xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/70 dark:border-orange-800/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                                                <span>{isRTL ? 'ادفع الدفعة الأولى اليوم والباقي شهرياً:' : 'Pay 1st payment today, rest monthly:'}</span>
                                                <span className="text-[#FF5C39] font-black text-sm">
                                                    {installmentAmount} {isRTL ? 'ر.س' : 'SAR'}
                                                </span>
                                                <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                                    {isRTL ? '/ شهرياً' : '/ month'}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-200/50 dark:border-emerald-800/50">
                                                {isRTL ? '✓ متوافق مع الشريعة' : '✓ Sharia Approved'}
                                            </span>
                                        </div>

                                        {/* Tamara Official Live Widget */}
                                        <div className="mt-2.5">
                                            <TamaraWidget price={totalWithTax} inlineType="2" />
                                        </div>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* ======================================================== */}
                        {/* SECTION 2: CART ITEMS */}
                        {/* ======================================================== */}
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                    <ShoppingBag className="w-5 h-5 text-primary-600" />
                                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                        {t('checkout.cartItems', 'عناصر السلة')}
                                    </h2>
                                </div>
                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    {t('checkout.itemCount', { count: cartItems.length })}
                                </span>
                            </div>

                            {cartItems.length === 0 ? (
                                <div className="py-12 text-center text-slate-400">
                                    <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                    <p>{t('checkout.emptyCart', 'سلة التسوق فارغة')}</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {cartItems.map((course) => {
                                        const instructorName = course.instructor?.name || 
                                            `${course.instructor?.firstName || ''} ${course.instructor?.lastName || ''}`.trim() || 
                                            t('course.card.unknownInstructor', 'محاضر معتمد');

                                        return (
                                            <div key={course._id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4 group">
                                                {/* Thumbnail */}
                                                <div className="w-24 h-16 sm:w-28 sm:h-18 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/60 dark:border-slate-700/60 relative">
                                                    {course.thumbnail ? (
                                                        <img 
                                                            src={course.thumbnail} 
                                                            alt={course.title}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center font-bold text-primary-600 text-lg bg-primary-50 dark:bg-primary-950/60">
                                                            {course.title?.charAt(0) || 'C'}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Course Info */}
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base leading-snug line-clamp-1 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                                        {course.title}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                                                        {t('checkout.byInstructor', { name: instructorName })}
                                                    </p>

                                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                                                        {/* Price Tag */}
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-sm sm:text-base text-primary-600 dark:text-primary-400">
                                                                {course.displayPrice || course.price} {isRTL ? 'ر.س' : 'SAR'}
                                                            </span>
                                                            {course.originalPrice && course.originalPrice > (course.displayPrice || course.price) && (
                                                                <span className="text-xs text-slate-400 line-through">
                                                                    {course.originalPrice} {isRTL ? 'ر.س' : 'SAR'}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Remove Button */}
                                                        <button 
                                                            type="button"
                                                            onClick={() => removeFromCart(course._id)}
                                                            className="text-xs font-semibold text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 p-1.5 rounded-lg transition-colors flex items-center gap-1"
                                                            title={t('checkout.remove', 'إزالة')}
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                            <span className="hidden sm:inline">{t('checkout.remove', 'إزالة')}</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Order Summary (Sticky) */}
                    <div className="w-full lg:w-1/3 sticky top-6 space-y-4">
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl p-6 space-y-6">
                            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                                <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
                                    <Receipt className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                    {t('checkout.orderSummary', 'ملخص الطلب')}
                                </h2>
                            </div>

                            {/* Price Calculation Rows */}
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                    <span>{t('checkout.subtotal', 'المجموع الفرعي')}</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                                        {subtotal.toFixed(2)} {isRTL ? 'ر.س' : 'SAR'}
                                    </span>
                                </div>

                                {discountAmount > 0 && (
                                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                                        <span className="flex items-center gap-1">
                                            <Tag className="w-3.5 h-3.5" />
                                            <span>
                                                {t('checkout.discount', 'الخصم')}
                                                {appliedCoupon ? ` (${appliedCoupon.code})` : ''}
                                            </span>
                                        </span>
                                        <span>
                                            -{discountAmount.toFixed(2)} {isRTL ? 'ر.س' : 'SAR'}
                                        </span>
                                    </div>
                                )}

                                {usePoints && pointsDiscountAmount > 0 && (
                                    <div className="flex justify-between text-amber-600 dark:text-amber-400 font-semibold">
                                        <span className="flex items-center gap-1">
                                            <Gift className="w-3.5 h-3.5" />
                                            <span>
                                                {isRTL ? 'خصم نقاط المكافأة' : 'Points Discount'}
                                                {` (${pointsToRedeem} ${isRTL ? 'نقطة' : 'pts'})`}
                                            </span>
                                        </span>
                                        <span>
                                            -{pointsDiscountAmount.toFixed(2)} {isRTL ? 'ر.س' : 'SAR'}
                                        </span>
                                    </div>
                                )}
                                
                                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                    <span>{t('checkout.tax', 'الضريبة (15%)')}</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                                        {taxAmount.toFixed(2)} {isRTL ? 'ر.س' : 'SAR'}
                                    </span>
                                </div>

                                {/* Grand Total Box */}
                                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                                    <div className="p-4 rounded-2xl bg-gradient-to-br from-primary-50/80 to-indigo-50/40 dark:from-primary-950/40 dark:to-indigo-950/30 border border-primary-200/80 dark:border-primary-800/80 space-y-1">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                                                {t('checkout.totalIncludingTax', 'الإجمالي شامل الضريبة')}
                                            </span>
                                            <span className="text-2xl font-black text-primary-700 dark:text-primary-300">
                                                {totalWithTax.toFixed(2)} <span className="text-sm font-bold">{isRTL ? 'ر.س' : 'SAR'}</span>
                                            </span>
                                        </div>

                                        {/* Official Tabby cart promo snippet (replaces custom installment copy) */}
                                        {/* {totalWithTax > 0 && (
                                            <div className="pt-2 border-t border-primary-200/50 dark:border-primary-800/50">
                                                <TabbyPromo
                                                    price={totalWithTax}
                                                    currency="SAR"
                                                    source="cart"
                                                    lang={language}
                                                />
                                            </div>
                                        )} */}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Points Redemption Box */}
                            {canRedeemPoints && (
                                <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="p-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                                <Gift className="w-4 h-4" />
                                            </div>
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                {isRTL ? 'نقاط المكافأة المتاحة' : 'Available Reward Points'}
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold font-mono text-amber-600 dark:text-amber-400">
                                            {availablePoints} {isRTL ? 'نقطة' : 'pts'} ({(availablePoints * sarPerPoint).toFixed(2)} {isRTL ? 'ر.س' : 'SAR'})
                                        </span>
                                    </div>

                                    <label className="flex items-center gap-2.5 cursor-pointer pt-0.5">
                                        <input
                                            type="checkbox"
                                            checked={usePoints}
                                            onChange={(e) => setUsePoints(e.target.checked)}
                                            className="w-4 h-4 text-amber-600 rounded border-slate-300 dark:border-slate-700 focus:ring-amber-500/20"
                                        />
                                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            {isRTL ? 'استبدال نقاطي للحصول على خصم مباشر' : 'Redeem points for instant discount'}
                                        </span>
                                    </label>

                                    {usePoints && pointsDiscountAmount > 0 && (
                                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold pt-1 border-t border-amber-200/60 dark:border-amber-800/40">
                                            ✓ {isRTL ? `خصم ${pointsDiscountAmount.toFixed(2)} ر.س مقابل ${pointsToRedeem} نقطة` : `Save ${pointsDiscountAmount.toFixed(2)} SAR using ${pointsToRedeem} points`}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ======================================================== */}
                            {/* Coupon Code Section */}
                            {/* ======================================================== */}
                            <div className="pt-2">
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                                    {t('checkout.couponCode', 'كوبون الخصم')}
                                </label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <Tag className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input
                                            type="text"
                                            value={couponCode}
                                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                            placeholder={t('checkout.couponPlaceholder', 'أدخل رمز الخصم')}
                                            disabled={isApplyingCoupon || !!appliedCoupon}
                                            className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60"
                                        />
                                    </div>

                                    {appliedCoupon ? (
                                        <button 
                                            type="button"
                                            onClick={handleRemoveCoupon}
                                            className="px-4 py-2.5 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors"
                                        >
                                            {t('checkout.removeCoupon', 'إزالة')}
                                        </button>
                                    ) : (
                                        <button 
                                            type="button"
                                            onClick={handleApplyCoupon}
                                            disabled={isApplyingCoupon || !couponCode.trim()}
                                            className="px-5 py-2.5 bg-primary-600 text-white rounded-xl text-xs font-bold hover:bg-primary-700 transition-all disabled:opacity-50 shadow-sm"
                                        >
                                            {isApplyingCoupon ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                t('checkout.apply', 'تطبيق')
                                            )}
                                        </button>
                                    )}
                                </div>

                                {appliedCoupon && (
                                    <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/80 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                        <span>
                                            {t('checkout.couponAppliedNote', { code: appliedCoupon.code })}
                                        </span>
                                    </div>
                                )}
                            </div>
                            
                            {/* ======================================================== */}
                            {/* Main Checkout CTA Button */}
                            {/* ======================================================== */}
                            <div className="space-y-3 pt-2">
                                <button
                                    onClick={handleCheckout}
                                    disabled={isProcessingPayment || cartItems.length === 0}
                                    className={`w-full py-4 rounded-2xl font-extrabold text-base transition-all duration-200 flex items-center justify-center gap-2 shadow-lg ${
                                        isProcessingPayment || cartItems.length === 0 
                                            ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none' 
                                            : paymentMethod === 'apple_pay'
                                            ? 'bg-black hover:bg-neutral-900 text-white shadow-slate-900/25 hover:scale-[1.01] active:scale-[0.99]'
                                            : paymentMethod === 'tamara'
                                            ? 'bg-gradient-to-r from-[#FF5C39] to-[#FF8C38] hover:from-[#e54e2d] hover:to-[#ea7d29] text-white shadow-orange-500/25 hover:scale-[1.01] active:scale-[0.99]'
                                            : paymentMethod === 'tabby'
                                            ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white shadow-emerald-500/25 hover:scale-[1.01] active:scale-[0.99]'
                                            : 'bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white shadow-primary-500/25 hover:scale-[1.01] active:scale-[0.99]'
                                    }`}
                                >
                                    {isProcessingPayment ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            <span>{t('checkout.processing', 'جاري تحويلك لبوابة الدفع بأمان...')}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Lock className="w-4 h-4" />
                                            <span>
                                                {paymentMethod === 'apple_pay'
                                                    ? (isRTL ? `الدفع بواسطة Apple Pay (${totalWithTax.toFixed(2)} ر.س)` : `Pay with Apple Pay (${totalWithTax.toFixed(2)} SAR)`)
                                                    : paymentMethod === 'tabby'
                                                    ? (isRTL ? 'المتابعة مع تابي' : 'Pay with Tabby')
                                                    : paymentMethod === 'tamara'
                                                    ? (isRTL ? `المتابعة مع تمارا (${installmentAmount} ر.س / شهرياً)` : `Pay with Tamara (${installmentAmount} SAR / mo)`)
                                                    : (isRTL ? `إتمام الدفع (${totalWithTax.toFixed(2)} ر.س)` : `Complete Payment (${totalWithTax.toFixed(2)} SAR)`)}
                                            </span>
                                        </>
                                    )}
                                </button>

                                {/* Guarantee / Security note */}
                                <div className="text-center pt-2 space-y-2">
                                    <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                        <span>{t('checkout.securityGuarantee', 'دفع آمن ومحمي 100%')}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">
                                        {t('checkout.securityGuaranteeDesc', 'معلوماتك المالية مشفرة بالكامل ولا يتم تخزين بيانات بطاقتك أبداً.')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
