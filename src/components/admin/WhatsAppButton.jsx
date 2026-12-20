import React from 'react';
import { FaWhatsapp } from 'react-icons/fa';

/**
 * Normalize a phone number into digits suitable for https://wa.me/<digits>.
 * Handles Saudi (05xxxxxxxx -> 9665xxxxxxxx), Egyptian (01xxxxxxxxx -> 201xxxxxxxxx),
 * and international (+ / 00 prefixed) numbers.
 */
export function buildWhatsAppUrl(phone, message = '') {
  if (!phone) return null;
  let digits = String(phone).replace(/[^\d]/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('05') && digits.length === 10) {
    digits = `966${digits.slice(1)}`;
  } else if (digits.startsWith('5') && digits.length === 9) {
    digits = `966${digits}`;
  } else if (digits.startsWith('01') && digits.length === 11) {
    digits = `20${digits.slice(1)}`;
  }

  const base = `https://wa.me/${digits}`;
  if (message && String(message).trim()) {
    return `${base}?text=${encodeURIComponent(String(message).trim())}`;
  }
  return base;
}

const WhatsAppButton = ({
  phone,
  name = '',
  message = '',
  variant = 'pill', // 'icon' | 'pill' | 'compact'
  label = 'واتساب',
  className = '',
  stopPropagation = true,
}) => {
  const defaultMsg =
    message ||
    (name
      ? `مرحباً ${name}، نتواصل معك من أكاديمية AEC.`
      : 'مرحباً، نتواصل معك من أكاديمية AEC.');
  const href = buildWhatsAppUrl(phone, defaultMsg);

  if (!href) return null;

  const handleClick = (e) => {
    if (stopPropagation) e.stopPropagation();
  };

  if (variant === 'icon') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        title={`تواصل عبر واتساب${name ? ` مع ${name}` : ''} (${phone})`}
        aria-label={`WhatsApp ${name || phone}`}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white border border-emerald-200 hover:border-emerald-600 transition-colors shrink-0 ${className}`}
      >
        <FaWhatsapp className="w-4 h-4" />
      </a>
    );
  }

  if (variant === 'compact') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        title={`تواصل عبر واتساب (${phone})`}
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 hover:border-emerald-600 text-[11px] font-bold transition-colors shrink-0 ${className}`}
      >
        <FaWhatsapp className="w-3.5 h-3.5" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      title={`تواصل عبر واتساب (${phone})`}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors shrink-0 ${className}`}
    >
      <FaWhatsapp className="w-3.5 h-3.5" />
      <span>{label}</span>
    </a>
  );
};

export default WhatsAppButton;
