import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../hooks/useLanguage';
import { ACCREDITATION_BODIES, getAccreditationById } from '../../../data/accreditationBodies';
import {
    Printer,
    Share2,
    ShieldCheck,
    CheckCircle2,
    Clock,
    Calendar,
    ExternalLink,
    Award,
    Sparkles,
    Check,
    Copy,
    FileCheck
} from 'lucide-react';
import { toast } from 'react-toastify';

/**
 * ============================================================================
 * Luxury SVG Elements & Vector Embellishments
 * ============================================================================
 */

// Metallic Gold Gradients Definition (Shared SVG defs)
const GoldDefs = () => (
    <svg width="0" height="0" className="absolute">
        <defs>
            <linearGradient id="certGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#DFBA55" />
                <stop offset="25%" stopColor="#C59B27" />
                <stop offset="50%" stopColor="#F7E7A9" />
                <stop offset="75%" stopColor="#B38728" />
                <stop offset="100%" stopColor="#8C6615" />
            </linearGradient>
            <linearGradient id="certNavyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0B1B3D" />
                <stop offset="60%" stopColor="#071942" />
                <stop offset="100%" stopColor="#004C97" />
            </linearGradient>
            <linearGradient id="certRibbonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#C59B27" />
                <stop offset="50%" stopColor="#E5C158" />
                <stop offset="100%" stopColor="#9E731B" />
            </linearGradient>
        </defs>
    </svg>
);

// Classical Luxury Corner Ornament
const CornerOrnament = ({ position = 'top-left' }) => {
    const transforms = {
        'top-left': '',
        'top-right': 'scale(-1, 1)',
        'bottom-left': 'scale(1, -1)',
        'bottom-right': 'scale(-1, -1)'
    };

    return (
        <div 
            className={`absolute pointer-events-none z-10 w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40 ${
                position === 'top-left' ? 'top-0 left-0' :
                position === 'top-right' ? 'top-0 right-0' :
                position === 'bottom-left' ? 'bottom-0 left-0' : 'bottom-0 right-0'
            }`}
        >
            <svg 
                viewBox="0 0 120 120" 
                className="w-full h-full"
                style={{ transform: transforms[position], transformOrigin: 'center' }}
            >
                {/* Outer Bold Royal Navy Triangles */}
                <polygon points="0,0 120,0 0,120" fill="#071942" />
                <polygon points="0,0 95,0 0,95" fill="#0B2559" />
                <polygon points="0,0 72,0 0,72" fill="#004C97" />

                {/* Primary Metallic Gold Accent Bevel */}
                <line x1="0" y1="104" x2="104" y2="0" stroke="url(#certGoldGrad)" strokeWidth="3" strokeLinecap="round" />
                <line x1="0" y1="112" x2="112" y2="0" stroke="#F7E7A9" strokeWidth="1" opacity="0.8" />
                
                {/* Secondary Inset Gold Pinstripe */}
                <line x1="16" y1="84" x2="84" y2="16" stroke="url(#certGoldGrad)" strokeWidth="1.5" strokeDasharray="3 2" />

                {/* Decorative Geometric Corner Florets */}
                <g transform="translate(32,32)">
                    <circle cx="0" cy="0" r="4" fill="#D4AF37" />
                    <polygon points="0,-12 3,-3 12,0 3,3 0,12 -3,3 -12,0 -3,-3" fill="url(#certGoldGrad)" />
                    <circle cx="0" cy="0" r="1.5" fill="#071942" />
                </g>

                {/* Micro corner accent squares */}
                <rect x="74" y="6" width="4" height="4" fill="#D4AF37" transform="rotate(45 76 8)" />
                <rect x="6" y="74" width="4" height="4" fill="#D4AF37" transform="rotate(45 8 76)" />
            </svg>
        </div>
    );
};

// Elegant Calligraphic Name Flourish Divider
const NameFlourish = () => (
    <div className="flex items-center justify-center gap-2 sm:gap-3 w-full max-w-lg mx-auto my-1.5 opacity-90">
        <svg viewBox="0 0 160 16" className="w-24 sm:w-36 h-3 text-[#C59B27]">
            <path d="M160,8 C130,8 110,1 80,1 C50,1 30,8 0,8" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="152" cy="8" r="2" fill="currentColor" />
            <circle cx="138" cy="7" r="1.5" fill="currentColor" />
        </svg>

        <div className="flex items-center gap-1.5 text-[#C59B27]">
            <span className="w-1.5 h-1.5 rotate-45 bg-[#C59B27]" />
            <span className="w-2.5 h-2.5 rotate-45 border border-[#C59B27] bg-[#F7E7A9]" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[#C59B27]" />
        </div>

        <svg viewBox="0 0 160 16" className="w-24 sm:w-36 h-3 text-[#C59B27]" style={{ transform: 'scaleX(-1)' }}>
            <path d="M160,8 C130,8 110,1 80,1 C50,1 30,8 0,8" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="152" cy="8" r="2" fill="currentColor" />
            <circle cx="138" cy="7" r="1.5" fill="currentColor" />
        </svg>
    </div>
);

// High-Fidelity Official Gold Wax / Medallion Rosette Seal
const GoldenDiplomaSeal = () => (
    <div className="relative flex flex-col items-center justify-center select-none w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28">
        {/* Twin Hanging Ribbons */}
        <div className="absolute top-10 flex gap-1 pointer-events-none">
            <svg viewBox="0 0 20 45" className="w-4 sm:w-5 h-9 sm:h-11">
                <polygon points="0,0 20,0 16,40 10,34 4,40" fill="url(#certRibbonGrad)" stroke="#8C6615" strokeWidth="0.5" />
            </svg>
            <svg viewBox="0 0 20 45" className="w-4 sm:w-5 h-9 sm:h-11" style={{ transform: 'scaleX(-1)' }}>
                <polygon points="0,0 20,0 16,40 10,34 4,40" fill="url(#certRibbonGrad)" stroke="#8C6615" strokeWidth="0.5" />
            </svg>
        </div>

        {/* 32-Point Scalloped Rosette Seal */}
        <svg viewBox="0 0 100 100" className="w-full h-full relative z-10 drop-shadow-md">
            {/* Scalloped outer edge */}
            <circle cx="50" cy="50" r="46" fill="url(#certGoldGrad)" stroke="#8C6615" strokeWidth="1" />
            <circle cx="50" cy="50" r="41" fill="none" stroke="#FFFFFF" strokeWidth="0.8" strokeDasharray="1.5 1.5" opacity="0.9" />
            
            {/* Inner Ring */}
            <circle cx="50" cy="50" r="37" fill="#071942" stroke="url(#certGoldGrad)" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="32" fill="none" stroke="#D4AF37" strokeWidth="0.8" opacity="0.6" />

            {/* Arched Text Path simulation / Center Wreath & Stars */}
            <g transform="translate(50, 48)">
                {/* Central Star */}
                <polygon points="0,-10 3,-3 10,-3 4,2 6,9 0,5 -6,9 -4,2 -10,-3 -3,-3" fill="url(#certGoldGrad)" />
                
                {/* Laurel Leaves around star */}
                <path d="M-18,2 C-18,-8 -8,-16 0,-16 C8,-16 18,-8 18,2" fill="none" stroke="url(#certGoldGrad)" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M-15,10 C-20,4 -18,-4 -12,-8" fill="none" stroke="url(#certGoldGrad)" strokeWidth="1" />
                <path d="M15,10 C20,4 18,-4 12,-8" fill="none" stroke="url(#certGoldGrad)" strokeWidth="1" />
            </g>

            {/* Official seal typography */}
            <text x="50" y="70" textAnchor="middle" fill="#F7E7A9" fontSize="5.5" fontWeight="900" letterSpacing="0.8">
                AEC CERTIFIED
            </text>
            <text x="50" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="4.2" fontWeight="700" letterSpacing="0.5" opacity="0.9">
                ★ OFFICIAL SEAL ★
            </text>
        </svg>
    </div>
);

// Digitized Realistic Executive Signature in deep navy ink
const ExecutiveSignature = ({ name = 'أكاديمية AEC' }) => (
    <div className="relative flex flex-col items-center justify-center h-10 sm:h-12 w-36 sm:w-48">
        <svg viewBox="0 0 180 50" className="w-full h-full overflow-visible">
            {/* Smooth cursive bezier strokes simulating authentic ink signature */}
            <path 
                d="M15,35 C30,10 45,5 60,25 C75,45 80,15 100,20 C120,25 110,40 135,15 C150,-2 165,10 170,30" 
                fill="none" 
                stroke="#0B2559" 
                strokeWidth="2.2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                opacity="0.9"
            />
            {/* Paraph / Flourish underline */}
            <path 
                d="M25,40 Q90,48 165,32 Q140,46 45,44" 
                fill="#0B2559" 
                opacity="0.75"
            />
            {/* Little ink loop */}
            <path 
                d="M50,18 C45,10 55,8 58,16 C60,24 48,28 42,22" 
                fill="none" 
                stroke="#004C97" 
                strokeWidth="1.5" 
            />
        </svg>
    </div>
);

// Digitized Realistic Trainer Signature
const TrainerSignature = () => (
    <div className="relative flex flex-col items-center justify-center h-10 sm:h-12 w-36 sm:w-48">
        <svg viewBox="0 0 180 50" className="w-full h-full overflow-visible">
            <path 
                d="M10,28 C25,20 35,5 50,18 C65,30 75,10 90,32 C105,48 115,22 130,26 C145,30 155,18 168,24" 
                fill="none" 
                stroke="#071942" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                opacity="0.9"
            />
            <path 
                d="M20,38 C60,45 110,40 160,28" 
                fill="none" 
                stroke="#004C97" 
                strokeWidth="1.6" 
                strokeLinecap="round"
                opacity="0.8"
            />
        </svg>
    </div>
);

/**
 * ============================================================================
 * Main CertificateTemplate Component
 * ============================================================================
 */
const CertificateTemplate = ({
    certificate,
    showControls = true,
    className = ''
}) => {
    const { t } = useTranslation();
    const { isRTL, language } = useLanguage();
    const certRef = useRef(null);
    const [copied, setCopied] = useState(false);

    if (!certificate) return null;

    const {
        certificateNumber = 'AEC-2026-0000',
        studentName = 'اسم المتدرب',
        courseTitle = 'عنوان الدورة التدريبية',
        courseDurationHours = 10,
        issueDate = new Date(),
        trainerName = 'مدرب معتمد بالأكاديمية',
        ceoName = 'المدير العام لأكاديمية AEC',
        issuedLocation = 'الرياض • Riyadh',
        accreditations = ['tvtc', 'american_board', 'british_board', 'american_university', 'iao', 'certified_board'],
        hasAccreditation = true,
        licenseNotice = 'مرخصة من المؤسسة العامة للتدريب التقني والمهني • رقم الاعتماد: 212001000344',
        qrCodeImage,
        verificationUrl,
        status = 'active'
    } = certificate;

    // Dates formatting
    const formattedDateEn = new Date(issueDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });

    const formattedDateAr = new Date(issueDate).toLocaleDateString('ar-SA', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });

    // Verification Link and QR Code Fallback
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://aectraining.com.sa';
    const verifyLink = verificationUrl || `${origin}/verify-certificate/${certificateNumber}`;
    const effectiveQr = qrCodeImage || `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(verifyLink)}`;

    // Active accreditation logos from accreditationBodies.js
    const activeAccreditations = (hasAccreditation && Array.isArray(accreditations) && accreditations.length > 0)
        ? accreditations.map(id => getAccreditationById(id)).filter(Boolean)
        : ACCREDITATION_BODIES.slice(0, 6);

    const handlePrint = () => {
        window.print();
    };

    const handleShare = () => {
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(verifyLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
            toast.success(isRTL ? 'تم نسخ رابط التحقق من الشهادة بنجاح 📋' : 'Certificate link copied to clipboard 📋');
        } else {
            toast.info(verifyLink);
        }
    };

    return (
        <div className={`certificate-root-wrapper flex flex-col items-center w-full mx-auto ${className}`}>
            <GoldDefs />

            {/* Web Fonts & High-Precision Print Stylesheet */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Cinzel:wght@600;700;800;900&family=Playfair+Display:ital,wght@0,600;0,800;1,600&family=Tajawal:wght@400;500;700;900&display=swap');

                .font-cinzel {
                    font-family: 'Cinzel', Georgia, 'Times New Roman', serif;
                }
                .font-amiri {
                    font-family: 'Amiri', 'Traditional Arabic', serif;
                }
                .font-playfair {
                    font-family: 'Playfair Display', Georgia, serif;
                }
                .font-tajawal {
                    font-family: 'Tajawal', 'Cairo', sans-serif;
                }

                /* Guilloche Background Security Pattern */
                .guilloche-pattern {
                    background-image: 
                        radial-gradient(circle at center, transparent 30%, rgba(212, 175, 55, 0.035) 70%),
                        repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 15px, rgba(7, 25, 66, 0.015) 15px, rgba(7, 25, 66, 0.015) 16px);
                }

                /* ===================================================================== */
                /* HIGH PRECISION A4 LANDSCAPE PRINT STYLES                              */
                /* ===================================================================== */
                @page {
                    size: A4 landscape;
                    margin: 0mm !important;
                }

                @media print {
                    /* Reset everything on page */
                    html, body {
                        width: 297mm !important;
                        height: 210mm !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        overflow: hidden !important;
                        background: #ffffff !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }

                    body * {
                        visibility: hidden !important;
                    }

                    /* Only certificate container is visible and locked to single A4 */
                    .certificate-printable, .certificate-printable * {
                        visibility: visible !important;
                    }

                    .certificate-printable {
                        position: fixed !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 297mm !important;
                        height: 210mm !important;
                        max-width: 297mm !important;
                        max-height: 210mm !important;
                        min-width: 0 !important;
                        min-height: 0 !important;
                        box-sizing: border-box !important;
                        margin: 0 !important;
                        padding: 7mm 9mm !important;
                        border: 6mm solid #071942 !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        page-break-after: avoid !important;
                        page-break-inside: avoid !important;
                        break-inside: avoid !important;
                        overflow: hidden !important;
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: space-between !important;
                        z-index: 99999 !important;
                    }
                        z-index: 99999 !important;
                    }

                    .no-print {
                        display: none !important;
                    }
                }
            `}</style>

            {/* Top Toolbar / Action Controls (Hidden on Print) */}
            {showControls && (
                <div className="no-print flex flex-wrap items-center justify-between gap-3 w-full max-w-5xl mb-6 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shadow-sm">
                            <Award className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900 dark:text-white text-sm sm:text-base">
                                    {isRTL ? 'الشهادة المعتمدة الرسمية' : 'Official Accredited Certificate'}
                                </span>
                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                                    status === 'revoked'
                                        ? 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                                        : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                                }`}>
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>{status === 'revoked' ? (isRTL ? 'ملغية' : 'Revoked') : (isRTL ? 'معتمدة وموثقة رسمياً' : 'Verified & Authentic')}</span>
                                </span>
                            </div>
                            <span className="text-xs text-slate-500 font-mono tracking-wider">
                                {certificateNumber}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={handleShare}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold transition shadow-sm cursor-pointer"
                        >
                            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4 text-[#004C97]" />}
                            <span>{copied ? (isRTL ? 'تم النسخ!' : 'Copied!') : (isRTL ? 'مشاركة الرابط' : 'Share Link')}</span>
                        </button>

                        <a
                            href={verifyLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100/50 text-[#004C97] dark:text-blue-300 text-xs sm:text-sm font-bold transition shadow-sm"
                        >
                            <ExternalLink className="w-4 h-4" />
                            <span>{isRTL ? 'صفحة التحقق الرقمية' : 'Verify Page'}</span>
                        </a>

                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#071942] to-[#004C97] hover:from-[#0B1B3D] hover:to-[#071942] text-white text-xs sm:text-sm font-black transition shadow-md shadow-blue-900/20 hover:scale-102 active:scale-98 cursor-pointer"
                        >
                            <Printer className="w-4 h-4 text-amber-300" />
                            <span>{isRTL ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
                        </button>
                    </div>
                </div>
            )}

            {/* ===================================================================== */}
            {/* CERTIFICATE CONTAINER (A4 Landscape aspect ratio ~ 1.414 / 1)          */}
            {/* ===================================================================== */}
            <div className="w-full max-w-5xl overflow-x-auto pb-2 flex justify-center">
                <div
                    ref={certRef}
                    dir="ltr"
                    className="certificate-printable guilloche-pattern relative w-full aspect-[1.414/1] bg-gradient-to-br from-[#FFFFFF] via-[#FDFCF8] to-[#F8F5EE] text-[#071942] rounded-3xl overflow-hidden shadow-2xl border-[10px] sm:border-[12px] border-[#071942] select-none flex flex-col justify-between p-6 sm:p-10 md:p-11 min-w-[760px] sm:min-w-[860px] md:min-w-[960px]"
                    style={{
                        boxShadow: '0 25px 50px -12px rgba(7, 25, 66, 0.25), 0 0 0 1px rgba(212, 175, 55, 0.3)'
                    }}
                >
                    {/* Decorative 4-Corner Ornaments */}
                    <CornerOrnament position="top-left" />
                    <CornerOrnament position="top-right" />
                    <CornerOrnament position="bottom-left" />
                    <CornerOrnament position="bottom-right" />

                    {/* Concentric Double Gold Framing Lines */}
                    <div className="absolute inset-3 sm:inset-4 md:inset-5 border-2 border-[#D4AF37]/70 rounded-2xl pointer-events-none" />
                    <div className="absolute inset-4 sm:inset-5 md:inset-6 border border-[#071942]/20 rounded-xl pointer-events-none" />
                    <div className="absolute inset-5 sm:inset-6 md:inset-7 border border-[#D4AF37]/30 rounded-lg pointer-events-none" />

                    {/* Central Watermark: AEC Emblem Laurel in subtle opacity */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-[0.045] pointer-events-none">
                        <img 
                            src="/assets/logo.png" 
                            alt="" 
                            className="w-[340px] sm:w-[420px] md:w-[480px] max-w-lg object-contain filter grayscale contrast-200" 
                        />
                    </div>

                    {/* Top Edge Gold Emblem Notch */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-2 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent pointer-events-none" />
                    
                    {/* Bottom Edge Gold Emblem Notch */}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-2 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent pointer-events-none" />

                    {/* ================================================================= */}
                    {/* 1. TOP HEADER: ACADEMY LOGO & OFFICIAL RECOGNITION                */}
                    {/* ================================================================= */}
                    <div className="relative z-10 w-full flex items-center justify-between px-4 sm:px-8 pt-1">
                        
                        {/* Left Branding (English) */}
                        <div className="flex flex-col items-start text-left w-1/3">
                            <span className="font-cinzel text-[10px] sm:text-xs font-bold tracking-[0.18em] text-[#071942] uppercase">
                                ADVANCED EDUCATION ACADEMY
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-semibold text-slate-500 tracking-wider">
                                For Training & Consultancy • KSA
                            </span>
                        </div>

                        {/* Center Emblem / Crest */}
                        <div className="flex flex-col items-center justify-center w-1/3">
                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white p-1.5 shadow-md border-2 border-[#D4AF37]/50 flex items-center justify-center hover:scale-105 transition">
                                <img 
                                    src="/assets/logo.png" 
                                    alt="AEC Logo" 
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div className="flex items-center gap-1.5 mt-1 text-[#C59B27]">
                                <span className="w-6 h-px bg-gradient-to-r from-transparent to-[#C59B27]" />
                                <span className="text-[8px] font-bold tracking-widest uppercase text-[#071942]">AEC ACADEMY</span>
                                <span className="w-6 h-px bg-gradient-to-l from-transparent to-[#C59B27]" />
                            </div>
                        </div>

                        {/* Right Branding (Arabic) */}
                        <div className="flex flex-col items-end text-right w-1/3">
                            <span className="font-tajawal text-[11px] sm:text-xs font-extrabold text-[#071942]">
                                أكاديمية التعليم المتطور
                            </span>
                            <span className="font-tajawal text-[9px] sm:text-[10px] font-medium text-slate-500">
                                للتدريب الأهلي والاستشارات
                            </span>
                        </div>
                    </div>

                    {/* ================================================================= */}
                    {/* 2. MAIN BODY SECTION: TITLE, RECIPIENT & COURSE DETAILS           */}
                    {/* ================================================================= */}
                    <div className="relative z-10 text-center my-auto px-4 sm:px-10 flex flex-col items-center">
                        
                        {/* Certificate Title */}
                        <div className="mt-1 mb-1">
                            <h1 
                                className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-black text-[#071942] tracking-wider drop-shadow-sm"
                                style={{
                                    letterSpacing: '0.08em'
                                }}
                            >
                                Certificate
                            </h1>

                            <div className="flex items-center justify-center gap-3 mt-1">
                                <span className="w-12 sm:w-20 md:w-24 h-0.5 bg-gradient-to-r from-transparent via-[#C59B27] to-[#071942]" />
                                <span className="font-cinzel text-[11px] sm:text-xs md:text-sm font-extrabold tracking-[0.3em] text-[#004C97] uppercase px-2">
                                    OF ATTENDANCE & COMPLETION
                                </span>
                                <span className="w-12 sm:w-20 md:w-24 h-0.5 bg-gradient-to-l from-transparent via-[#C59B27] to-[#071942]" />
                            </div>
                        </div>

                        {/* Awarded Clause (Bilingual Elegance) */}
                        <div className="flex items-center justify-center gap-2 my-1 text-slate-600">
                            <span className="text-[10px] sm:text-[11px] font-tajawal font-bold text-slate-500">
                                تشهد إدارة الأكاديمية بأن
                            </span>
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27]" />
                            <span className="font-cinzel text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-slate-700 uppercase">
                                THIS CERTIFICATE IS AWARDED TO
                            </span>
                        </div>

                        {/* RECIPIENT STUDENT NAME (The Centerpiece) */}
                        <div className="relative w-full max-w-2xl my-1.5">
                            <div className="py-1 px-4">
                                <h2 
                                    className="font-amiri text-3xl sm:text-4xl md:text-5xl font-black text-[#071942] tracking-normal leading-tight drop-shadow-sm"
                                    style={{
                                        textShadow: '0 1px 2px rgba(212, 175, 55, 0.2)'
                                    }}
                                >
                                    {studentName}
                                </h2>
                                
                                {/* Elegant Tapered Gold Calligraphic Flourish */}
                                <NameFlourish />
                            </div>
                        </div>

                        {/* Course Achievement Statement */}
                        <div className="flex items-center justify-center gap-2 text-slate-600 my-1">
                            <span className="text-[10px] sm:text-xs font-tajawal font-medium text-slate-600">
                                لإتمامه/ا بنجاح واجتياز متطلبات البرنامج التدريبي
                            </span>
                            <span className="text-slate-400 font-serif">•</span>
                            <span className="text-[10px] sm:text-xs font-sans font-medium text-slate-600">
                                for successfully completing the training program
                            </span>
                        </div>

                        {/* COURSE TITLE (Framed Luxury Cartouche) */}
                        <div className="relative my-1.5 max-w-3xl w-full">
                            <div className="relative px-6 py-2 rounded-xl bg-gradient-to-r from-amber-500/0 via-amber-500/10 to-amber-500/0 border-y border-[#D4AF37]/50 flex items-center justify-center">
                                <h3 className="font-tajawal text-lg sm:text-xl md:text-2xl font-black text-[#004C97] px-4 text-center leading-relaxed">
                                    {courseTitle}
                                </h3>
                            </div>
                        </div>

                        {/* Metadata Pills: Hours & Issue Date */}
                        <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2 mt-2 text-[10.5px] sm:text-xs font-bold text-[#071942]">
                            
                            {/* Duration */}
                            <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs">
                                <Clock className="w-3.5 h-3.5 text-[#C59B27]" />
                                <span>
                                    <span className="font-tajawal font-bold">{courseDurationHours} ساعة تدريبية</span>
                                    <span className="text-slate-400 mx-1.5">|</span>
                                    <span className="font-mono text-[11px] text-slate-600">Duration: {courseDurationHours} Hours</span>
                                </span>
                            </div>

                            {/* Issue Date */}
                            <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs">
                                <Calendar className="w-3.5 h-3.5 text-[#C59B27]" />
                                <span>
                                    <span className="font-tajawal font-bold">{formattedDateAr}</span>
                                    <span className="text-slate-400 mx-1.5">|</span>
                                    <span className="font-mono text-[11px] text-slate-600">Date: {formattedDateEn}</span>
                                </span>
                            </div>

                        </div>

                        {/* TVTC License Notice Official Banner */}
                        {hasAccreditation && licenseNotice && (
                            <div className="mt-2.5 px-4 py-1 rounded-lg bg-[#071942]/5 border border-[#071942]/10 inline-flex items-center gap-2">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                <p className="text-[10px] sm:text-[11px] text-[#071942] font-tajawal font-bold">
                                    {licenseNotice}
                                </p>
                            </div>
                        )}

                        {/* ACCREDITATION BODIES LOGOS (Crisp 3D Circular Medallions) */}
                        {hasAccreditation && activeAccreditations.length > 0 && (
                            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 md:gap-6 mt-2.5 py-1">
                                {activeAccreditations.map((accred) => (
                                    <div 
                                        key={accred.id} 
                                        className="flex flex-col items-center group" 
                                        title={`${accred.nameAr} - ${accred.nameEn}`}
                                    >
                                        <div className="w-9 h-9 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-white p-1 border-2 border-[#D4AF37]/50 shadow-sm flex items-center justify-center transition-transform hover:scale-110">
                                            <img 
                                                src={accred.logo} 
                                                alt={accred.nameEn} 
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                    </div>

                    {/* ================================================================= */}
                    {/* 3. FOOTER SIGNATURES & SECURITY VERIFICATION SECTION              */}
                    {/* ================================================================= */}
                    <div className="relative z-10 w-full pt-3 border-t border-[#D4AF37]/40 mt-1 flex items-end justify-between text-xs">
                        
                        {/* Left: General Director / CEO */}
                        <div className="flex flex-col items-start text-left w-[30%]">
                            {/* Realistic Signature */}
                            <ExecutiveSignature name={ceoName} />

                            <div className="w-32 sm:w-44 h-0.5 bg-gradient-to-r from-[#071942] to-[#C59B27] mb-1" />
                            
                            <span className="font-cinzel text-[10px] sm:text-[11px] font-bold text-[#071942] uppercase tracking-wider">
                                GENERAL DIRECTOR & CEO
                            </span>
                            <span className="font-tajawal text-xs sm:text-sm font-black text-[#004C97] leading-tight">
                                {ceoName}
                            </span>
                            
                            {/* Serial Number Security Badge */}
                            <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                <span className="text-[9px] text-slate-500 font-mono tracking-wider">
                                    No: <strong className="text-[#071942]">{certificateNumber}</strong>
                                </span>
                            </div>
                        </div>

                        {/* Center: Gold Wax Seal & Security QR Code */}
                        <div className="flex items-center justify-center gap-3 sm:gap-5 w-[40%] pb-0.5">
                            
                            {/* Official 32-point Gold Seal */}
                            <div className="hidden sm:block">
                                <GoldenDiplomaSeal />
                            </div>

                            {/* Verification QR Code in security frame */}
                            <div className="flex flex-col items-center text-center">
                                <div className="p-1 sm:p-1.5 bg-white rounded-xl border-2 border-[#D4AF37]/70 shadow-sm relative group">
                                    <img 
                                        src={effectiveQr} 
                                        alt="Certificate QR Verification" 
                                        className="w-14 h-14 sm:w-16 sm:h-16 md:w-18 md:h-18 object-contain" 
                                    />
                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-xs">
                                        <Check className="w-2.5 h-2.5" />
                                    </div>
                                </div>
                                
                                <span className="font-cinzel text-[8.5px] sm:text-[9.5px] font-bold text-[#071942] mt-1 tracking-wider uppercase">
                                    Scan to verify
                                </span>
                                
                                <a 
                                    href={verifyLink}
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-[8px] sm:text-[9px] text-[#004C97] font-mono hover:underline font-semibold"
                                >
                                    aectraining.com.sa
                                </a>
                            </div>

                        </div>

                        {/* Right: Certified Lead Trainer */}
                        <div className="flex flex-col items-end text-right w-[30%]">
                            {/* Realistic Signature */}
                            <TrainerSignature />

                            <div className="w-32 sm:w-44 h-0.5 bg-gradient-to-l from-[#071942] to-[#C59B27] mb-1" />
                            
                            <span className="font-cinzel text-[10px] sm:text-[11px] font-bold text-[#071942] uppercase tracking-wider">
                                CERTIFIED INSTRUCTOR
                            </span>
                            <span className="font-tajawal text-xs sm:text-sm font-black text-[#004C97] leading-tight">
                                {trainerName}
                            </span>
                            
                            <span className="font-tajawal text-[9.5px] sm:text-[10.5px] text-slate-500 mt-1">
                                {issuedLocation} • {formattedDateEn}
                            </span>
                        </div>

                    </div>

                </div>
            </div>

        </div>
    );
};

export default CertificateTemplate;
