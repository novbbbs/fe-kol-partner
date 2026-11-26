import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/**
 * Mengubah objek Date menjadi string 'YYYY-MM-DD'
 */
export const toIsoDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Mengubah 'YYYY-MM-DD' (atau ISO string) menjadi 'DD-MM-YYYY' untuk tampilan UI
 */
export const formatDisplayDate = (isoDate?: string | null): string => {
  if (!isoDate) return '';
  const clean = String(isoDate).split('T')[0].trim();
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  const [y, m, d] = parts;
  return `${d}-${m}-${y}`;
};

/**
 * Menormalkan berbagai format tanggal dari API ('YYYY-MM-DDTHH:mm:ss', 'DD-MM-YYYY', dll)
 * menjadi string 'YYYY-MM-DD' yang aman dibandingkan.
 */
export const normalizeIsoDate = (rawDate?: unknown): string => {
  if (!rawDate) return '';
  const clean = String(rawDate).split('T')[0].trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(clean)) {
    return clean.split('-').reverse().join('-');
  }
  return clean.slice(0, 10);
};

/**
 * Mengembalikan label rentang tanggal untuk input filter
 */
export const formatDateRangeLabel = (
  startDate: string,
  endDate: string,
  placeholder = 'DD-MM-YYYY  -  DD-MM-YYYY'
): string => {
  if (!startDate) return placeholder;
  if (endDate) return `${formatDisplayDate(startDate)}  -  ${formatDisplayDate(endDate)}`;
  return `${formatDisplayDate(startDate)}  -  Pilih tanggal akhir`;
};

/**
 * Menambah N bulan dari tanggal acuan dengan penanganan akhir bulan
 */
export const addMonthsToIsoDate = (baseDate: Date, months: number): string => {
  const d = new Date(baseDate.getTime());
  const targetMonth = d.getMonth() + months;
  d.setMonth(targetMonth);
  if (d.getMonth() !== ((targetMonth % 12) + 12) % 12) {
    d.setDate(0);
  }
  return toIsoDate(d);
};