import { useState, useRef, useEffect } from 'react';
import { RotateCcw, ChevronDown, X, Check, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  MONTH_NAMES,
  DAY_NAMES,
  toIsoDate,
  formatDateRangeLabel,
} from '@/lib/utils';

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
  defaultStatus?: string;
  showKolFilters?: boolean;
  campaignOptions?: { label: string; value: string }[];
  isReservasi?: boolean;
}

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
  defaultStatus = 'Semua',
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
  const [hoverDate, setHoverDate] = useState('');
  const [status, setStatus] = useState(defaultStatus);
  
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

      if (statusDropdownRef.current?.contains(target)) return;
      if (campaignDropdownRef.current?.contains(target)) return;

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
    setHoverDate('');
    setStatus(defaultStatus);
    setNamaKol('');
    setTypeKol('');
    setTypeCampaign('');
    setIsCalendarOpen(false);
    setIsStatusOpen(false);
    setIsCampaignOpen(false);
    onApplyFilter({
      startDate: '',
      endDate: '',
      status: defaultStatus,
      namaKol: '',
      typeKol: '',
      typeCampaign: '',
    });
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

  const handleRangeDateClick = (dayNumber: number) => {
    const clickedIso = toIsoDate(
      new Date(viewMonth.getFullYear(), viewMonth.getMonth(), dayNumber)
    );

    if (!startDate || (startDate && endDate)) {
      setStartDate(clickedIso);
      setEndDate('');
      setHoverDate('');
      onApplyFilter({
        startDate: clickedIso,
        endDate: clickedIso,
        status,
        namaKol,
        typeKol,
        typeCampaign,
      });
      return;
    }

    const finalStart = clickedIso < startDate ? clickedIso : startDate;
    const finalEnd = clickedIso < startDate ? startDate : clickedIso;

    setStartDate(finalStart);
    setEndDate(finalEnd);
    setHoverDate('');
    setIsCalendarOpen(false);
    onApplyFilter({
      startDate: finalStart,
      endDate: finalEnd,
      status,
      namaKol,
      typeKol,
      typeCampaign,
    });
  };

  const handleClearDateRange = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStartDate('');
    setEndDate('');
    setHoverDate('');
    onApplyFilter({
      startDate: '',
      endDate: '',
      status,
      namaKol,
      typeKol,
      typeCampaign,
    });
  };

  const selectedStatusLabel = statusOptions.find(opt => opt.value === status)?.label || status;
  const selectedCampaignLabel = campaignOptions.find(opt => opt.value === typeCampaign)?.label || 'Semua Type Campaign';

  const calYear = viewMonth.getFullYear();
  const calMonth = viewMonth.getMonth();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const effectiveEnd = endDate || hoverDate;
  const previewStart =
    startDate && effectiveEnd && effectiveEnd < startDate ? effectiveEnd : startDate;
  const previewEnd =
    startDate && effectiveEnd && effectiveEnd < startDate ? startDate : effectiveEnd;

  const isHorizontalKolFilter = !isReservasi && !showKolFilters && showDateFilter;
  const isWideTwoColumn = isHorizontalKolFilter || isReservasi;

  const renderInlineDatePicker = (labelText: string, floatingPopup = false) => (
    <div className="space-y-1.5 text-left relative">
      <div className="flex items-center justify-between gap-2">
        <label className={`block font-semibold text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
          {labelText}
        </label>
        {startDate && !endDate && (
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 truncate">
            Pilih tgl kedua
          </span>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setIsCalendarOpen((prev) => !prev);
            setIsStatusOpen(false);
            setIsCampaignOpen(false);
          }}
          className={`w-full flex items-center gap-2 px-3 py-2.5 ${startDate ? 'pr-8' : ''} text-xs rounded-xl border transition cursor-pointer text-left ${
            isCalendarOpen
              ? 'border-emerald-500 ring-2 ring-emerald-500/20'
              : isDarkMode
                ? 'bg-[#16171d] border-[#2e303a] hover:border-slate-600'
                : 'bg-white border-slate-200 hover:border-slate-300'
          } ${isDarkMode ? 'bg-[#16171d]' : 'bg-white'}`}
        >
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <span
            className={`truncate ${
              startDate
                ? isDarkMode
                  ? 'text-white font-medium'
                  : 'text-slate-800 font-medium'
                : 'text-slate-400'
            }`}
          >
            {formatDateRangeLabel(startDate, endDate)}
          </span>
        </button>

        {startDate && (
          <button
            type="button"
            onClick={handleClearDateRange}
            title="Hapus rentang tanggal"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isCalendarOpen && (
        <div
          className={`${floatingPopup ? 'sm:absolute sm:left-0 sm:top-full sm:w-72 sm:z-50' : ''} mt-1.5 p-3 rounded-xl border shadow-xl ${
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

          <div
            className="grid grid-cols-7 gap-1 text-center"
            onMouseLeave={() => setHoverDate('')}
          >
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const cellIso = toIsoDate(new Date(calYear, calMonth, dayNum));
              const isEndpoint =
                cellIso === previewStart ||
                (Boolean(previewEnd) && cellIso === previewEnd);
              const isInRange =
                Boolean(previewStart) &&
                Boolean(previewEnd) &&
                cellIso > previewStart &&
                cellIso < previewEnd;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onMouseEnter={() => {
                    if (startDate && !endDate) setHoverDate(cellIso);
                  }}
                  onClick={() => handleRangeDateClick(dayNum)}
                  className={`h-7 text-[11px] rounded-lg font-medium transition cursor-pointer ${
                    isEndpoint
                      ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                      : isInRange
                        ? isDarkMode
                          ? 'bg-emerald-950/70 text-emerald-300 font-semibold'
                          : 'bg-emerald-50 text-emerald-700 font-semibold'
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

  const renderCampaignSelector = (floatingPopup = false) => (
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
        <div
          className={`${floatingPopup ? 'sm:absolute sm:right-0 sm:top-full sm:w-full sm:z-50' : ''} mt-1.5 rounded-2xl border p-1.5 shadow-xl space-y-1 ${
            isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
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
  );

  const renderStatusSelector = (floatingPopup = false) => (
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
        <div
          className={`${floatingPopup ? 'sm:absolute sm:left-0 sm:top-full sm:w-full sm:z-50' : ''} mt-1.5 rounded-2xl border p-1.5 shadow-xl space-y-1 ${
            isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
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
      className={`absolute right-0 top-full mt-2 ${
        isWideTwoColumn ? 'w-80 sm:w-[500px]' : 'w-80 sm:w-[340px]'
      } rounded-2xl shadow-xl border p-4 z-50 space-y-3.5 animate-in fade-in zoom-in-95 duration-150 text-xs text-left ${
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

      {/* KHUSUS KOL: Date Range & Status berjejer kiri-kanan */}
      {isHorizontalKolFilter ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <div>
            {renderInlineDatePicker('Date Range', true)}
          </div>
          <div>
            {renderStatusSelector(true)}
          </div>
        </div>
      ) : isReservasi ? (
        /* KHUSUS RESERVASI: Baris 1 (Tanggal Kedatangan & Type Campaign), Baris 2 (Status di bawahnya) */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          {showDateFilter && (
            <div>
              {renderInlineDatePicker('Tanggal Kedatangan', true)}
            </div>
          )}
          <div>
            {renderCampaignSelector(true)}
          </div>
          <div>
            {renderStatusSelector(true)}
          </div>
        </div>
      ) : (
        <>
          {/* HALAMAN LAIN: Kalender Range (Date Range) */}
          {showDateFilter && renderInlineDatePicker('Date Range')}

          {/* HALAMAN LAIN: Nama KOL & Type KOL */}
          {showKolFilters && (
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
          {renderStatusSelector(false)}
        </>
      )}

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