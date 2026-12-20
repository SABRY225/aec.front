import React from 'react';
import { X, Download, ExternalLink, FileText } from 'lucide-react';

export default function FilePreviewModal({ file, onClose, allowDownload = true }) {
  if (!file) return null;

  const isPdf = file.fileType === 'pdf' || (file.fileUrl || '').toLowerCase().endsWith('.pdf');
  const pdfUrl = allowDownload
    ? file.fileUrl
    : `${file.fileUrl}${file.fileUrl?.includes('#') ? '&' : '#'}toolbar=0&navpanes=0`;
  const previewSrc = isPdf
    ? pdfUrl
    : `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(file.fileUrl)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 select-none"
      dir="rtl"
      onContextMenu={(e) => !allowDownload && e.preventDefault()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b bg-gray-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className={`w-5 h-5 shrink-0 ${isPdf ? 'text-red-600' : 'text-blue-600'}`} />
            <h3 className="font-semibold text-gray-800 truncate">
              {file.title || file.originalName || 'معاينة الملف'}
            </h3>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                isPdf ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
              }`}
            >
              {isPdf ? 'PDF' : 'Word'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {allowDownload ? (
              <>
                <a
                  href={file.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
                >
                  <ExternalLink className="w-4 h-4" />
                  فتح في تبويب جديد
                </a>
                <a
                  href={file.fileUrl}
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Download className="w-4 h-4" />
                  تحميل
                </a>
              </>
            ) : (
              <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                معاينة عينة فقط (التحميل غير متاح قبل الشراء)
              </span>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-gray-100 relative">
          <iframe
            src={previewSrc}
            title={file.title || 'معاينة الملف'}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
