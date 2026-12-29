import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  PlayCircle,
  MonitorPlay,
  Users,
  ClipboardCheck,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Clock,
  ShoppingCart,
  Check,
  Settings,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { normalizeCourseType } from '../constants/courseTypes';

export const FORMAT_ORDER = ['onsite', 'live', 'recorded', 'questionBank'];

export const FORMAT_STYLE = {
  onsite: {
    icon: Users,
    labelAr: 'دورة حضوري',
    labelEn: 'Onsite',
    shortAr: 'حضوري',
    shortEn: 'Onsite',
    subAr: 'في مقر الأكاديمية',
    subEn: 'In-person training',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    cardActive: 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 shadow-md',
    cardIdle: 'border-slate-200/90 bg-white hover:border-emerald-300 hover:shadow-md',
    iconColor: 'text-emerald-700',
    iconBg: 'bg-emerald-50',
    priceText: 'text-[#071942]',
    ctaClass: 'bg-[#071942] hover:bg-emerald-700 text-white shadow-sm',
    tabActive: 'bg-white text-emerald-800 border-emerald-300 shadow-sm ring-1 ring-emerald-200/80',
    tabIdle: 'bg-transparent text-slate-600 border-transparent hover:bg-white/70 hover:text-emerald-700',
    iconActive: 'text-emerald-600',
  },
  live: {
    icon: MonitorPlay,
    labelAr: 'دورة أونلاين',
    labelEn: 'Online',
    shortAr: 'أونلاين',
    shortEn: 'Online',
    subAr: 'عبر الإنترنت مباشرة',
    subEn: 'Live interactive',
    pill: 'bg-sky-50 text-sky-800 border-sky-200/80',
    cardActive: 'border-[#004C97] ring-2 ring-blue-500/20 bg-blue-50/25 shadow-md',
    cardIdle: 'border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-md',
    iconColor: 'text-[#004C97]',
    iconBg: 'bg-blue-50',
    priceText: 'text-[#071942]',
    ctaClass: 'bg-[#004C97] hover:bg-[#071942] text-white shadow-sm',
    tabActive: 'bg-white text-blue-800 border-blue-300 shadow-sm ring-1 ring-blue-200/80',
    tabIdle: 'bg-transparent text-slate-600 border-transparent hover:bg-white/70 hover:text-blue-700',
    iconActive: 'text-[#004C97]',
  },
  recorded: {
    icon: PlayCircle,
    labelAr: 'دورة مسجلة',
    labelEn: 'Recorded',
    shortAr: 'مسجلة',
    shortEn: 'Recorded',
    subAr: 'مشاهدة في أي وقت',
    subEn: 'Watch anytime',
    pill: 'bg-purple-50 text-purple-800 border-purple-200/80',
    cardActive: 'border-purple-500 ring-2 ring-purple-500/20 bg-purple-50/20 shadow-md',
    cardIdle: 'border-slate-200/90 bg-white hover:border-purple-300 hover:shadow-md',
    iconColor: 'text-purple-700',
    iconBg: 'bg-purple-50',
    priceText: 'text-[#071942]',
    ctaClass: 'bg-[#071942] hover:bg-purple-700 text-white shadow-sm',
    tabActive: 'bg-white text-purple-800 border-purple-300 shadow-sm ring-1 ring-purple-200/80',
    tabIdle: 'bg-transparent text-slate-600 border-transparent hover:bg-white/70 hover:text-purple-700',
    iconActive: 'text-purple-600',
  },
  questionBank: {
    icon: ClipboardCheck,
    labelAr: 'بنك الأسئلة',
    labelEn: 'Question Bank',
    shortAr: 'الأسئلة',
    shortEn: 'Q-Bank',
    subAr: 'اختبارات وتدريبات شاملة',
    subEn: 'Practice & quizzes',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/80',
    cardActive: 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/25 shadow-md',
    cardIdle: 'border-slate-200/90 bg-white hover:border-amber-300 hover:shadow-md',
    iconColor: 'text-amber-600',
    iconBg: 'bg-amber-50',
    priceText: 'text-[#071942]',
    ctaClass: 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm',
    tabActive: 'bg-white text-amber-900 border-amber-300 shadow-sm ring-1 ring-amber-200/80',
    tabIdle: 'bg-transparent text-slate-600 border-transparent hover:bg-white/70 hover:text-amber-700',
    iconActive: 'text-amber-600',
  },
};

/**
 * Always returns all 4 format options in consistent order:
 * onsite | live | recorded | questionBank
 * Unavailable options carry available: false, comingSoon: true.
 */
export function getCourseFormatOptions(course, fallbackPrice, fallbackOriginalPrice) {
  if (!course) return [];

  const primaryType = normalizeCourseType(course?.courseType) || 'recorded';
  const backendMap = new Map();
  if (Array.isArray(course.formatOptions)) {
    course.formatOptions.forEach((opt) => {
      if (opt?.key) backendMap.set(opt.key, opt);
    });
  }

  return FORMAT_ORDER.map((key) => {
    const meta = FORMAT_STYLE[key];
    const fromBackend = backendMap.get(key);
    const isPrimary = key === primaryType;

    if (isPrimary) {
      const price =
        fromBackend?.price != null
          ? Number(fromBackend.price)
          : fallbackPrice != null
            ? Number(fallbackPrice)
            : course.price != null
              ? Number(course.price)
              : null;
      const rawOrig =
        fromBackend?.originalPrice != null
          ? Number(fromBackend.originalPrice)
          : fallbackOriginalPrice != null
            ? Number(fallbackOriginalPrice)
            : course.originalPrice != null
              ? Number(course.originalPrice)
              : null;
      const originalPrice = rawOrig != null && price != null && rawOrig > price ? rawOrig : null;
      const discountPercent =
        originalPrice && price != null
          ? Math.round(((originalPrice - price) / originalPrice) * 100)
          : 0;

      return {
        key,
        labelAr: meta.labelAr,
        labelEn: meta.labelEn,
        shortAr: meta.shortAr,
        shortEn: meta.shortEn,
        subAr: meta.subAr,
        subEn: meta.subEn,
        price,
        originalPrice,
        discountPercent,
        courseId: course._id || null,
        url: course._id ? `/course/${course._id}` : null,
        isPrimary: true,
        available: true,
        comingSoon: false,
      };
    }

    if (fromBackend && (fromBackend.url || fromBackend.price !== null)) {
      const price = fromBackend.price != null ? Number(fromBackend.price) : null;
      const rawOrig = fromBackend.originalPrice != null ? Number(fromBackend.originalPrice) : null;
      const originalPrice = rawOrig != null && price != null && rawOrig > price ? rawOrig : null;
      const discountPercent =
        originalPrice && price != null
          ? Math.round(((originalPrice - price) / originalPrice) * 100)
          : 0;

      return {
        key,
        labelAr: meta.labelAr,
        labelEn: meta.labelEn,
        shortAr: meta.shortAr,
        shortEn: meta.shortEn,
        subAr: meta.subAr,
        subEn: meta.subEn,
        title: fromBackend.title || null,
        price,
        originalPrice,
        discountPercent,
        courseId: fromBackend.courseId || null,
        questionBankId: fromBackend.questionBankId || null,
        url: fromBackend.url || null,
        isPrimary: false,
        available: true,
        comingSoon: false,
      };
    }

    return {
      key,
      labelAr: meta.labelAr,
      labelEn: meta.labelEn,
      shortAr: meta.shortAr,
      shortEn: meta.shortEn,
      subAr: meta.subAr,
      subEn: meta.subEn,
      price: null,
      originalPrice: null,
      discountPercent: 0,
      url: null,
      isPrimary: false,
      available: false,
      comingSoon: true,
    };
  });
}

/**
 * 4-card grid matching the user's mockup:
 * - Colored format pill + icon + subtitle
 * - Price before/after + red discount pill when available
 * - Per-box Enroll Now + Add to Cart buttons
 * - Encouraging "قريباً" state when unavailable
 */
export const CourseFormatGrid = ({
  options,
  course,
  displayPrice,
  originalPrice,
  activeKey,
  onSelect,
  onAction,
  isRTL = true,
  className = '',
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { addToCart, isInCart } = useCart();
  const { user } = useAuth();

  const resolvedOptions =
    Array.isArray(options) && options.length > 0
      ? options
      : getCourseFormatOptions(course, displayPrice, originalPrice);

  if (!Array.isArray(resolvedOptions) || resolvedOptions.length === 0) return null;

  const currencyLabel = t('common.sar', isRTL ? 'ر.س' : 'SAR');
  const NavArrow = isRTL ? ArrowLeft : ArrowRight;

  const userRole = user?.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const courseInstructorId =
    course?.instructor?._id ||
    course?.instructor?.id ||
    (typeof course?.instructor === 'string' ? course.instructor : null) ||
    course?.instructorId;
  const currentUserId = user?._id || user?.id || user?.userId;
  const isCourseInstructor =
    userRole === 'instructor' &&
    Boolean(courseInstructorId) &&
    Boolean(currentUserId) &&
    String(courseInstructorId) === String(currentUserId);
  const canManageCourse = isAdmin || isCourseInstructor;

  const handleManageOption = (e, option) => {
    e.stopPropagation();
    const targetId = option.courseId || course?._id;
    if (!targetId) return;
    const managePath = isAdmin
      ? `/admin/courses/${targetId}/edit`
      : `/instructor/courses/${targetId}/edit`;
    window.open(managePath, '_blank', 'noopener,noreferrer');
  };

  const handleCardAction = (e, option) => {
    e.stopPropagation();
    if (!option.available) return;
    if (onAction) {
      onAction(option);
      return;
    }
    const targetUrl = option.url || (course?._id ? `/course/${course._id}` : null);
    if (!targetUrl) return;
    if (/^https?:\/\//i.test(targetUrl)) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } else {
      navigate(targetUrl);
    }
  };

  const handleAddOptionToCart = async (e, option) => {
    e.stopPropagation();
    if (!option.available) return;

    if (!user) {
      toast.info(
        t(
          'course.toast.loginRequiredForCart',
          isRTL
            ? 'يرجى تسجيل الدخول أولاً لإضافة الدورة إلى سلة المشتريات'
            : 'Please log in first to add this course to your cart'
        )
      );
      navigate('/login');
      return;
    }

    if (user.role && user.role !== 'student') {
      toast.error(
        isRTL
          ? 'إضافة الدورات إلى سلة المشتريات متاحة لحسابات الطلاب فقط'
          : 'Adding courses to the cart is available for student accounts only'
      );
      return;
    }

    const isStandaloneQB = option.key === 'questionBank' && Boolean(option.questionBankId);
    const targetCourseId = isStandaloneQB ? option.questionBankId : (option.courseId || course?._id);
    if (!targetCourseId) return;

    if (isInCart(targetCourseId, option.key)) {
      toast.info(
        t('course.toast.alreadyInCart', isRTL ? 'العنصر موجود بالفعل في السلة' : 'Already in cart')
      );
      return;
    }

    const cartPayload = isStandaloneQB
      ? {
          _id: targetCourseId,
          title:
            option.title ||
            `${course?.title || ''} (${isRTL ? option.labelAr : option.labelEn})`.trim(),
          price: option.price ?? 0,
          displayPrice: option.price ?? 0,
          thumbnail: course?.thumbnail,
          itemType: 'question_bank',
          selectedFormat: 'questionBank',
          instructor: course?.instructor,
        }
      : {
          ...(course || {}),
          _id: targetCourseId,
          title:
            option.title ||
            course?.title ||
            `${isRTL ? option.labelAr : option.labelEn}`,
          price: option.price ?? course?.price ?? 0,
          displayPrice: option.price ?? course?.displayPrice ?? course?.price ?? 0,
          originalPrice: option.originalPrice ?? course?.originalPrice ?? null,
          thumbnail: course?.thumbnail,
          courseType: option.key,
          selectedFormat: option.key,
          instructor: course?.instructor,
        };

    const added = await addToCart(cartPayload);
    if (added) {
      toast.success(
        t('course.toast.addedToCart', isRTL ? 'تمت الإضافة إلى السلة بنجاح' : 'Added to cart')
      );
    }
  };

  return (
    <div
      className={`grid grid-cols-2 gap-2.5 mb-3 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {resolvedOptions.map((option) => {
        const style = FORMAT_STYLE[option.key] || FORMAT_STYLE.recorded;
        const Icon = style.icon;
        const isActive = activeKey
          ? option.key === activeKey && option.available
          : Boolean(option.isPrimary);
        const isExternal = Boolean(option.url && /^https?:\/\//i.test(option.url));
        const hasDiscount =
          option.available &&
          option.originalPrice != null &&
          option.price != null &&
          Number(option.originalPrice) > Number(option.price);

        const formattedPrice =
          option.price === null || option.price === undefined
            ? isRTL
              ? 'عرض'
              : 'View'
            : Number(option.price) === 0
              ? t('course.card.price.free', isRTL ? 'مجاني' : 'Free')
              : `${Number(option.price).toLocaleString()} ${currencyLabel}`;

        const isStandaloneQB = option.key === 'questionBank' && Boolean(option.questionBankId);
        const targetCartId = isStandaloneQB
          ? option.questionBankId
          : (option.courseId || course?._id);
        const canManageThisOption = canManageCourse && !isStandaloneQB && Boolean(targetCartId);
        const showCartBtn =
          option.available &&
          !canManageThisOption &&
          Boolean(targetCartId);
        const inCart = showCartBtn ? isInCart(targetCartId, option.key) : false;

        return (
          <div
            key={option.key}
            role={option.available ? 'button' : undefined}
            tabIndex={option.available ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              if (option.available) onSelect?.(option);
            }}
            className={`relative flex flex-col items-center text-center rounded-2xl border p-2.5 transition-all duration-200 ${
              option.available
                ? `cursor-pointer ${isActive ? style.cardActive : style.cardIdle}`
                : 'border-dashed border-slate-200 bg-slate-50/70 opacity-90'
            }`}
          >
            {/* Primary Badge */}
            {option.isPrimary && (
              <span className="absolute -top-2.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#004C97] text-white text-[9px] font-black shadow-sm whitespace-nowrap">
                <Sparkles className="w-2.5 h-2.5" />
                {isRTL ? 'الأكثر مبيعاً' : 'Best Seller'}
              </span>
            )}

            {/* Format Pill Header */}
            <div
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold mb-2 max-w-full ${
                option.available ? style.pill : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span className="truncate">{isRTL ? option.labelAr : option.labelEn}</span>
            </div>

            {/* Center Icon */}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center mb-1.5 ${
                option.available ? style.iconBg : 'bg-slate-100'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  option.available ? style.iconColor : 'text-slate-400'
                }`}
              />
            </div>

            {/* Short Subtitle */}
            <p className="text-[10px] font-semibold text-slate-500 leading-tight mb-2 line-clamp-1">
              {isRTL ? option.subAr : option.subEn}
            </p>

            {/* Price OR Coming Soon */}
            {option.available ? (
              <div className="flex flex-col items-center justify-center min-h-[48px] mb-2">
                {hasDiscount ? (
                  <>
                    <span className="text-[10px] font-semibold text-slate-400 line-through leading-none">
                      {Number(option.originalPrice).toLocaleString()} {currencyLabel}
                    </span>
                    <span className={`text-sm font-black leading-tight mt-0.5 ${style.priceText}`}>
                      {formattedPrice}
                    </span>
                    {option.discountPercent > 0 && (
                      <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black leading-none shadow-xs">
                        {isRTL ? `خصم ${option.discountPercent}%` : `-${option.discountPercent}%`}
                      </span>
                    )}
                  </>
                ) : (
                  <span className={`text-sm font-black leading-tight ${style.priceText}`}>
                    {formattedPrice}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center min-h-[48px] mb-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-[10px] font-black">
                  <Clock className="w-3 h-3" />
                  {isRTL ? 'قريباً' : 'Coming Soon'}
                </span>
                <span className="text-[9px] text-slate-400 font-medium mt-1">
                  {isRTL ? 'سيتوفر قريباً' : 'Launching soon'}
                </span>
              </div>
            )}

            {/* Action Buttons: Enroll Now + Add to Cart */}
            {option.available ? (
              <div className="mt-auto w-full flex items-center gap-1.5">
                {showCartBtn && (
                  <button
                    type="button"
                    onClick={(e) => handleAddOptionToCart(e, option)}
                    title={
                      inCart
                        ? isRTL
                          ? 'في السلة'
                          : 'In cart'
                        : isRTL
                          ? 'أضف للسلة'
                          : 'Add to cart'
                    }
                    className={`p-1.5 rounded-xl border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                      inCart
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-600'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-[#004C97] hover:border-blue-300 hover:bg-white'
                    }`}
                  >
                    {inCart ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : (
                      <ShoppingCart className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}

                {canManageThisOption ? (
                  <button
                    type="button"
                    onClick={(e) => handleManageOption(e, option)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[10px] font-extrabold transition-all cursor-pointer bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                  >
                    <Settings className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {isRTL ? 'إدارة الدورة' : 'Manage Course'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => handleCardAction(e, option)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[10px] font-extrabold transition-all cursor-pointer ${style.ctaClass}`}
                  >
                    <span className="truncate">
                      {isStandaloneQB
                        ? isRTL
                          ? 'عرض البنك'
                          : 'View Bank'
                        : isRTL
                          ? 'سجل الآن'
                          : 'Enroll Now'}
                    </span>
                    {isExternal ? (
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    ) : (
                      <NavArrow className="w-2.5 h-2.5 shrink-0" />
                    )}
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-auto w-full inline-flex items-center justify-center py-1.5 px-2 rounded-xl bg-slate-100 text-slate-400 text-[10px] font-bold border border-slate-200/70">
                {isRTL ? 'قريباً' : 'Soon'}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const CourseFormatTabs = ({
  options = [],
  activeKey,
  onSelect,
  isRTL = true,
  className = '',
}) => {
  if (!Array.isArray(options) || options.length === 0) return null;

  return (
    <div
      className={`px-3 pt-2.5 pb-2 bg-slate-50/90 border-b border-slate-100 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/60">
        {options.map((option) => {
          const style = FORMAT_STYLE[option.key] || FORMAT_STYLE.recorded;
          const Icon = style.icon;
          const isActive = option.key === activeKey;
          const label = isRTL ? option.shortAr : option.shortEn;

          return (
            <button
              key={option.key}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (option.available) onSelect?.(option);
              }}
              title={
                option.available
                  ? option.title || label
                  : isRTL
                    ? 'قريباً'
                    : 'Coming soon'
              }
              className={`relative flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-lg border text-[10px] font-extrabold transition-all duration-200 min-w-0 ${
                option.available
                  ? `cursor-pointer ${isActive ? style.tabActive : style.tabIdle}`
                  : 'opacity-65 cursor-default bg-transparent text-slate-400 border-transparent'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${isActive ? style.iconActive : 'opacity-75'}`}
              />
              <span className="truncate max-w-full leading-none">{label}</span>
              {!option.available && (
                <span className="text-[8px] font-black text-amber-600 leading-none">
                  {isRTL ? 'قريباً' : 'Soon'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CourseFormatGrid;
