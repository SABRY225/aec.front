import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  Eye,
  FileText,
  BookOpen,
  Layers,
  FolderOpen,
} from 'lucide-react';
import questionBankService from '../../services/questionBank.service';
import FilePreviewModal from '../../components/common/FilePreviewModal';

export default function QuestionBankManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith('/instructor')
    ? '/instructor/question-banks'
    : '/admin/question-banks';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [previewFile, setPreviewFile] = useState(null);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const data = await questionBankService.getMyList();
      setItems(data.questionBanks || []);
    } catch (err) {
      toast.error('فشل في تحميل بنوك الأسئلة');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف بنك الأسئلة؟')) return;
    try {
      await questionBankService.remove(id);
      toast.success('تم الحذف بنجاح');
      fetchItems();
    } catch (err) {
      toast.error('فشل في الحذف');
    }
  };

  const filtered = items.filter(
    (item) =>
      !search.trim() ||
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.toLowerCase().includes(search.toLowerCase())
  );

  const totalFiles = items.reduce((acc, item) => acc + (item.files?.length || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-blue-600 shrink-0" />
            إدارة بنوك الأسئلة
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            إنشاء وإدارة بنوك الأسئلة بصيغ PDF و Word مع المعاينة المباشرة
          </p>
        </div>
        <button
          onClick={() => navigate(`${basePath}/create`)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-sm transition w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          إضافة بنك أسئلة
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FolderOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500">إجمالي بنوك الأسئلة</p>
            <p className="text-2xl font-bold text-gray-900">{items.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500">إجمالي الملفات المرفوعة</p>
            <p className="text-2xl font-bold text-gray-900">{totalFiles}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <Search className="w-5 h-5 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالعنوان أو التصنيف..."
          className="w-full pr-11 pl-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-16 text-gray-500">جاري التحميل...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">لا توجد بنوك أسئلة حالياً</p>
          <button
            onClick={() => navigate(`${basePath}/create`)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            إنشاء أول بنك أسئلة
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
            >
              {item.thumbnail ? (
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="w-full h-44 object-cover"
                />
              ) : (
                <div className="w-full h-44 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                  <BookOpen className="w-12 h-12 text-blue-400" />
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                    {item.category}
                  </span>
                  <span className="text-xs text-gray-500 font-medium">
                    {item.files?.length || 0} ملفات
                  </span>
                </div>

                <h3 className="font-bold text-gray-900 text-lg mb-1 line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-500 line-clamp-2 mb-4">
                  {item.description || 'بدون وصف'}
                </p>

                {item.files?.length > 0 && (
                  <div className="space-y-1.5 mb-4">
                    {item.files.slice(0, 3).map((file) => (
                      <div
                        key={file._id}
                        className="flex items-center justify-between text-xs bg-gray-50 px-3 py-2 rounded-xl"
                      >
                        <span className="truncate flex items-center gap-1.5">
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${
                              file.fileType === 'pdf' ? 'text-red-500' : 'text-blue-500'
                            }`}
                          />
                          {file.title}
                        </span>
                        <button
                          onClick={() => setPreviewFile(file)}
                          className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 shrink-0 mr-2 font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          معاينة
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-3.5 border-t flex items-center justify-between">
                  <span className="font-bold text-sm text-gray-800">
                    {item.price > 0 ? `${item.price} ر.س` : 'مجاني'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => navigate(`${basePath}/${item._id}/edit`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      تعديل
                    </button>
                    <button
                      onClick={() => handleDelete(item._id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
