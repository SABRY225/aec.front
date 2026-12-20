import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  BookOpen,
  FileText,
  Eye,
  Download,
  Layers,
  FolderOpen,
  ArrowRight,
  ChevronLeft,
  Sparkles,
  Lock,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import questionBankService from '../services/questionBank.service';
import api from '../services/new-api';
import FilePreviewModal from '../components/common/FilePreviewModal';

export default function QuestionBanks() {
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [allBanks, setAllBanks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [showAllInCategory, setShowAllInCategory] = useState(false);

  const [search, setSearch] = useState('');
  const [previewFile, setPreviewFile] = useState(null);
  const [fileType, setFileType] = useState('');
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [previewAllowDownload, setPreviewAllowDownload] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const [catRes, subRes, qbRes] = await Promise.allSettled([
          api.get('/categories'),
          api.get('/subcategories'),
          questionBankService.getAll({ limit: 100 }),
        ]);

        const catData = catRes.status === 'fulfilled' ? catRes.value.data : {};
        const subData = subRes.status === 'fulfilled' ? subRes.value.data : {};
        const qbData = qbRes.status === 'fulfilled' ? qbRes.value : {};

        const cats = catData?.categories || catData?.data || (Array.isArray(catData) ? catData : []);
        const subs =
          subData?.subcategories ||
          subData?.subCategories ||
          subData?.data ||
          (Array.isArray(subData) ? subData : []);

        setCategories(Array.isArray(cats) ? cats : []);
        setSubCategories(Array.isArray(subs) ? subs : []);
        setAllBanks(qbData?.questionBanks || []);
      } catch (err) {
        console.error('Failed to load question banks data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const getCatName = (cat) =>
    typeof cat === 'string'
      ? cat
      : cat?.nameAr || cat?.nameEn || cat?.name || cat?.title || '';
  const getCatId = (cat) => (typeof cat === 'object' ? String(cat?._id || cat?.id || '') : '');
  const getCatImage = (cat) => (typeof cat === 'object' ? cat?.image || cat?.thumbnail || '' : '');

  const filteredSubCategories = useMemo(() => {
    if (!selectedCategory) return [];
    const catName = getCatName(selectedCategory);
    const catId = getCatId(selectedCategory);

    return subCategories.filter((sub) => {
      const parentId =
        typeof sub.category === 'string'
          ? sub.category
          : String(sub.category?._id || sub.category?.id || sub.categoryId || '');
      const parentName =
        sub.category?.name || sub.category?.title || sub.categoryName || '';

      if (catId && parentId && parentId === catId) return true;
      if (catName && parentName && parentName === catName) return true;
      return !parentId && !parentName;
    });
  }, [selectedCategory, subCategories]);

  const filteredBanks = useMemo(() => {
    return allBanks.filter((item) => {
      if (selectedCategory) {
        const catName = getCatName(selectedCategory);
        if (item.category !== catName) return false;
      }
      if (selectedSubCategory && !showAllInCategory) {
        const subName = getCatName(selectedSubCategory);
        if (item.subCategory !== subName) return false;
      }
      if (fileType && !(item.files || []).some((f) => f.fileType === fileType)) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          item.title?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [allBanks, selectedCategory, selectedSubCategory, showAllInCategory, fileType, search]);

  const countForCategory = (cat) => {
    const catName = getCatName(cat);
    return allBanks.filter((b) => b.category === catName).length;
  };

  const countForSubCategory = (sub) => {
    const subName = getCatName(sub);
    const catName = getCatName(selectedCategory);
    return allBanks.filter(
      (b) => (!catName || b.category === catName) && b.subCategory === subName
    ).length;
  };

  const isShowingBanks = Boolean(selectedSubCategory || showAllInCategory);

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-700 text-white rounded-3xl p-6 sm:p-10 mb-8 shadow-lg shadow-blue-500/15">
          <div className="absolute -left-16 -top-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              مكتبة بنوك الأسئلة
            </span>
            <h1 className="text-2xl sm:text-4xl font-black mb-2">بنك الأسئلة</h1>
            <p className="text-blue-100 text-sm sm:text-base">
              اختر التصنيف الأساسي ثم التصنيف الفرعي لاستعراض ومعاينة وتحميل ملفات PDF و Word
            </p>
          </div>
        </div>

        {/* Breadcrumb */}
        {selectedCategory && (
          <div className="flex flex-wrap items-center gap-2 mb-6 bg-white px-4 py-3 rounded-2xl border border-slate-200 text-sm shadow-sm">
            <button
              onClick={() => {
                setSelectedCategory(null);
                setSelectedSubCategory(null);
                setShowAllInCategory(false);
              }}
              className="text-blue-600 hover:underline font-semibold"
            >
              التصنيفات الأساسية
            </button>
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            <button
              onClick={() => {
                setSelectedSubCategory(null);
                setShowAllInCategory(false);
              }}
              className={`font-semibold ${
                isShowingBanks ? 'text-blue-600 hover:underline' : 'text-slate-900'
              }`}
            >
              {getCatName(selectedCategory)}
            </button>
            {selectedSubCategory && (
              <>
                <ChevronLeft className="w-4 h-4 text-slate-400" />
                <span className="font-bold text-slate-900">
                  {getCatName(selectedSubCategory)}
                </span>
              </>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : !selectedCategory ? (
          /* LEVEL 1: Main Categories */
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-5 flex items-center gap-2">
              <Layers className="w-6 h-6 text-blue-600" />
              التصنيفات الأساسية
            </h2>
            {categories.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-500">
                لا توجد تصنيفات متاحة حالياً
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {categories.map((cat) => {
                  const name = getCatName(cat);
                  const count = countForCategory(cat);
                  const img = getCatImage(cat);
                  return (
                    <button
                      key={cat._id || name}
                      onClick={() => setSelectedCategory(cat)}
                      className="text-right bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-500 transition group flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {img ? (
                          <img
                            src={img}
                            alt={name}
                            className="w-14 h-14 rounded-2xl object-cover border border-slate-100 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition shrink-0">
                            <FolderOpen className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 text-lg truncate">{name}</h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {count} بنك أسئلة متاح
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-5 h-5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : !isShowingBanks ? (
          /* LEVEL 2: Subcategories */
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-6 h-6 text-indigo-600" />
                التصنيفات الفرعية — {getCatName(selectedCategory)}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowAllInCategory(true)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition"
                >
                  عرض كل بنوك القسم ({countForCategory(selectedCategory)})
                </button>
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <ArrowRight className="w-4 h-4" />
                  رجوع
                </button>
              </div>
            </div>

            {filteredSubCategories.length === 0 ? (
              <div className="text-center py-14 bg-white rounded-2xl border border-slate-200">
                <p className="text-slate-500 mb-4">لا توجد تصنيفات فرعية لهذا التصنيف</p>
                <button
                  onClick={() => setShowAllInCategory(true)}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium"
                >
                  عرض بنوك الأسئلة في {getCatName(selectedCategory)}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredSubCategories.map((sub) => {
                  const name = getCatName(sub);
                  const count = countForSubCategory(sub);
                  const img = getCatImage(sub);
                  return (
                    <button
                      key={sub._id || name}
                      onClick={() => setSelectedSubCategory(sub)}
                      className="text-right bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-500 transition group flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {img ? (
                          <img
                            src={img}
                            alt={name}
                            className="w-14 h-14 rounded-2xl object-cover border border-slate-100 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition shrink-0">
                            <BookOpen className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 text-lg truncate">{name}</h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {count} بنك أسئلة متاح
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* LEVEL 3: Question Banks */
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                بنوك الأسئلة —{' '}
                {selectedSubCategory ? getCatName(selectedSubCategory) : getCatName(selectedCategory)}
              </h2>
              <button
                onClick={() => {
                  setSelectedSubCategory(null);
                  setShowAllInCategory(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 hover:bg-slate-50 w-fit"
              >
                <ArrowRight className="w-4 h-4" />
                رجوع للتصنيفات الفرعية
              </button>
            </div>


            {filteredBanks.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">لا توجد بنوك أسئلة متاحة حالياً</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBanks.map((item) => (
                  <div
                    key={item._id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                  >
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-44 object-cover"
                      />
                    ) : (
                      <div className="w-full h-44 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                        <BookOpen className="w-14 h-14 text-blue-400" />
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                          {item.subCategory || item.category}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.price > 0 ? `${item.price} ر.س` : 'مجاني'}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-lg mb-1">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-500 line-clamp-2 mb-4">
                        {item.description || 'بنك أسئلة شامل بصيغ PDF و Word'}
                      </p>

                      <div className="space-y-2 mt-auto">
                        {(() => {
                          const userId = String(user?._id || user?.id || '');
                          const isUnlocked =
                            Number(item.price || 0) === 0 ||
                            (userId && (item.purchasedBy || []).some((id) => String(id) === userId));

                          return (
                            <>
                              {(item.files || []).map((file) => {
                                const canPreviewSample = file.isSample;
                                return (
                                  <div
                                    key={file._id}
                                    className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl text-xs"
                                  >
                                    <span className="flex items-center gap-2 truncate">
                                      <FileText
                                        className={`w-4 h-4 shrink-0 ${
                                          file.fileType === 'pdf' ? 'text-red-500' : 'text-blue-500'
                                        }`}
                                      />
                                      <span className="truncate font-medium text-slate-700">
                                        {file.title}
                                      </span>
                                      {file.isSample && !isUnlocked && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-semibold shrink-0">
                                          عينة
                                        </span>
                                      )}
                                    </span>
                                    <div className="flex items-center gap-2 shrink-0 mr-2">
                                      {isUnlocked ? (
                                        <>
                                          <button
                                            onClick={() => {
                                              setPreviewAllowDownload(true);
                                              setPreviewFile(file);
                                            }}
                                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium"
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                            معاينة
                                          </button>
                                          <a
                                            href={file.fileUrl}
                                            download
                                            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                                            title="تحميل"
                                          >
                                            <Download className="w-3.5 h-3.5" />
                                          </a>
                                        </>
                                      ) : canPreviewSample ? (
                                        <button
                                          onClick={() => {
                                            setPreviewAllowDownload(false);
                                            setPreviewFile(file);
                                          }}
                                          className="inline-flex items-center gap-1 text-amber-600 hover:text-amber-800 font-medium"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                          معاينة العينة
                                        </button>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-slate-400">
                                          <Lock className="w-3.5 h-3.5" />
                                          مقفل
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}

                              {!isUnlocked && (
                                <button
                                  onClick={() => {
                                    if (addToCart) {
                                      addToCart({
                                        _id: item._id,
                                        title: item.title,
                                        price: item.price,
                                        thumbnail: item.thumbnail,
                                        itemType: 'question_bank',
                                      });
                                      toast.success('تمت إضافة بنك الأسئلة إلى السلة');
                                    }
                                  }}
                                  className="w-full mt-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
                                >
                                  <ShoppingCart className="w-4 h-4" />
                                  أضف إلى السلة ({item.price} ر.س)
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <FilePreviewModal
        file={previewFile}
        allowDownload={previewAllowDownload}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
