import React, { useEffect, useState } from 'react';
import { Video, Radio, MapPin, Link2, CheckSquare, Square, ClipboardCheck, CheckCircle2 } from 'lucide-react';
import { instructorService } from '../../services/new-api';
import { normalizeCourseType } from '../../constants/courseTypes';

const FORMAT_META = {
  recorded: {
    labelAr: 'دورة مسجلة',
    labelEn: 'Recorded Course',
    icon: Video,
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  live: {
    labelAr: 'دورة أونلاين (مباشر)',
    labelEn: 'Online (Live) Course',
    icon: Radio,
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  onsite: {
    labelAr: 'دورة حضوري',
    labelEn: 'Offline (Onsite) Course',
    icon: MapPin,
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  questionBank: {
    labelAr: 'بنك الأسئلة',
    labelEn: 'Question Bank',
    icon: ClipboardCheck,
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

const EMPTY_LINKED = {
  recorded: { course: '', price: '', originalPrice: '', url: '' },
  live: { course: '', price: '', originalPrice: '', url: '' },
  onsite: { course: '', price: '', originalPrice: '', url: '' },
  questionBank: { price: '', originalPrice: '', url: '' },
};

function normalizeValue(raw) {
  const base = {
    recorded: { course: '', price: '', originalPrice: '', url: '' },
    live: { course: '', price: '', originalPrice: '', url: '' },
    onsite: { course: '', price: '', originalPrice: '', url: '' },
    questionBank: { price: '', originalPrice: '', url: '' },
  };
  if (!raw || typeof raw !== 'object') return base;
  for (const key of ['recorded', 'live', 'onsite']) {
    const entry = raw[key];
    if (!entry || typeof entry !== 'object') continue;
    base[key] = {
      course: entry.course?._id || entry.course || '',
      price: entry.price !== null && entry.price !== undefined ? String(entry.price) : '',
      originalPrice: entry.originalPrice !== null && entry.originalPrice !== undefined ? String(entry.originalPrice) : '',
      url: entry.url || '',
    };
  }
  if (raw.questionBank && typeof raw.questionBank === 'object') {
    const qb = raw.questionBank;
    base.questionBank = {
      price: qb.price !== null && qb.price !== undefined ? String(qb.price) : '',
      originalPrice: qb.originalPrice !== null && qb.originalPrice !== undefined ? String(qb.originalPrice) : '',
      url: qb.url || '',
    };
  }
  return base;
}

const LinkedCoursesEditor = ({
  currentCourseId,
  currentCourseType,
  value,
  onChange,
  linkedQuestionBank = null,
  isRTL = true,
}) => {
  const [myCourses, setMyCourses] = useState([]);
  const [expandedFormats, setExpandedFormats] = useState({});
  const normalizedCurrent = normalizeCourseType(currentCourseType) || 'recorded';
  const linked = normalizeValue(value);

  const otherFormats = ['recorded', 'live', 'onsite'].filter((k) => k !== normalizedCurrent);

  useEffect(() => {
    let active = true;
    instructorService
      .getInstructorCourses({ limit: 100 })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : (res?.courses || []);
        setMyCourses(list.filter((c) => String(c._id) !== String(currentCourseId || '')));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentCourseId]);

  const updateFormat = (key, patch) => {
    const next = {
      ...EMPTY_LINKED,
      ...linked,
      [key]: {
        ...linked[key],
        ...patch,
      },
    };
    onChange(next);
  };

  const handleToggle = (key, currentlyEnabled) => {
    if (currentlyEnabled) {
      setExpandedFormats((prev) => ({ ...prev, [key]: false }));
      if (key === 'questionBank') {
        updateFormat(key, { price: '', originalPrice: '', url: '' });
      } else {
        updateFormat(key, { course: '', price: '', originalPrice: '', url: '' });
      }
    } else {
      setExpandedFormats((prev) => ({ ...prev, [key]: true }));
    }
  };

  const handleSelectCourse = (key, selectedId) => {
    if (!selectedId) {
      updateFormat(key, { course: '', url: '' });
      return;
    }
    const found = myCourses.find((c) => String(c._id) === String(selectedId));
    updateFormat(key, {
      course: selectedId,
      price: found && found.price != null ? String(found.price) : linked[key].price,
      originalPrice: found && found.originalPrice != null ? String(found.originalPrice) : linked[key].originalPrice,
      url: '',
    });
  };

  return (
    <div className="col-span-1 lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#004C97]" />
            <span>
              {isRTL
                ? 'إظهار النسخ الأخرى لنفس الدورة على الكارد (اختياري)'
                : 'Show Other Delivery Formats on Card (Optional)'}
            </span>
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isRTL
              ? 'افتراضياً يظهر تصنيف الدورة الأساسي فقط. يمكنك إضافة النسختين الأخريين مع سعرهما للطلاب، ويظهر بنك الأسئلة تلقائياً إن وجد.'
              : 'By default only the primary format appears. You can add the other two formats with their price. Linked question banks appear automatically.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {otherFormats.map((key) => {
          const meta = FORMAT_META[key];
          const Icon = meta.icon;
          const entry = linked[key];
          const isEnabled = Boolean(
            expandedFormats[key] ||
            entry.course ||
            entry.price !== '' ||
            entry.originalPrice !== ''
          );
          const matchingCourses = myCourses.filter((c) => normalizeCourseType(c.courseType) === key);

          return (
            <div
              key={key}
              className={`rounded-2xl border p-3.5 transition-all bg-white dark:bg-slate-900 ${
                isEnabled ? 'border-blue-300 shadow-sm' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle(key, isEnabled)}
                className="w-full flex items-center justify-between gap-2 mb-2"
              >
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${meta.badge}`}>
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isRTL ? meta.labelAr : meta.labelEn}</span>
                </span>
                {isEnabled ? (
                  <CheckSquare className="w-4 h-4 text-[#004C97]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {isEnabled && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {matchingCourses.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isRTL ? 'اختر الدورة المشابهة من دوراتك' : 'Select matching course'}
                      </label>
                      <select
                        value={entry.course}
                        onChange={(e) => handleSelectCourse(key, e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      >
                        <option value="">{isRTL ? '-- أو أدخل رابطاً يدوياً --' : '-- Or enter link manually --'}</option>
                        {matchingCourses.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.title} ({c.price ?? 0} SAR)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isRTL ? 'السعر قبل الخصم (ر.س)' : 'Original Price (SAR)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={entry.originalPrice}
                        onChange={(e) => updateFormat(key, { originalPrice: e.target.value })}
                        placeholder="مثال: 799"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isRTL ? 'السعر بعد الخصم (ر.س)' : 'Final Price (SAR)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={entry.price}
                        onChange={(e) => updateFormat(key, { price: e.target.value })}
                        placeholder="مثال: 499"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Question Bank Pricing Card */}
        {linkedQuestionBank ? (
          <div className="md:col-span-2 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${FORMAT_META.questionBank.badge}`}>
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>{isRTL ? FORMAT_META.questionBank.labelAr : FORMAT_META.questionBank.labelEn}</span>
              </span>
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {isRTL
                    ? `مرتبط تلقائياً ببنك الأسئلة: ${linkedQuestionBank.title} (${linkedQuestionBank.price} ر.س)`
                    : `Automatically linked to Question Bank: ${linkedQuestionBank.title} (${linkedQuestionBank.price} SAR)`}
                </span>
              </span>
            </div>
          </div>
        ) : (() => {
          const qbMeta = FORMAT_META.questionBank;
          const QbIcon = qbMeta.icon;
          const qbEntry = linked.questionBank;
          const qbEnabled = Boolean(
            expandedFormats.questionBank ||
            qbEntry.price !== '' ||
            qbEntry.originalPrice !== ''
          );

          return (
            <div
              className={`md:col-span-2 rounded-2xl border p-3.5 transition-all bg-white dark:bg-slate-900 ${
                qbEnabled ? 'border-amber-300 shadow-sm' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle('questionBank', qbEnabled)}
                className="w-full flex items-center justify-between gap-2 mb-2"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${qbMeta.badge}`}>
                    <QbIcon className="w-3.5 h-3.5" />
                    <span>{isRTL ? qbMeta.labelAr : qbMeta.labelEn}</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {isRTL
                      ? '(تسعير يدوي في حال عدم ربط الدورة ببنك أسئلة)'
                      : '(Manual pricing when no Question Bank is linked)'}
                  </span>
                </div>
                {qbEnabled ? (
                  <CheckSquare className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {qbEnabled && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isRTL ? 'السعر قبل الخصم (ر.س)' : 'Original Price (SAR)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={qbEntry.originalPrice}
                        onChange={(e) => updateFormat('questionBank', { originalPrice: e.target.value })}
                        placeholder="مثال: 399"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {isRTL ? 'السعر بعد الخصم (ر.س)' : 'Final Price (SAR)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={qbEntry.price}
                        onChange={(e) => updateFormat('questionBank', { price: e.target.value })}
                        placeholder="مثال: 199"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default LinkedCoursesEditor;
