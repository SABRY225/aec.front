/**
 * Utility functions for exporting data to CSV/Excel format
 * Supports UTF-8 with BOM (\uFEFF) for perfect Arabic display in Microsoft Excel.
 */

/**
 * Escapes a cell value for CSV (handles quotes, commas, newlines).
 */
export const escapeCsvCell = (value) => {
    if (value === null || value === undefined) return '""';
    const str = String(value).replace(/"/g, '""');
    return `"${str}"`;
};

/**
 * Formats a phone number for Excel so leading zeros and '+' signs are preserved
 * without scientific notation (e.g. ="0512345678").
 */
export const formatExcelPhone = (phone) => {
    if (!phone) return '—';
    const cleaned = String(phone).trim();
    if (!cleaned) return '—';
    return `="${cleaned}"`;
};

/**
 * Formats a date string safely for Excel exports.
 */
export const formatExcelDate = (dateStr, isRTL = true) => {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return String(dateStr);
        return d.toLocaleString(isRTL ? 'ar-SA' : 'en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return String(dateStr);
    }
};

/**
 * Gets the current month range (YYYY-MM-DD for 1st day to last day of month)
 * and its Arabic / English name.
 */
export const getCurrentMonthRange = (isRTL = true) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const pad = (n) => String(n).padStart(2, '0');
    const startDate = `${year}-${pad(month + 1)}-01`;
    const endDate = `${year}-${pad(month + 1)}-${pad(lastDay.getDate())}`;

    const monthName = firstDay.toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
        month: 'long',
        year: 'numeric'
    });

    return {
        year,
        month: month + 1,
        startDate,
        endDate,
        monthName
    };
};

/**
 * Checks if a date falls within a given period filter.
 * @param {string|Date} dateStr - Target date
 * @param {string} period - 'current_month' | 'custom' | 'all'
 * @param {string} customStart - 'YYYY-MM-DD'
 * @param {string} customEnd - 'YYYY-MM-DD'
 */
export const isDateInPeriod = (dateStr, period, customStart, customEnd) => {
    if (!dateStr || period === 'all') return true;
    const targetDate = new Date(dateStr);
    if (isNaN(targetDate.getTime())) return true;

    if (period === 'current_month') {
        const now = new Date();
        return (
            targetDate.getFullYear() === now.getFullYear() &&
            targetDate.getMonth() === now.getMonth()
        );
    }

    if (period === 'custom') {
        if (customStart) {
            const start = new Date(customStart);
            start.setHours(0, 0, 0, 0);
            if (targetDate < start) return false;
        }
        if (customEnd) {
            const end = new Date(customEnd);
            end.setHours(23, 59, 59, 999);
            if (targetDate > end) return false;
        }
        return true;
    }

    return true;
};

/**
 * Creates and downloads a CSV file with UTF-8 BOM.
 * @param {string} filename - Filename without extension
 * @param {string[]} headers - Array of header titles
 * @param {Array<Array<any>>} rows - 2D array of row cells
 * @param {Array<any>} [summaryRow] - Optional summary footer row
 */
export const exportToCsvFile = (filename, headers, rows, summaryRow = null) => {
    if (!headers || !headers.length) {
        throw new Error('Headers are required for CSV export');
    }

    const lines = [
        headers.map(escapeCsvCell).join(','),
        ...rows.map(row => row.map(escapeCsvCell).join(','))
    ];

    if (summaryRow && Array.isArray(summaryRow)) {
        lines.push(summaryRow.map(escapeCsvCell).join(','));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const cleanFilename = (filename || 'export')
        .replace(/[/\\?%*:|"<>]/g, '_')
        .trim();

    link.href = url;
    link.setAttribute('download', `${cleanFilename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

