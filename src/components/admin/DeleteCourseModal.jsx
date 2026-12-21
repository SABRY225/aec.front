import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Trash2, X, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminService } from '../../services/new-api';

const DeleteCourseModal = ({
  isOpen,
  courseId,
  courseTitle = '',
  enrollmentCount = 0,
  onClose,
  onDeleted,
  isRTL = true,
}) => {
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [targetCourseId, setTargetCourseId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTargetCourseId('');
    setLoadingCourses(true);
    adminService
      .getAllCourses({ limit: 200 })
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.courses || [];
        setCourses(list.filter((c) => String(c._id || c.id) !== String(courseId)));
      })
      .catch(() => {
        setCourses([]);
      })
      .finally(() => setLoadingCourses(false));
  }, [isOpen, courseId]);

  if (!isOpen) return null;

  const handleTransferAndDelete = async () => {
    if (!targetCourseId) {
      toast.warning(isRTL ? 'يرجى اختيار الدورة المستهدفة أولاً' : 'Please select a target course');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminService.deleteCourse(courseId, { targetCourseId });
      toast.success(res?.message || (isRTL ? 'تم نقل الطلاب وحذف الدورة بنجاح' : 'Students transferred and course deleted'));
      onDeleted?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || (isRTL ? 'فشل نقل الطلاب وحذف الدورة' : 'Failed to transfer and delete'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForceDelete = async () => {
    setSubmitting(true);
    try {
      const res = await adminService.deleteCourse(courseId, { force: true });
      toast.success(res?.message || (isRTL ? 'تم حذف الدورة وتسجيلاتها بنجاح' : 'Course deleted successfully'));
      onDeleted?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || (isRTL ? 'فشل حذف الدورة' : 'Failed to delete course'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {isRTL ? 'تنبيه قبل حذف الدورة' : 'Warning Before Deleting Course'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                {courseTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-semibold">
            {isRTL
              ? `يوجد ${enrollmentCount} طالب مشترك حالياً في هذه الدورة. اختر نقلهم إلى دورة أخرى قبل الحذف أو إزالة الدورة مباشرة.`
              : `There are ${enrollmentCount} students currently enrolled in this course. Choose to transfer them to another course or delete directly.`}
          </div>

          {/* Option 1: Transfer Students */}
          <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/50 space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-blue-900">
              <ArrowLeftRight className="w-4 h-4 text-blue-600" />
              <span>{isRTL ? 'الخيار 1: نقل الطلاب إلى دورة أخرى ثم الحذف' : 'Option 1: Transfer students then delete'}</span>
            </div>

            {loadingCourses ? (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isRTL ? 'جاري تحميل الدورات...' : 'Loading courses...'}</span>
              </div>
            ) : (
              <select
                value={targetCourseId}
                onChange={(e) => setTargetCourseId(e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white text-slate-800"
              >
                <option value="">{isRTL ? '-- اختر الدورة المستهدفة --' : '-- Select target course --'}</option>
                {courses.map((c) => (
                  <option key={c._id || c.id} value={c._id || c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleTransferAndDelete}
              disabled={submitting || !targetCourseId}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#004C97] hover:bg-[#071942] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowLeftRight className="w-4 h-4" />}
              <span>{isRTL ? 'نقل الطلاب وحذف الدورة' : 'Transfer Students & Delete'}</span>
            </button>
          </div>

          {/* Option 2: Direct Delete */}
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/50 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-rose-900">
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>{isRTL ? 'الخيار 2: إزالة مباشرة مع تسجيلات الطلاب' : 'Option 2: Direct delete with enrollments'}</span>
            </div>
            <button
              type="button"
              onClick={handleForceDelete}
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>{isRTL ? 'حذف الدورة مباشرةً' : 'Delete Directly'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteCourseModal;
