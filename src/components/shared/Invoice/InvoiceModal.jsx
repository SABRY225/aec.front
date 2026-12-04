import React, { useEffect } from 'react';
import { X, Printer, Download, Receipt, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../../hooks/useLanguage';
import InvoiceTemplate from './InvoiceTemplate';

/**
 * Enhanced Invoice Modal
 * نافذة عرض الفاتورة الضريبية المنبثقة مع دعم كامل للغتين العربية والإنجليزية
 */
export const InvoiceModal = ({ isOpen, onClose, invoiceData }) => {
    const { language, isRTL } = useLanguage();

    // Close on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !invoiceData) return null;

    const handlePrint = () => {
        window.print();
    };

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-slate-900/75 backdrop-blur-md animate-in fade-in duration-200"
            onClick={onClose}
        >
            {/* Modal Dialog Container */}
            <div 
                dir={isRTL ? 'rtl' : 'ltr'}
                className={`bg-slate-100 dark:bg-slate-900 rounded-3xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-all ${isRTL ? 'font-arabic' : 'font-sans'}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header Toolbar (no-print) */}
                <div className="no-print flex items-center justify-between p-4 sm:px-6 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#004C97] dark:text-blue-400 flex items-center justify-center">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                                    {isRTL ? 'إيصال الفاتورة الضريبية' : 'Tax Invoice Receipt'}
                                </h2>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                                    <CheckCircle2 size={12} />
                                    <span>{isRTL ? 'مدفوعة' : 'Paid'}</span>
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">
                                {invoiceData.invoiceNumber || invoiceData.orderNumber}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 bg-[#002D62] hover:bg-[#071942] text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                        >
                            <Printer className="w-4 h-4" />
                            <span>{isRTL ? 'طباعة الفاتورة' : 'Print Invoice'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                            title={isRTL ? 'إغلاق' : 'Close'}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Printable Content Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-6 custom-scrollbar bg-slate-100/70 dark:bg-slate-950/40">
                    <InvoiceTemplate 
                        invoiceData={invoiceData} 
                        showControls={false} 
                        onPrint={handlePrint}
                    />
                </div>
            </div>
        </div>
    );
};

export default InvoiceModal;
