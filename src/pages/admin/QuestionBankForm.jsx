import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  BookOpen,
  Upload,
  FileText,
  Image as ImageIcon,
  Eye,
  Trash2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import questionBankService from '../../services/questionBank.service';
import api from '../../services/new-api';
import FilePreviewModal from '../../components/common/FilePreviewModal';

const STEPS = [
  { id: 1, title: 'المعلومات الأساسية', subtitle: 'العنوان، التصنيف، والسعر' },
  { id: 2, title: 'الغلاف والملفات', subtitle: 'صورة الغلاف وملفات PDF / Word' },
  { id: 3, title: 'المراجعة والنشر', subtitle: 'تأكيد البيانات قبل الحفظ' },
];

export default function QuestionBankForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith('/instructor')
    ? '/instructor/question-banks'
    : '/admin/question-banks';

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(isEdit);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [courseSearch, setCourseSearch] = useState('');
  const [previewFile, setPreviewFile] = useState(null);

  const [form, setForm] = useState({
    title: '',
    courses: [],
    description: '',
    category: '',
    subCategory: '',
    price: 0,
  });

  const [existingThumbnail, setExistingThumbnail] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');

  const [existingFiles, setExistingFiles] = useState([]);
  const [removeFileIds, setRemoveFileIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [sampleFileIndex, setSampleFileIndex] = useState(0);
  const [sampleFileId, setSampleFileId] = useState('');
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const [catRes, subRes, courseRes] = await Promise.allSettled([
          api.get('/categories'),
          api.get('/subcategories'),
          api.get('/courses', { params: { limit: 100 } }),
        ]);
        const catData = catRes.status === 'fulfilled' ? catRes.value.data : {};
        const subData = subRes.status === 'fulfilled' ? subRes.value.data : {};
        const courseData = courseRes.status === 'fulfilled' ? courseRes.value.data : {};
        const cats = catData?.categories || catData?.data || catData || [];
        const subs = subData?.subcategories || subData?.subCategories || subData?.data || subData || [];
        const crs =
          courseData?.courses ||
          courseData?.data?.courses ||
          courseData?.data ||
          (Array.isArray(courseData) ? courseData : []);
        setCategories(Array.isArray(cats) ? cats : []);
        setSubCategories(Array.isArray(subs) ? subs : []);
        setCourses(Array.isArray(crs) ? crs : []);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    const loadItem = async () => {
      try {
        setLoading(true);
        const data = await questionBankService.getById(id);
        const qb = data.questionBank;
        if (!qb) {
          toast.error('بنك الأسئلة غير موجود');
          navigate(basePath);
          return;
        }
        setForm({
          title: qb.title || '',
          courses: Array.isArray(qb.courses)
            ? qb.courses.map((c) => (typeof c === 'object' ? c._id : c))
            : [],
          description: qb.description || '',
          category: qb.category || '',
          subCategory: qb.subCategory || '',
          price: qb.price || 0,
        });
        setExistingThumbnail(qb.thumbnail || '');
        setExistingFiles(qb.files || []);
        const currentSample = (qb.files || []).find((f) => f.isSample);
        if (currentSample) setSampleFileId(String(currentSample._id));
      } catch (err) {
        toast.error('فشل في تحميل بيانات بنك الأسئلة');
        navigate(basePath);
      } finally {
        setLoading(false);
      }
    };
    loadItem();
  }, [id, isEdit, navigate, basePath]);

  const handleThumbnailChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const handleNewFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setNewFiles((prev) => [...prev, ...files]);
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateStep1 = () => {
    if (!form.title.trim()) {
      toast.error('يرجى إدخال عنوان بنك الأسئلة');
      return false;
    }
    if (!form.category.trim()) {
      toast.error('يرجى إدخال التصنيف الأساسي');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const prevStep = () => setStep((s) => Math.max(1, s - 1));

  const handleSubmit = async () => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    try {
      setSaving(true);
      setUploadProgress(0);
      const fd = new FormData();
      fd.append('title', form.title.trim());
      if (form.courses.length > 0) fd.append('courses', form.courses.join(','));
      fd.append('description', form.description.trim());
      fd.append('category', form.category.trim());
      fd.append('subCategory', form.subCategory.trim());
      fd.append('price', String(form.price || 0));

      if (thumbnailFile) fd.append('thumbnail', thumbnailFile);
      for (const f of newFiles) fd.append('files', f);
      if (removeFileIds.length > 0) fd.append('removeFileIds', removeFileIds.join(','));
      if (newFiles.length > 0) fd.append('sampleFileIndex', String(sampleFileIndex));
      if (sampleFileId) fd.append('sampleFileId', sampleFileId);

      const handleProgress = (progressEvent) => {
        if (progressEvent.total) {
          const pct = Math.min(95, Math.round((progressEvent.loaded * 100) / progressEvent.total));
          setUploadProgress(pct);
        }
      };

      if (isEdit) {
        await questionBankService.update(id, fd, handleProgress);
        setUploadProgress(100);
        toast.success('تم تحديث بنك الأسئلة بنجاح');
      } else {
        await questionBankService.create(fd, handleProgress);
        setUploadProgress(100);
        toast.success('تم إنشاء بنك الأسئلة بنجاح');
      }
      navigate(basePath);
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const activeExistingFiles = existingFiles.filter(
    (f) => !removeFileIds.includes(String(f._id))
  );

  const getCatName = (cat) =>
    typeof cat === 'string' ? cat : cat?.nameAr || cat?.nameEn || cat?.name || cat?.title || '';

  const resolveCategoryName = (val) => {
    if (!val) return '';
    const v = typeof val === 'object' ? (val._id || val.nameAr || val.nameEn || val.name || '') : String(val);
    const found = categories.find(
      (c) =>
        String(c._id) === v ||
        c.nameAr === v ||
        c.nameEn === v ||
        c.name === v ||
        c.slug === v
    );
    return found ? getCatName(found) : v;
  };

  const resolveSubCategoryName = (val) => {
    if (!val) return '';
    const v = typeof val === 'object' ? (val._id || val.nameAr || val.nameEn || val.name || '') : String(val);
    const found = subCategories.find(
      (s) =>
        String(s._id) === v ||
        s.nameAr === v ||
        s.nameEn === v ||
        s.name === v ||
        s.slug === v
    );
    return found ? getCatName(found) : v;
  };

  const selectedCategoryObj = categories.find((c) => getCatName(c) === form.category);

  const filteredSubCategories = subCategories.filter((sub) => {
    if (!form.category) return false;
    const parentId =
      typeof sub.category === 'string'
        ? sub.category
        : String(sub.category?._id || sub.category?.id || sub.categoryId || '');
    const parentNameAr = sub.category?.nameAr || '';
    const parentNameEn = sub.category?.nameEn || '';
    const parentName = sub.category?.name || sub.category?.title || sub.categoryName || '';

    if (selectedCategoryObj && parentId && parentId === String(selectedCategoryObj._id)) {
      return true;
    }
    return (
      parentNameAr === form.category ||
      parentNameEn === form.category ||
      parentName === form.category
    );
  });

  if (loading || initialLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-3 text-gray-500" dir="rtl">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">جاري تحميل البيانات من الخادم...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <button
            onClick={() => navigate(basePath)}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-2"
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى بنوك الأسئلة
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-blue-600" />
            {isEdit ? 'تعديل بنك الأسئلة' : 'إنشاء بنك أسئلة جديد'}
          </h1>
        </div>
      </div>

      {/* Stepper */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 mb-6 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STEPS.map((s) => {
            const isCompleted = step > s.id;
            const isCurrent = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step || (s.id === 2 && validateStep1())) setStep(s.id);
                }}
                className={`flex items-center gap-3 p-3 rounded-xl text-right transition border ${
                  isCurrent
                    ? 'border-blue-600 bg-blue-50/70'
                    : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-gray-100 bg-gray-50/50 opacity-70'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                    isCurrent
                      ? 'bg-blue-600 text-white'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4" /> : s.id}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">{s.title}</p>
                  <p className="text-xs text-gray-500 truncate">{s.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-8 shadow-sm">
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-gray-900 border-b pb-3">
              1. المعلومات الأساسية
            </h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                الدورات المرتبطة (يمكنك اختيار أكثر من دورة)
              </label>
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="ابحث عن دورة بالاسم..."
                className="w-full px-3.5 py-2 mb-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-xl p-3 space-y-2 bg-gray-50/50">
                {courses.filter((c) =>
                  !courseSearch.trim() || c.title?.toLowerCase().includes(courseSearch.toLowerCase())
                ).length === 0 ? (
                  <p className="text-xs text-gray-400">لا توجد دورات مطابقة</p>
                ) : (
                  courses
                    .filter((c) =>
                      !courseSearch.trim() || c.title?.toLowerCase().includes(courseSearch.toLowerCase())
                    )
                    .map((c) => {
                    const checked = form.courses.includes(c._id);
                    return (
                      <label
                        key={c._id}
                        className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer hover:bg-white p-1.5 rounded-lg transition"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setForm((prev) => {
                              const nextCourses = checked
                                ? prev.courses.filter((id) => id !== c._id)
                                : [...prev.courses, c._id];
                              return {
                                ...prev,
                                courses: nextCourses,
                                title: !prev.title && !checked ? c.title : prev.title,
                                category: !prev.category && !checked ? resolveCategoryName(c.category) : prev.category,
                                subCategory: !prev.subCategory && !checked ? resolveSubCategoryName(c.subCategory) : prev.subCategory,
                              };
                            });
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="truncate">{c.title}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                عنوان بنك الأسئلة <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="مثال: بنك أسئلة إدارة المشاريع الاحترافية PMP"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  التصنيف الأساسي <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value, subCategory: '' })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">اختر التصنيف الأساسي</option>
                  {categories.map((cat) => {
                    const name = cat.nameAr || cat.nameEn || cat.name || cat.title || cat;
                    return (
                      <option key={cat._id || name} value={name}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  التصنيف الفرعي
                </label>
                <select
                  value={form.subCategory}
                  onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">
                    {form.category ? 'اختر التصنيف الفرعي (اختياري)' : 'اختر التصنيف الأساسي أولاً'}
                  </option>
                  {filteredSubCategories.map((sub) => {
                    const name = getCatName(sub);
                    return (
                      <option key={sub._id || name} value={name}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                الوصف
              </label>
              <div className="bg-white rounded-xl overflow-hidden border border-gray-200" dir="rtl">
                <ReactQuill
                  theme="snow"
                  value={form.description}
                  onChange={(value) => setForm({ ...form, description: value })}
                  placeholder="اكتب وصفاً واضحاً لمحتوى بنك الأسئلة وعدد النماذج..."
                  className="min-h-[160px]"
                />
              </div>
            </div>

            <div className="max-w-xs">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                السعر (ر.س) — اتركه 0 للمجاني
              </label>
              <input
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-gray-900 border-b pb-3">
              2. صورة الغلاف والملفات (PDF & Word)
            </h2>

            {/* Thumbnail */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                صورة الغلاف (اختياري)
              </label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {(thumbnailPreview || existingThumbnail) ? (
                  <img
                    src={thumbnailPreview || existingThumbnail}
                    alt="غلاف بنك الأسئلة"
                    className="w-40 h-28 object-cover rounded-xl border"
                  />
                ) : (
                  <div className="w-40 h-28 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50">
                    <ImageIcon className="w-8 h-8 text-gray-300" />
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium cursor-pointer">
                  <Upload className="w-4 h-4" />
                  اختر صورة غلاف
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Upload Files */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                رفع ملفات الأسئلة (PDF أو Word)
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-blue-200 bg-blue-50/30 rounded-2xl p-8 cursor-pointer hover:border-blue-500 transition">
                <Upload className="w-9 h-9 text-blue-500 mb-2" />
                <span className="text-sm font-medium text-gray-700">
                  اضغط لاختيار ملفات (.pdf, .doc, .docx)
                </span>
                <span className="text-xs text-gray-400 mt-1">
                  يمكنك تحديد أكثر من ملف في نفس الوقت
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleNewFilesChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* New Files List */}
            {newFiles.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">
                  ملفات جديدة جاهزة للرفع ({newFiles.length})
                </h3>
                <div className="space-y-2">
                  {newFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between bg-blue-50/60 border border-blue-100 px-3.5 py-2.5 rounded-xl text-sm"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="truncate">{f.name}</span>
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <label className="inline-flex items-center gap-1.5 text-xs text-blue-700 cursor-pointer">
                          <input
                            type="radio"
                            name="sampleNewFile"
                            checked={sampleFileIndex === idx}
                            onChange={() => setSampleFileIndex(idx)}
                          />
                          عينة مجانية
                        </label>
                        <button
                          type="button"
                          onClick={() => removeNewFile(idx)}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Existing Files List */}
            {activeExistingFiles.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">
                  الملفات الحالية ({activeExistingFiles.length})
                </h3>
                <div className="space-y-2">
                  {activeExistingFiles.map((f) => (
                    <div
                      key={f._id}
                      className="flex items-center justify-between bg-gray-50 border border-gray-200 px-3.5 py-2.5 rounded-xl text-sm"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText
                          className={`w-4 h-4 shrink-0 ${
                            f.fileType === 'pdf' ? 'text-red-500' : 'text-blue-500'
                          }`}
                        />
                        <span className="truncate">{f.title}</span>
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <label className="inline-flex items-center gap-1.5 text-xs text-emerald-700 cursor-pointer">
                          <input
                            type="radio"
                            name="sampleExistingFile"
                            checked={sampleFileId === String(f._id)}
                            onChange={() => setSampleFileId(String(f._id))}
                          />
                          عينة مجانية
                        </label>
                        <button
                          type="button"
                          onClick={() => setPreviewFile(f)}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 text-xs font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          معاينة
                        </button>
                        <button
                          type="button"
                          onClick={() => setRemoveFileIds([...removeFileIds, String(f._id)])}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-gray-900 border-b pb-3 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              3. المراجعة النهائية قبل النشر
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-gray-50 p-5 rounded-2xl border border-gray-200">
              <div className="md:col-span-2 space-y-3">
                <div>
                  <span className="text-xs text-gray-500">العنوان</span>
                  <p className="font-bold text-gray-900 text-lg">{form.title}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <span className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
                    {form.category}
                  </span>
                  {form.subCategory && (
                    <span className="text-xs px-3 py-1 rounded-full bg-gray-200 text-gray-700 font-medium">
                      {form.subCategory}
                    </span>
                  )}
                  <span className="text-xs px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                    {Number(form.price) > 0 ? `${form.price} ر.س` : 'مجاني'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-500">الوصف</span>
                  <p className="text-sm text-gray-700 mt-0.5">
                    {form.description || 'بدون وصف'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center">
                {(thumbnailPreview || existingThumbnail) ? (
                  <img
                    src={thumbnailPreview || existingThumbnail}
                    alt="غلاف"
                    className="w-full h-36 object-cover rounded-xl border"
                  />
                ) : (
                  <div className="w-full h-36 rounded-xl bg-white border flex items-center justify-center text-gray-300">
                    <BookOpen className="w-10 h-10" />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm text-blue-900">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <span>
                  إجمالي الملفات المرفقة:{' '}
                  <strong>{activeExistingFiles.length + newFiles.length}</strong> ملف(ات)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="flex items-center justify-between mt-8 pt-5 border-t">
          <button
            type="button"
            onClick={step === 1 ? () => navigate(basePath) : prevStep}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium text-sm"
          >
            <ArrowRight className="w-4 h-4" />
            {step === 1 ? 'إلغاء' : 'السابق'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={nextStep}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm shadow-sm"
            >
              التالي
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm shadow-sm disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديلات' : 'نشر بنك الأسئلة'}
            </button>
          )}
        </div>
      </div>

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />

      {saving && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg">
              {uploadProgress}%
            </div>
            <h3 className="text-lg font-bold text-gray-900">
              {uploadProgress === 100 ? 'تم الحفظ بنجاح!' : 'جاري رفع الملفات والحفظ...'}
            </h3>
            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-blue-600 to-emerald-500 transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-xs text-gray-500">
              يرجى الانتظار وعدم إغلاق الصفحة حتى اكتمال الرفع إلى 100%
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
