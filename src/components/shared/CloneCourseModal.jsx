import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { toast } from 'react-toastify';
import { 
    Copy, 
    X, 
    Layers, 
    CheckCircle2, 
    AlertCircle, 
    Loader2, 
    Sparkles, 
    BookOpen,
    FileText,
    HelpCircle
} from 'lucide-react';
import { adminService, instructorService } from '../../services/new-api';

const CloneCourseModal = ({
    isOpen,
    onClose,
    course,
    onSuccess,
    userRole = 'instructor'
}) => {
    const { t } = useTranslation();
    const { isRTL } = useLanguage();

    const [newTitle, setNewTitle] = useState('');
    const [isCloning, setIsCloning] = useState(false);

    useEffect(() => {
        if (course && course.title) {
            setNewTitle(`${course.title} (نسخة)`);
        } else {
            setNewTitle('');
        }
    }, [course]);

    if (!isOpen || !course) return null;

    const handleClone = async () => {
        const trimmedTitle = newTitle.trim();
        if (!trimmedTitle) {
            toast.error(isRTL ? 'يرجى كتابة عنوان للدورة المستنسخة' : 'Please provide a title for the cloned course');
            return;
        }

        try {
            setIsCloning(true);
            const courseId = course._id || course.id;
            const payload = {
                title: trimmedTitle
            };

            const response = userRole === 'admin'
                ? await adminService.cloneCourse(courseId, payload)
                : await instructorService.cloneCourse(courseId, payload);

            if (response && (response.success || response.course)) {
                toast.success(isRTL ? 'تم استنساخ الدورة ومحتوياتها بنجاح!' : 'Course cloned successfully!');
                if (onSuccess) {
                    onSuccess(response.course || response);
                }
                onClose();
            } else {
                toast.error(response?.message || (isRTL ? 'فشل استنساخ الدورة' : 'Failed to clone course'));
            }
        } catch (error) {
            console.error('Error cloning course:', error);
            const msg = error.response?.data?.message || error.message || (isRTL ? 'حدث خطأ أثناء استنساخ الدورة' : 'An error occurred while cloning');
            toast.error(msg);
        } finally {
            setIsCloning(false);
        }
    };

    const sectionsCount = Array.isArray(course.sections) ? course.sections.length : 0;
    const lecturesCount = Array.isArray(course.sections)
        ? course.sections.reduce((acc, s) => acc + (Array.isArray(s.lectures) ? s.lectures.length : 0), 0)
        : 0;
    const assignmentsCount = Array.isArray(course.sections)
        ? course.sections.reduce((acc, s) => acc + (Array.isArray(s.assignments) ? s.assignments.length : 0), 0)
        : 0;

    return (
        <div 
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transform animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850">
                    <div className="flex items-center gap-3.5">
                        <div className="p-3 bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-2xl shadow-sm">
                            <Copy size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <span>{isRTL ? 'استنساخ الدورة التدريبية' : 'Clone Course'}</span>
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                    {isRTL ? 'نسخة طبق الأصل' : 'Full Clone'}
                                </span>
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {isRTL ? 'إنشاء نسخة متطابقة كاملة من الدورة بجميع محتوياتها وأقسامها' : 'Create an identical copy with all sections and lessons'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => !isCloning && onClose()}
                        disabled={isCloning}
                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5">
                    {/* Source Course Summary Box */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <BookOpen size={14} className="text-blue-500" />
                            <span>{isRTL ? 'الدورة الأصلية المراد استنساخها:' : 'Original Course to Clone:'}</span>
                        </div>
                        <div className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                            {course.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                            {course.courseType && (
                                <span className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold uppercase text-[10px]">
                                    {course.courseType}
                                </span>
                            )}
                            <span>• {sectionsCount} {isRTL ? 'قسم' : 'sections'}</span>
                            <span>• {lecturesCount} {isRTL ? 'درس' : 'lectures'}</span>
                            {assignmentsCount > 0 && <span>• {assignmentsCount} {isRTL ? 'اختبار/واجب' : 'quizzes'}</span>}
                        </div>
                    </div>

                    {/* New Title Input */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                            {isRTL ? 'عنوان الدورة الجديدة (النسخة المستنسخة):' : 'New Course Title (Cloned Copy):'}
                            <span className="text-rose-500 ms-1">*</span>
                        </label>
                        <input
                            type="text"
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            disabled={isCloning}
                            placeholder={isRTL ? 'اكتب عنوان الدورة الجديدة...' : 'Enter new course title...'}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all font-semibold"
                        />
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            {isRTL ? 'يمكنك الإبقاء على الاسم المقترح أو كتابة اسم مخصص للدفعة أو النسخة الجديدة.' : 'You can keep the suggested name or customize it.'}
                        </p>
                    </div>

                    {/* What Gets Cloned Checklist */}
                    <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-2 text-xs">
                        <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                            <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400" />
                            <span>{isRTL ? 'ما الذي سيتم استنساخه في الدورة الجديدة؟' : 'What will be cloned?'}</span>
                        </div>
                        <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                            <li className="flex items-start gap-2">
                                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <span>{isRTL ? 'كامل الأقسام والدروس والفيديوهات والملفات المرفقة.' : 'All curriculum sections, lectures, videos, and attachments.'}</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <span>{isRTL ? 'جميع الاختبارات والواجبات والأسئلة والخيارات والدرجات.' : 'All quizzes, assignments, questions, options, and scores.'}</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <span>{isRTL ? 'الأهداف التعليمية، المتطلبات، الأسعار، وجهات الاعتماد.' : 'Outcomes, requirements, pricing rules, and accreditations.'}</span>
                            </li>
                            <li className="flex items-start gap-2 text-slate-500 dark:text-slate-400 pt-1 border-t border-emerald-200/40 dark:border-emerald-800/40">
                                <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                                <span>{isRTL ? 'تبدأ الدورة المستنسخة بـ 0 طلاب مسجلين وبدون تقييمات، وتبدأ كـ "مسودة" لتتمكن من مراجعتها بحرية.' : 'Starts with 0 enrolled students, 0 ratings, and set as "draft" for review.'}</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isCloning}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                        {isRTL ? 'إلغاء' : 'Cancel'}
                    </button>

                    <button
                        type="button"
                        onClick={handleClone}
                        disabled={isCloning || !newTitle.trim()}
                        className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {isCloning ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                <span>{isRTL ? 'جاري الاستنساخ...' : 'Cloning...'}</span>
                            </>
                        ) : (
                            <>
                                <Copy size={16} />
                                <span>{isRTL ? 'تأكيد الاستنساخ الكامل' : 'Clone Course Now'}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CloneCourseModal;

