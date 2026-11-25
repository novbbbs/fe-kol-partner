import { useState, useRef, useEffect } from 'react';
import { RotateCcw, ChevronDown, X, Check, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface FilterDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilter: (filters: { 
    startDate?: string; 
    endDate?: string; 
    status: string;
    namaKol?: string;
    typeKol?: string;
    typeCampaign?: string;
  }) => void;
  isDarkMode?: boolean;
  title?: string;
  showDateFilter?: boolean;
  statusOptions?: { label: string; value: string }[];
  showKolFilters?: boolean;
  campaignOptions?: { label: string; value: string }[];
  isReservasi?: boolean;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const formatDisplayDate = (isoDate: string) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y}`;
};

const getFormattedDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function FilterDropdown({
  isOpen,
  onClose,
  onApplyFilter,
  isDarkMode = false,
  showDateFilter = true,
  statusOptions = [
    { label: 'Semua Status', value: 'Semua' },
    { label: 'Success', value: 'Success' },
    { label: 'Pending', value: 'Pending' },
  ],
  showKolFilters = false,
  campaignOptions = [
    { label: 'Semua Type Campaign', value: '' },
    { label: 'Reguler', value: 'Reguler' },
    { label: 'Helloween', value: 'Helloween' },
  ],
  isReservasi = false,
}: FilterDropdownProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('Semua');
  
  const [namaKol, setNamaKol] = useState('');
  const [typeKol, setTypeKol] = useState('');
  const [typeCampaign, setTypeCampaign] = useState('');

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() => new Date());
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isCampaignOpen, setIsCampaignOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const campaignDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;

      if (statusDropdownRef.current && statusDropdownRef.current.contains(target)) {
        return;
      }
      if (campaignDropdownRef.current && campaignDropdownRef.current.contains(target)) {
        return;
      }

      if (dropdownRef.current && !dropdownRef.current.contains(target as Node)) {
        setIsCalendarOpen(false);
        setIsStatusOpen(false);
        setIsCampaignOpen(false);
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleReset = () => {
    setStartDate('');
    setEndDate('');
    setStatus('Semua');
    setNamaKol('');
    setTypeKol('');
    setTypeCampaign('');
    setIsCalendarOpen(false);
    setIsStatusOpen(false);
    setIsCampaignOpen(false);
    onApplyFilter({ startDate: '', endDate: '', status: 'Semua', namaKol: '', typeKol: '', typeCampaign: '' });
  };

  const handleStatusSelect = (val: string) => {
    setStatus(val);
    setIsStatusOpen(false);
    onApplyFilter({ startDate, endDate, status: val, namaKol, typeKol, typeCampaign });
  };

  const handleCampaignSelect = (val: string) => {
    setTypeCampaign(val);
    setIsCampaignOpen(false);
    onApplyFilter({ startDate, endDate, status, namaKol, typeKol, typeCampaign: val });
  };

  const handleSingleDateClick = (dayNumber: number) => {
    const clickedIso = getFormattedDate(
      new Date(viewMonth.getFullYear(), viewMonth.getMonth(), dayNumber)
    );
    setStartDate(clickedIso);
    setEndDate(clickedIso);
    setIsCalendarOpen(false);
    onApplyFilter({
      startDate: clickedIso,
      endDate: clickedIso,
      status,
      namaKol,
      typeKol,
      typeCampaign,
    });
  };

  const selectedStatusLabel = statusOptions.find(opt => opt.value === status)?.label || status;
  const selectedCampaignLabel = campaignOptions.find(opt => opt.value === typeCampaign)?.label || 'Semua Type Campaign';

  // Variabel pembantu kalender
  const calYear = viewMonth.getFullYear();
  const calMonth = viewMonth.getMonth();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const renderInlineDatePicker = (labelText: string, placeholderText: string) => (
    <div className="space-y-1.5 text-left relative">
      <label className={`block font-semibold text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
        {labelText}
      </label>

      <button
        type="button"
        onClick={() => {
          setIsCalendarOpen((prev) => !prev);
          setIsStatusOpen(false);
          setIsCampaignOpen(false);
        }}
        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs rounded-xl border transition cursor-pointer text-left ${
          isCalendarOpen
            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
            : isDarkMode
              ? 'bg-[#16171d] border-[#2e303a] hover:border-slate-600'
              : 'bg-white border-slate-200 hover:border-slate-300'
        } ${isDarkMode ? 'bg-[#16171d]' : 'bg-white'}`}
      >
        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
        <span
          className={
            startDate
              ? isDarkMode
                ? 'text-white font-medium'
                : 'text-slate-800 font-medium'
              : 'text-slate-400'
          }
        >
          {startDate ? formatDisplayDate(startDate) : placeholderText}
        </span>
      </button>

      {isCalendarOpen && (
        <div
          className={`mt-1.5 p-3 rounded-xl border shadow-lg ${
            isDarkMode
              ? 'bg-[#16171d] border-[#2e303a] text-white'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between mb-2.5">
            <button
              type="button"
              onClick={() => setViewMonth(new Date(calYear, calMonth - 1, 1))}
              className={`p-1 rounded-lg cursor-pointer ${
                isDarkMode ? 'hover:bg-[#262730]' : 'hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold">
              {MONTH_NAMES[calMonth]} {calYear}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(calYear, calMonth + 1, 1))}
              className={`p-1 rounded-lg cursor-pointer ${
                isDarkMode ? 'hover:bg-[#262730]' : 'hover:bg-slate-100'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAY_NAMES.map((d) => (
              <span key={d} className="text-[10px] font-semibold text-slate-400">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const cellIso = getFormattedDate(new Date(calYear, calMonth, dayNum));
              const isSelected = cellIso === startDate;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => handleSingleDateClick(dayNum)}
                  className={`h-7 text-[11px] rounded-lg font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white font-bold'
                      : isDarkMode
                        ? 'hover:bg-[#262730] text-slate-300'
                        : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  // TAMPILAN KONDISI TANPA TANGGAL (Compact)
  if (!showDateFilter && !showKolFilters) {
    return (
      <div
        ref={dropdownRef}
        onClick={(e) => e.stopPropagation()}
        className={`absolute right-0 top-full mt-2 w-72 rounded-2xl shadow-2xl border p-3.5 z-50 space-y-3 animate-in fade-in zoom-in-95 duration-150 text-xs text-left ${
          isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#2e303a]">
          <span className="font-bold text-slate-700 dark:text-slate-200">Filter Status</span>
          <button 
            type="button" 
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer bg-transparent border-none p-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1 text-left relative" ref={statusDropdownRef}>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 text-[11px]">
            Status
          </label>
          <div
            onClick={() => setIsStatusOpen(!isStatusOpen)}
            className={`w-full h-9 px-3 rounded-xl border flex items-center justify-between cursor-pointer transition text-xs ${
              isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <span className="font-medium truncate">{selectedStatusLabel}</span>
            <ChevronDown className={`w-4 h-4 opacity-75 transition-transform shrink-0 ${isStatusOpen ? 'rotate-180' : ''}`} />
          </div>

          {isStatusOpen && (
            <div className={`mt-1.5 rounded-2xl border p-1.5 shadow-lg space-y-1 ${
              isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
            }`}>
              {statusOptions.map((opt) => {
                const isSelected = opt.value === status;
                return (
                  <div
                    key={opt.value}
                    onClick={() => handleStatusSelect(opt.value)}
                    className={`px-3.5 py-2.5 rounded-xl flex items-center justify-between cursor-pointer transition text-xs ${
                      isSelected
                        ? 'bg-emerald-600 text-white font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-[#262833] font-medium'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0 text-white stroke-[2.5]" />}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-[#2e303a] flex items-center justify-end">
          <div
            role="button"
            tabIndex={0}
            onClick={handleReset}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleReset(); }}
            className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white font-medium flex items-center gap-1.5 cursor-pointer transition py-1 px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#16171d]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> <span>Reset</span>
          </div>
        </div>
      </div>
    );
  }

  // TAMPILAN LENGKAP
  return (
    <div
      ref={dropdownRef}
      onClick={(e) => e.stopPropagation()}
      className={`absolute right-0 top-full mt-2 w-80 sm:w-[340px] rounded-2xl shadow-xl border p-4 z-50 space-y-3.5 animate-in fade-in zoom-in-95 duration-150 text-xs text-left ${
        isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="font-bold text-slate-800 dark:text-slate-100 text-sm tracking-tight">
          {isReservasi ? 'Filter Data Reservasi' : 'Filter Data'}
        </span>
        <button 
          type="button" 
          onClick={() => {
            setIsCalendarOpen(false);
            setIsStatusOpen(false);
            setIsCampaignOpen(false);
            onClose();
          }} 
          className={`p-1 rounded-lg transition cursor-pointer ${
            isDarkMode
              ? 'text-slate-400 hover:text-white hover:bg-[#2a2b35]'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* KHUSUS RESERVASI: 1 Kalender Inline (Tanggal Kedatangan) */}
      {isReservasi && showDateFilter && renderInlineDatePicker('Tanggal Kedatangan', 'DD-MM-YYYY')}

      {/* KHUSUS RESERVASI: Type Campaign Dropdown */}
      {isReservasi && (
        <div className="space-y-1.5 text-left relative" ref={campaignDropdownRef}>
          <label className={`block font-semibold text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            Type Campaign
          </label>
          <button
            type="button"
            onClick={() => {
              setIsCampaignOpen((prev) => !prev);
              setIsCalendarOpen(false);
              setIsStatusOpen(false);
            }}
            className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition text-xs text-left ${
              isDarkMode
                ? 'bg-[#16171d] border-[#2e303a] text-white hover:border-slate-600'
                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            <span className="font-medium truncate">{selectedCampaignLabel}</span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${isCampaignOpen ? 'rotate-180' : ''}`} />
          </button>

          {isCampaignOpen && (
            <div className={`mt-1.5 rounded-2xl border p-1.5 shadow-lg space-y-1 ${
              isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
            }`}>
              {campaignOptions.map((opt) => {
                const isSelected = opt.value === typeCampaign;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleCampaignSelect(opt.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between cursor-pointer transition text-xs text-left ${
                      isSelected
                        ? 'bg-emerald-600 text-white font-semibold'
                        : isDarkMode
                          ? 'text-slate-200 hover:bg-[#262833] font-medium'
                          : 'text-slate-700 hover:bg-slate-100 font-medium'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0 text-white stroke-[2.5]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* HALAMAN LAIN: 1 Kalender Inline (Date) */}
      {!isReservasi && showDateFilter && renderInlineDatePicker('Date', 'DD-MM-YYYY')}

      {/* HALAMAN LAIN: Nama KOL & Type KOL */}
      {!isReservasi && showKolFilters && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1.5 text-left">
            <label className={`block font-semibold text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>Nama KOL</label>
            <input
              type="text"
              value={namaKol}
              onChange={(e) => {
                setNamaKol(e.target.value);
                onApplyFilter({ startDate, endDate, status, namaKol: e.target.value, typeKol });
              }}
              placeholder="Cari nama KOL..."
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none transition ${
                isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-700 placeholder-slate-400'
              }`}
            />
          </div>
          <div className="space-y-1.5 text-left">
            <label className={`block font-semibold text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>Type KOL</label>
            <input
              type="text"
              value={typeKol}
              onChange={(e) => {
                setTypeKol(e.target.value);
                onApplyFilter({ startDate, endDate, status, namaKol, typeKol: e.target.value });
              }}
              placeholder="Type KOL..."
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none transition ${
                isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-700 placeholder-slate-400'
              }`}
            />
          </div>
        </div>
      )}

      {/* Status Selector */}
      <div className="space-y-1.5 text-left relative" ref={statusDropdownRef}>
        <label className={`block font-semibold text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
          Status
        </label>
        <button
          type="button"
          onClick={() => {
            setIsStatusOpen((prev) => !prev);
            setIsCalendarOpen(false);
            setIsCampaignOpen(false);
          }}
          className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition text-xs text-left ${
            isDarkMode
              ? 'bg-[#16171d] border-[#2e303a] text-white hover:border-slate-600'
              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
          }`}
        >
          <span className="font-medium truncate">{selectedStatusLabel}</span>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${isStatusOpen ? 'rotate-180' : ''}`} />
        </button>

        {isStatusOpen && (
          <div className={`mt-1.5 rounded-2xl border p-1.5 shadow-lg space-y-1 ${
            isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            {statusOptions.map((opt) => {
              const isSelected = opt.value === status;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleStatusSelect(opt.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between cursor-pointer transition text-xs text-left ${
                    isSelected
                      ? 'bg-emerald-600 text-white font-semibold'
                      : isDarkMode
                        ? 'text-slate-200 hover:bg-[#262833] font-medium'
                        : 'text-slate-700 hover:bg-slate-100 font-medium'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 shrink-0 text-white stroke-[2.5]" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tombol Reset */}
      <div className="pt-1 flex items-center justify-end">
        <button
          type="button"
          onClick={handleReset}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
            isDarkMode
              ? 'text-slate-300 hover:text-white hover:bg-[#2a2b35]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}