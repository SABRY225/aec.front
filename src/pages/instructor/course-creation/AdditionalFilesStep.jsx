import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../hooks/useLanguage';
import { toast } from 'react-toastify';
import { useFileUpload } from '../../../hooks/useFileUpload';
import FileUpload from '../../../components/shared/FileUpload';
import { instructorService } from '../../../services/new-api';
import {
    FolderUp,
    FolderPlus,
    Folder,
    FolderOpen,
    FileText,
    FileCode,
    FileSpreadsheet,
    FileArchive,
    FileVideo,
    FileImage,
    File,
    Download,
    ExternalLink,
    Trash2,
    CheckCircle2,
    AlertCircle,
    Info,
    ArrowRight,
    ArrowLeft,
    Loader2,
    Edit3,
    Check,
    X,
    Plus,
    MoveRight,
    Layers,
    ChevronDown,
    ChevronUp
} from 'lucide-react';

const DEFAULT_SECTION_NAME = 'الملفات العامة للدورة';

const AdditionalFilesStep = ({ courseData, handleChange, courseId, onNext, activeStep }) => {
    const { t } = useTranslation();
    const { isRTL } = useLanguage();
    const { uploadFile, uploading, uploadProgress } = useFileUpload();

    const [isSaving, setIsSaving] = useState(false);
    const [editingFileIndex, setEditingFileIndex] = useState(null);
    const [editingFileName, setEditingFileName] = useState('');
    
    // Sections state
    const [customSections, setCustomSections] = useState([]);
    const [newSectionName, setNewSectionName] = useState('');
    const [isAddingSection, setIsAddingSection] = useState(false);
    const [editingSectionOriginal, setEditingSectionOriginal] = useState(null);
    const [editingSectionNewName, setEditingSectionNewName] = useState('');
    const [activeUploadSection, setActiveUploadSection] = useState(null);
    const [collapsedSections, setCollapsedSections] = useState({});

    const hasLoadedRef = useRef(false);

    const currentFiles = useMemo(() => {
        return Array.isArray(courseData?.additionalFiles) ? courseData.additionalFiles : [];
    }, [courseData?.additionalFiles]);

    // Extract all distinct section names (from files + custom created empty sections)
    const allSections = useMemo(() => {
        const set = new Set();
        // Add default section
        set.add(DEFAULT_SECTION_NAME);
        
        // Add sections from existing files
        currentFiles.forEach(f => {
            if (f.section && f.section.trim()) {
                set.add(f.section.trim());
            }
        });

        // Add custom created sections
        customSections.forEach(s => {
            if (s && s.trim()) {
                set.add(s.trim());
            }
        });

        return Array.from(set);
    }, [currentFiles, customSections]);

    // Group files by section
    const filesBySection = useMemo(() => {
        const map = {};
        allSections.forEach(sec => {
            map[sec] = [];
        });

        currentFiles.forEach((file, index) => {
            const sec = (file.section && file.section.trim()) || DEFAULT_SECTION_NAME;
            if (!map[sec]) {
                map[sec] = [];
            }
            map[sec].push({ ...file, originalIndex: index });
        });

        return map;
    }, [allSections, currentFiles]);

    // Set first section as active for upload by default
    useEffect(() => {
        if (!activeUploadSection && allSections.length > 0) {
            setActiveUploadSection(allSections[0]);
        }
    }, [allSections, activeUploadSection]);

    // Reload data from backend when step becomes active
    useEffect(() => {
        const reloadFiles = async () => {
            if (courseId && activeStep === 3) {
                try {
                    const response = await instructorService.getCourseById(courseId);
                    const filesFromBackend = Array.isArray(response.additionalFiles) 
                        ? response.additionalFiles 
                        : (response.additionalFiles ? [response.additionalFiles] : []);
                    
                    handleChange('additionalFiles', filesFromBackend);
                    hasLoadedRef.current = true;
                } catch (error) {
                    console.error('AdditionalFilesStep - Error reloading files:', error);
                }
            }
        };

        reloadFiles();
    }, [activeStep, courseId]);

    // Helper to format bytes
    const formatBytes = (bytes) => {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    // Helper to determine icon & style by file type
    const getFileMeta = (type) => {
        switch (type) {
            case 'pdf':
                return {
                    icon: FileText,
                    bg: 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50',
                    badge: 'PDF'
                };
            case 'document':
                return {
                    icon: FileText,
                    bg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900/50',
                    badge: 'Doc'
                };
            case 'presentation':
                return {
                    icon: FileSpreadsheet,
                    bg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50',
                    badge: 'PPT'
                };
            case 'archive':
                return {
                    icon: FileArchive,
                    bg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-900/50',
                    badge: 'ZIP'
                };
            case 'image':
                return {
                    icon: FileImage,
                    bg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50',
                    badge: 'Image'
                };
            case 'video':
                return {
                    icon: FileVideo,
                    bg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50',
                    badge: 'Video'
                };
            default:
                return {
                    icon: File,
                    bg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700',
                    badge: 'File'
                };
        }
    };

    // Save files helper
    const saveFilesToBackend = async (filesList) => {
        handleChange('additionalFiles', filesList);
        if (courseId) {
            try {
                setIsSaving(true);
                const response = await instructorService.updateCourseAdditionalFiles(courseId, {
                    additionalFiles: filesList
                });
                if (response?.additionalFiles) {
                    handleChange('additionalFiles', response.additionalFiles);
                }
            } catch (err) {
                console.error('Error saving additional files:', err);
                toast.error('حدث خطأ أثناء حفظ الملفات بالخادم');
            } finally {
                setIsSaving(false);
            }
        }
    };

    // Process uploaded file
    const processFileData = (fileData, targetSection) => {
        if (!fileData || typeof fileData !== 'object') return null;

        const { file, result, url: directUrl } = fileData;
        if (!file) return null;

        let url = directUrl;
        if (!url && result) {
            if (typeof result === 'string') {
                url = result;
            } else if (result && typeof result === 'object') {
                url = result.url || result.result?.url || result.result;
            }
        }

        if (!url || typeof url !== 'string' || !url.trim()) {
            toast.error(`تعذر استخراج رابط الملف "${file.name}"`);
            return null;
        }

        const trimmedUrl = url.trim();
        const fileExtension = file.name.split('.').pop().toLowerCase();
        let fileType = 'document';

        if (['pdf'].includes(fileExtension)) fileType = 'pdf';
        else if (['doc', 'docx'].includes(fileExtension)) fileType = 'document';
        else if (['ppt', 'pptx'].includes(fileExtension)) fileType = 'presentation';
        else if (['zip', 'rar', '7z'].includes(fileExtension)) fileType = 'archive';
        else if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension)) fileType = 'image';
        else if (['mp4', 'avi', 'mov', 'wmv'].includes(fileExtension)) fileType = 'video';

        return {
            url: trimmedUrl,
            name: file.name,
            type: fileType,
            size: file.size || 0,
            section: targetSection || DEFAULT_SECTION_NAME,
            uploadedAt: new Date().toISOString()
        };
    };

    // Handle Upload for a specific Section
    const handleUploadForSection = async (uploadData, sectionName) => {
        if (!uploadData) return;
        const targetSection = sectionName || activeUploadSection || DEFAULT_SECTION_NAME;

        const newItems = [];
        if (Array.isArray(uploadData)) {
            uploadData.forEach(item => {
                const processed = processFileData(item, targetSection);
                if (processed) newItems.push(processed);
            });
        } else {
            const processed = processFileData(uploadData, targetSection);
            if (processed) newItems.push(processed);
        }

        if (newItems.length > 0) {
            const updated = [...currentFiles, ...newItems];
            await saveFilesToBackend(updated);
            toast.success(`تمت إضافة ${newItems.length} ملف إلى قسم "${targetSection}" بنجاح`);
        }
    };

    // Create New Section
    const handleCreateSection = (e) => {
        if (e) e.preventDefault();
        const trimmed = newSectionName.trim();
        if (!trimmed) {
            toast.warning('يرجى كتابة اسم القسم أولاً');
            return;
        }

        if (allSections.includes(trimmed)) {
            toast.info('هذا القسم موجود بالفعل');
            setActiveUploadSection(trimmed);
            setIsAddingSection(false);
            setNewSectionName('');
            return;
        }

        setCustomSections(prev => [...prev, trimmed]);
        setActiveUploadSection(trimmed);
        setNewSectionName('');
        setIsAddingSection(false);
        toast.success(`تم إنشاء قسم جديد: "${trimmed}"`);
    };

    // Rename Section
    const handleRenameSection = async (oldName, newName) => {
        const trimmed = newName.trim();
        if (!trimmed || trimmed === oldName) {
            setEditingSectionOriginal(null);
            return;
        }

        // Update all files in this section
        const updatedFiles = currentFiles.map(file => {
            if ((file.section || DEFAULT_SECTION_NAME) === oldName) {
                return { ...file, section: trimmed };
            }
            return file;
        });

        // Update custom sections list
        setCustomSections(prev => prev.map(s => s === oldName ? trimmed : s));

        if (activeUploadSection === oldName) {
            setActiveUploadSection(trimmed);
        }

        setEditingSectionOriginal(null);
        await saveFilesToBackend(updatedFiles);
        toast.success(`تمت إعادة تسمية القسم إلى "${trimmed}"`);
    };

    // Delete Section
    const handleDeleteSection = async (sectionName) => {
        if (sectionName === DEFAULT_SECTION_NAME && allSections.length > 1) {
            toast.warning('لا يمكن حذف القسم الافتراضي');
            return;
        }

        const count = (filesBySection[sectionName] || []).length;
        if (count > 0) {
            if (!window.confirm(`القسم "${sectionName}" يحتوي على ${count} ملف. هل تريد بالتأكيد حذف القسم وجميع الملفات التابعة له؟`)) {
                return;
            }
        }

        // Remove files that belonged to this section
        const updatedFiles = currentFiles.filter(file => (file.section || DEFAULT_SECTION_NAME) !== sectionName);
        setCustomSections(prev => prev.filter(s => s !== sectionName));

        if (activeUploadSection === sectionName) {
            const remaining = allSections.filter(s => s !== sectionName);
            setActiveUploadSection(remaining[0] || DEFAULT_SECTION_NAME);
        }

        await saveFilesToBackend(updatedFiles);
        toast.success(`تم حذف قسم "${sectionName}"`);
    };

    // Move file to another section
    const handleMoveFile = async (originalIndex, targetSection) => {
        if (!currentFiles[originalIndex]) return;
        const updatedFiles = [...currentFiles];
        updatedFiles[originalIndex] = {
            ...updatedFiles[originalIndex],
            section: targetSection
        };
        await saveFilesToBackend(updatedFiles);
        toast.success(`تم نقل الملف إلى قسم "${targetSection}"`);
    };

    // Delete single file
    const handleDeleteFile = async (originalIndex) => {
        const fileToDelete = currentFiles[originalIndex];
        const updatedFiles = currentFiles.filter((_, idx) => idx !== originalIndex);
        await saveFilesToBackend(updatedFiles);
        toast.success(`تم حذف الملف "${fileToDelete?.name || ''}"`);
    };

    // Save renamed file
    const handleSaveFileName = async (originalIndex) => {
        if (!editingFileName.trim()) {
            setEditingFileIndex(null);
            return;
        }

        const updatedFiles = [...currentFiles];
        updatedFiles[originalIndex] = {
            ...updatedFiles[originalIndex],
            name: editingFileName.trim()
        };

        setEditingFileIndex(null);
        await saveFilesToBackend(updatedFiles);
        toast.success('تم تعديل اسم الملف');
    };

    // Toggle Section Collapse
    const toggleCollapse = (sec) => {
        setCollapsedSections(prev => ({
            ...prev,
            [sec]: !prev[sec]
        }));
    };

    const totalSize = currentFiles.reduce((acc, f) => acc + (f.size || 0), 0);

    return (
        <div className="space-y-8 animate-fadeIn font-arabic">
            {/* Step Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
                        <FolderUp className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <span>إدارة وتصنيف الملفات الإضافية للدورة</span>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                                بنظام الأقسام
                            </span>
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            نظم المذكرات، العروض التقديمية، الكتب، والواجبات في أقسام واضحة لسهولة وصول الطلاب إليها
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                    {isSaving && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-xl text-xs font-bold animate-pulse border border-blue-200 dark:border-blue-900">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>جاري الحفظ...</span>
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsAddingSection(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                    >
                        <Plus size={16} />
                        <span>إضافة قسم جديد</span>
                    </button>
                </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center shrink-0">
                        <Layers size={20} />
                    </div>
                    <div>
                        <span className="text-[11px] text-slate-400 font-medium block">عدد الأقسام</span>
                        <span className="text-base sm:text-lg font-black text-slate-800 dark:text-white">
                            {allSections.length} أقسام
                        </span>
                    </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                        <FileText size={20} />
                    </div>
                    <div>
                        <span className="text-[11px] text-slate-400 font-medium block">إجمالي الملفات</span>
                        <span className="text-base sm:text-lg font-black text-slate-800 dark:text-white">
                            {currentFiles.length} ملف
                        </span>
                    </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3 col-span-2 sm:col-span-1">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 flex items-center justify-center shrink-0">
                        <FolderUp size={20} />
                    </div>
                    <div>
                        <span className="text-[11px] text-slate-400 font-medium block">الحجم الإجمالي</span>
                        <span className="text-base sm:text-lg font-black text-slate-800 dark:text-white">
                            {formatBytes(totalSize)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Add New Section Modal / Input Bar */}
            {isAddingSection && (
                <form
                    onSubmit={handleCreateSection}
                    className="p-5 rounded-3xl bg-blue-50/80 dark:bg-blue-950/40 border-2 border-blue-400 dark:border-blue-800 shadow-lg space-y-3 animate-in fade-in"
                >
                    <div className="flex items-center gap-2">
                        <FolderPlus size={18} className="text-blue-600" />
                        <h4 className="font-bold text-sm text-slate-800 dark:text-white">
                            إنشاء قسم ملفات جديد للدورة
                        </h4>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <input
                            type="text"
                            value={newSectionName}
                            onChange={(e) => setNewSectionName(e.target.value)}
                            placeholder="مثال: الحقائب التدريبية، نماذج الاختبارات، المراجع الإثرائية..."
                            autoFocus
                            className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                            <button
                                type="submit"
                                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-colors"
                            >
                                حفظ وإنشاء القسم
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsAddingSection(false);
                                    setNewSectionName('');
                                }}
                                className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors"
                            >
                                إلغاء
                            </button>
                        </div>
                    </div>
                </form>
            )}

            {/* Sections Accordion & Files Container */}
            <div className="space-y-6">
                {allSections.map((sectionName) => {
                    const sectionFiles = filesBySection[sectionName] || [];
                    const isCollapsed = Boolean(collapsedSections[sectionName]);
                    const isEditingThisSection = editingSectionOriginal === sectionName;
                    const sectionSize = sectionFiles.reduce((acc, f) => acc + (f.size || 0), 0);

                    return (
                        <div
                            key={sectionName}
                            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-200"
                        >
                            {/* Section Header */}
                            <div className="p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                {/* Title / Rename */}
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                                        <Folder className="w-5 h-5 fill-blue-500/20" />
                                    </div>

                                    {isEditingThisSection ? (
                                        <div className="flex items-center gap-2 flex-1 max-w-md">
                                            <input
                                                type="text"
                                                value={editingSectionNewName}
                                                onChange={(e) => setEditingSectionNewName(e.target.value)}
                                                autoFocus
                                                className="w-full px-3 py-1.5 rounded-xl border border-blue-400 bg-white dark:bg-slate-800 text-xs sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRenameSection(sectionName, editingSectionNewName)}
                                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                                                title="حفظ الاسم"
                                            >
                                                <Check size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditingSectionOriginal(null)}
                                                className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                                                title="إلغاء"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-extrabold text-slate-900 dark:text-white text-base truncate">
                                                    {sectionName}
                                                </h3>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingSectionOriginal(sectionName);
                                                        setEditingSectionNewName(sectionName);
                                                    }}
                                                    className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
                                                    title="تعديل اسم القسم"
                                                >
                                                    <Edit3 size={13} />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                <span>{sectionFiles.length} ملفات</span>
                                                <span>•</span>
                                                <span>{formatBytes(sectionSize)}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Section Action Buttons */}
                                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => toggleCollapse(sectionName)}
                                        className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors text-xs font-bold flex items-center gap-1"
                                        title={isCollapsed ? 'توسيع القسم' : 'طي القسم'}
                                    >
                                        <span>{isCollapsed ? 'عرض المحتوى' : 'إخفاء'}</span>
                                        {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                                    </button>

                                    {/* Delete Section */}
                                    {sectionName !== DEFAULT_SECTION_NAME && (
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteSection(sectionName)}
                                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                            title="حذف هذا القسم"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Section Content Area */}
                            {!isCollapsed && (
                                <div className="p-4 sm:p-6 space-y-5">
                                    {/* Upload Dropzone Scoped for this section */}
                                    <div className="p-4 rounded-2xl bg-blue-50/40 dark:bg-slate-800/40 border-2 border-dashed border-blue-200 dark:border-slate-700 space-y-2">
                                        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                            <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                                                <FolderUp size={15} />
                                                رفع ملفات جديدة داخل قسم: <span className="underline">"{sectionName}"</span>
                                            </span>
                                            <span className="text-[11px] text-slate-400 font-normal">
                                                PDF, Word, PPT, ZIP, Video, Images (حتى 100MB)
                                            </span>
                                        </div>

                                        <FileUpload
                                            multiple={true}
                                            folder="course-materials"
                                            onUploadSuccess={(uploadData) => handleUploadForSection(uploadData, sectionName)}
                                            label={`إرفاق ملفات لقسم "${sectionName}"`}
                                            dragDropLabel="اسحب وأفلت الملفات هنا أو اضغط للاختيار من جهازك"
                                            helperText="الملفات المرفوعة ستنضم تلقائياً لهذا القسم"
                                        />
                                    </div>

                                    {/* Files in this section */}
                                    {sectionFiles.length === 0 ? (
                                        <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                                            <FolderOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                                            <p className="font-bold text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                                لا توجد ملفات مرفوعة في قسم "{sectionName}" حتى الآن
                                            </p>
                                            <p className="text-[11px] text-slate-400 mt-1">
                                                استخدم مربع الرفع أعلاه لإضافة المذكرات والملفات المخصصة لهذا القسم.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {sectionFiles.map((file) => {
                                                const meta = getFileMeta(file.type);
                                                const Icon = meta.icon;
                                                const isEditingFile = editingFileIndex === file.originalIndex;

                                                return (
                                                    <div
                                                        key={`${file.url}-${file.originalIndex}`}
                                                        className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-slate-600 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                                                    >
                                                        {/* File Info */}
                                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${meta.bg}`}>
                                                                <Icon className="w-5 h-5" />
                                                            </div>

                                                            {isEditingFile ? (
                                                                <div className="flex items-center gap-2 flex-1 max-w-md">
                                                                    <input
                                                                        type="text"
                                                                        value={editingFileName}
                                                                        onChange={(e) => setEditingFileName(e.target.value)}
                                                                        autoFocus
                                                                        className="w-full px-3 py-1.5 rounded-xl border border-blue-400 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-bold focus:outline-none"
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleSaveFileName(file.originalIndex)}
                                                                        className="p-1.5 rounded-lg bg-emerald-600 text-white"
                                                                    >
                                                                        <Check size={14} />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setEditingFileIndex(null)}
                                                                        className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600"
                                                                    >
                                                                        <X size={14} />
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <div className="min-w-0">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm truncate">
                                                                            {file.name}
                                                                        </span>
                                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${meta.bg}`}>
                                                                            {meta.badge}
                                                                        </span>
                                                                    </div>
                                                                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                                                        <span>{formatBytes(file.size)}</span>
                                                                        {file.uploadedAt && (
                                                                            <>
                                                                                <span>•</span>
                                                                                <span>{new Date(file.uploadedAt).toLocaleDateString('ar-SA')}</span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Actions: Move Section, Open, Rename, Delete */}
                                                        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                                                            {/* Move to another section */}
                                                            {allSections.length > 1 && (
                                                                <div className="flex items-center gap-1 text-xs">
                                                                    <span className="text-[10px] text-slate-400 hidden md:inline">نقل إلى:</span>
                                                                    <select
                                                                        value={sectionName}
                                                                        onChange={(e) => handleMoveFile(file.originalIndex, e.target.value)}
                                                                        className="px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs border border-slate-200 dark:border-slate-600 focus:outline-none"
                                                                    >
                                                                        {allSections.map(secOpt => (
                                                                            <option key={secOpt} value={secOpt}>
                                                                                {secOpt}
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                            )}

                                                            {/* Preview / Download */}
                                                            <a
                                                                href={file.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
                                                                title="معاينة أو تحميل الملف"
                                                            >
                                                                <ExternalLink size={16} />
                                                            </a>

                                                            {/* Rename */}
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingFileIndex(file.originalIndex);
                                                                    setEditingFileName(file.name);
                                                                }}
                                                                className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
                                                                title="تعديل اسم الملف"
                                                            >
                                                                <Edit3 size={15} />
                                                            </button>

                                                            {/* Delete */}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteFile(file.originalIndex)}
                                                                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                                                title="حذف هذا الملف"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Bottom Next Step Bar */}
            {onNext && (
                <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-end">
                    <button
                        type="button"
                        onClick={onNext}
                        className="px-8 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
                    >
                        <span>متابعة إلى خطوة النشر والمراجعة</span>
                        {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                    </button>
                </div>
            )}
        </div>
    );
};

export default AdditionalFilesStep;
