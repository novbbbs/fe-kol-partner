import { useState, useEffect, useMemo } from 'react';
import { FileSpreadsheet, Filter, Search, CalendarCheck, X, Ticket, Calendar } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

import ReusableTable from '@/components/ReusableTable';
import FilterDropdown from '@/components/FilterDropdown';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useReservasi } from '@/features/reservasi/hooks/useReservasi';
import { campaignService } from '@/features/campaign/services/campaign.service';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeIsoDate, toIsoDate } from '@/lib/utils';
import type { Reservasi } from '@/features/reservasi/types/reservasi.type';

interface ReservasiPageProps {
  isDarkMode?: boolean;
}

export default function ReservasiPage({ isDarkMode = false }: ReservasiPageProps) {
  const { reservasis, refetch } = useReservasi();

  const [inputValue, setInputValue] = useState('');
  const debouncedSearch = useDebounce(inputValue.trim(), 500);
  const isDebouncing = inputValue.trim() !== debouncedSearch;
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState('Semua');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [typeCampaignFilter, setTypeCampaignFilter] = useState('');

  // State untuk menampung opsi campaign dinamis dari database/API
  const [campaignOptions, setCampaignOptions] = useState<{ label: string; value: string }[]>([
    { label: 'Semua Type Campaign', value: '' },
    { label: 'Reguler', value: 'Reguler' },
  ]);

  // Fetch Campaign Dinamis
  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const response = await campaignService.getAllCampaigns();
        const rawData = Array.isArray(response) ? response : (response as any)?.data || [];

        const activeCampaigns = rawData.filter((item: any) => {
          const statusVal = item.status;
          const statusStr = String(statusVal || '').toLowerCase().trim();
          return statusVal === 1 || statusVal === '1' || statusStr === 'active' || statusStr === 'aktif';
        });

        const formatted = activeCampaigns.map((item: any) => ({
          label: item.campaign_name || item.name || item.title,
          value: item.campaign_name || item.name || item.title,
        }));

        const uniqueCampaigns = Array.from(
          new Map(
            [
              { label: 'Semua Type Campaign', value: '' },
              { label: 'Reguler', value: 'Reguler' },
              ...formatted,
            ].map((item) => [item.value.toLowerCase(), item])
          ).values()
        );

        if (uniqueCampaigns.length > 0) {
          setCampaignOptions(uniqueCampaigns);
        }
      } catch (error) {
        console.error('Gagal mengambil data campaign:', error);
        setCampaignOptions([
          { label: 'Semua Type Campaign', value: '' },
          { label: 'Reguler', value: 'Reguler' },
        ]);
      }
    };

    fetchCampaigns();
  }, []);

  useEffect(() => {
    refetch({
      search: debouncedSearch,
      status: statusFilter === 'Semua' ? undefined : statusFilter,
      start_date: startDateFilter || undefined,
      end_date: (endDateFilter || startDateFilter) || undefined,
      startDate: startDateFilter || undefined,
      endDate: (endDateFilter || startDateFilter) || undefined,
      type_kol: typeCampaignFilter || undefined,
    } as any);
  }, [debouncedSearch, statusFilter, startDateFilter, endDateFilter, typeCampaignFilter, refetch]);

  const filteredData = useMemo(() => {
    const rangeStart = startDateFilter;
    const rangeEnd = endDateFilter || startDateFilter;

    return reservasis.filter((item: Reservasi & { kode_referral?: string }) => {
      // Filter rentang tanggal kedatangan (client-side fallback)
      if (rangeStart) {
        const normalizedDate = normalizeIsoDate(item.kedatangan);

        if (!normalizedDate || normalizedDate < rangeStart || normalizedDate > rangeEnd) {
          return false;
        }
      }

      // Filter Type Campaign
      if (typeCampaignFilter) {
        const itemType = String(item.type_kol || '').toLowerCase().trim();
        if (itemType !== typeCampaignFilter.toLowerCase().trim()) {
          return false;
        }
      }

      // Filter Status
      if (statusFilter && statusFilter !== 'Semua') {
        const itemStatus = String(item.status || '').toLowerCase().trim();
        if (itemStatus !== statusFilter.toLowerCase().trim()) {
          return false;
        }
      }

      // Filter Search
      if (debouncedSearch) {
        const q = debouncedSearch.toLowerCase();
        const searchableText = [
          item.id_order,
          item.kode_booking,
          item.nama,
          item.email,
          item.kode_referral,
          item.nama_kol,
          item.type_kol,
          item.kedatangan,
          item.status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!searchableText.includes(q)) return false;
      }

      return true;
    });
  }, [reservasis, startDateFilter, endDateFilter, typeCampaignFilter, statusFilter, debouncedSearch]);

  const handleExportExcel = () => {
    try {
      if (filteredData.length === 0) {
        toast.error('Gagal Export!', { description: 'Tidak ada data reservasi yang tersedia untuk diexport.' });
        return;
      }

      const worksheetData = filteredData.map((item: Reservasi & { kode_referral?: string }, index: number) => ({
        No: index + 1,
        'ID Order': item.id_order || '-',
        'Kode Booking': item.kode_booking || '-',
        Nama: item.nama || '-',
        Email: item.email || '-',
        'Kode Referral': item.kode_referral || '-',
        'Nama KOL': item.nama_kol || '-',
        'Type Campaign': item.type_kol || '-',
        'Total Bayar': Number(item.total_bayar || 0),
        Qty: Number(item.qty || 0),
        Kedatangan: normalizeIsoDate(item.kedatangan) || item.kedatangan || '-',
        Status: item.status || '-',
      }));

      const worksheet = XLSX.utils.json_to_sheet(worksheetData);

      // Atur lebar setiap kolom secara otomatis berdasarkan header & isi terpanjang
      if (worksheetData.length > 0) {
        const columnKeys = Object.keys(worksheetData[0]);
        worksheet['!cols'] = columnKeys.map((key) => {
          const maxContentLength = worksheetData.reduce((maxLen, row) => {
            const val = row[key as keyof typeof row] !== null && row[key as keyof typeof row] !== undefined
              ? String(row[key as keyof typeof row])
              : '';
            return Math.max(maxLen, val.length);
          }, key.length);

          return { wch: maxContentLength + 4 };
        });
      }

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Reservasi');
      XLSX.writeFile(workbook, `Data_Reservasi_${toIsoDate(new Date())}.xlsx`);
      toast.success('Berhasil!', { description: 'File Excel reservasi berhasil didownload.' });
    } catch (error) {
      toast.error('Gagal!', { description: 'Terjadi kesalahan saat mengeksport data.' });
    }
  };

  const renderStatusBadge = (rawStatus: unknown) => {
    const st = String(rawStatus || '').toLowerCase().trim();
    const isSuccess = st === 'success' || st === '1' || st === 'active';
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
          isSuccess
            ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800'
            : 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${isSuccess ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        {String(rawStatus || '-')}
      </span>
    );
  };

  const columns = [
    { accessorKey: 'id', header: () => <div className="text-center">ID</div>, cell: ({ row }: any) => <div className="text-center font-normal text-slate-700 dark:text-slate-300">{row.index + 1}</div>, label: 'ID' },
    { accessorKey: 'id_order', header: () => <div className="text-center">ID Order</div>, cell: ({ row }: any) => <div className="text-center font-mono text-xs font-semibold text-slate-800 dark:text-white">{row.original.id_order}</div>, label: 'ID Order' },
    { accessorKey: 'kode_booking', header: () => <div className="text-center">Kode Booking</div>, cell: ({ row }: any) => <div className="text-center"><span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-1 rounded border border-emerald-200 dark:border-emerald-900">{row.original.kode_booking}</span></div>, label: 'Kode Booking' },
    { accessorKey: 'nama', header: () => <div className="text-left -ml-2">Nama</div>, cell: ({ row }: any) => <div className="text-left -ml-2 font-medium text-slate-800 dark:text-white">{row.original.nama}</div>, label: 'Nama' },
    { accessorKey: 'email', header: () => <div className="text-left -ml-2">Email</div>, cell: ({ row }: any) => <div className="text-left -ml-2 text-slate-600 dark:text-slate-400">{row.original.email}</div>, label: 'Email' },
    {
      accessorKey: 'kode_referral',
      header: () => <div className="text-center">Kode Referral</div>,
      cell: ({ row }: any) => (
        <div className="text-center">
          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-1 rounded border border-emerald-200 dark:border-emerald-900">
            {row.original.kode_referral || '-'}
          </span>
        </div>
      ),
      label: 'Kode Referral',
    },
    { accessorKey: 'nama_kol', header: () => <div className="text-left -ml-2">Nama KOL</div>, cell: ({ row }: any) => <div className="text-left -ml-2 font-medium text-slate-700 dark:text-slate-300">{row.original.nama_kol}</div>, label: 'Nama KOL' },
    { accessorKey: 'type_kol', header: () => <div className="text-center">Type Campaign</div>, cell: ({ row }: any) => <div className="text-center"><Badge variant="outline" className="text-[11px]">{row.original.type_kol}</Badge></div>, label: 'Type Campaign' },
    { accessorKey: 'total_bayar', header: () => <div className="text-right">Total Bayar</div>, cell: ({ row }: any) => <div className="text-right font-mono text-slate-800 dark:text-white">Rp {Number(row.original.total_bayar || 0).toLocaleString('id-ID')}</div>, label: 'Total Bayar' },
    { accessorKey: 'qty', header: () => <div className="text-center">Qty</div>, cell: ({ row }: any) => <div className="text-center font-semibold">{row.original.qty}</div>, label: 'Qty' },
    { accessorKey: 'kedatangan', header: () => <div className="text-center">Kedatangan</div>, cell: ({ row }: any) => <div className="text-center font-mono text-xs">{row.original.kedatangan}</div>, label: 'Kedatangan' },
    {
      accessorKey: 'status',
      header: () => <div className="text-center">Status</div>,
      cell: ({ row }: any) => <div className="flex items-center justify-center">{renderStatusBadge(row.original.status)}</div>,
      label: 'Status',
    },
  ];

  const isAnyFilterActive =
    (statusFilter && statusFilter !== 'Semua') ||
    Boolean(startDateFilter) ||
    Boolean(endDateFilter) ||
    Boolean(typeCampaignFilter);

  return (
    <div className="space-y-6 pb-24 md:pb-6 relative z-10 overflow-visible text-sm">
      <div className={`w-full rounded-t-2xl shadow-sm border overflow-visible transition-colors duration-300 ${isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
        
        <PageHeader
          icon={<CalendarCheck className="w-5 h-5" />}
          title="Data Reservasi"
          isDarkMode={isDarkMode}
          className="overflow-visible"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 overflow-visible">
            <div className="relative w-full sm:w-72 overflow-visible">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <Search className={`w-4 h-4 transition-colors ${isDebouncing ? 'text-emerald-500 animate-pulse' : ''}`} />
              </span>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Cari booking/nama..."
                className={`w-full py-2.5 pl-10 ${inputValue ? 'pr-20' : 'pr-12'} text-sm rounded-full border outline-none transition ${
                  isDarkMode
                    ? 'bg-[#16171d] border-[#2e303a] text-white placeholder-slate-500 focus:border-emerald-500'
                    : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400 shadow-2xs focus:border-emerald-500'
                }`}
              />

              {inputValue && (
                <button
                  type="button"
                  onClick={() => setInputValue('')}
                  title="Hapus pencarian"
                  className="absolute right-11 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                title="Filter Lanjutan"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white shadow-sm cursor-pointer hover:bg-emerald-700 transition"
              >
                <Filter className="w-4 h-4" />
              </button>

              {/* Indikator titik merah saat ada filter aktif */}
              {isAnyFilterActive && (
                <span className="absolute top-1 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-[#16171d] pointer-events-none z-20" />
              )}

              <FilterDropdown
                isOpen={isFilterOpen}
                onClose={() => setIsFilterOpen(false)}
                onApplyFilter={(filters) => {
                  setStatusFilter(filters.status);
                  setStartDateFilter(filters.startDate || '');
                  setEndDateFilter(filters.endDate || '');
                  setTypeCampaignFilter(filters.typeCampaign || '');
                }}
                isDarkMode={isDarkMode}
                showDateFilter={true}
                showKolFilters={true}
                isReservasi={true}
                campaignOptions={campaignOptions}
                statusOptions={[
                  { label: 'Semua Status', value: 'Semua' },
                  { label: 'Success', value: 'Success' },
                  { label: 'Pending', value: 'Pending' },
                ]}
              />
            </div>

            <Button
              type="button"
              onClick={handleExportExcel}
              className="hidden md:flex shrink-0 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm h-10 px-4 shadow-sm cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1.5" />
              <span>Export</span>
            </Button>
          </div>
        </PageHeader>

        <div className="w-full overflow-x-auto">
          <ReusableTable
            data={filteredData}
            columns={columns}
            isDarkMode={isDarkMode}
            renderCardMobile={(item: Reservasi & { kode_referral?: string }, absoluteIndex: number) => (
              <div key={item.id_order || item.kode_booking || absoluteIndex} className="block md:hidden mb-3">
                <Card
                  className={`overflow-hidden rounded-2xl border shadow-sm ${
                    isDarkMode
                      ? 'bg-[#16171d] border-[#2e303a] text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {/* Header Card: Nama & Booking + Status */}
                  <div className="p-3.5 pb-3 flex items-center justify-between border-b border-slate-100 dark:border-[#2e303a]">
                    <div className="text-left min-w-0 pr-2">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {item.nama || '-'}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                        Order: {item.id_order || '-'} • {item.kode_booking || '-'}
                      </p>
                    </div>

                    <div className="shrink-0">{renderStatusBadge(item.status)}</div>
                  </div>

                  <CardContent className="p-3 space-y-3 text-xs">
                    {/* Highlight Kode Referral & Total Bayar */}
                    <div
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                        isDarkMode
                          ? 'bg-[#1f2028] border-[#2e303a]'
                          : 'bg-slate-50/80 border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Ticket className="w-4 h-4" />
                        </div>
                        <div className="text-left min-w-0">
                          <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">
                            KODE REFERRAL
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 block truncate">
                            {item.kode_referral || '-'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">
                          TOTAL BAYAR
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-800 dark:text-white block">
                          Rp {Number(item.total_bayar || 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>

                    {/* Detail KOL, Campaign, Qty & Kedatangan */}
                    <div className="grid grid-cols-2 gap-2.5 pt-0.5 text-xs text-left">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                          Nama KOL
                        </span>
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate block mt-0.5">
                          {item.nama_kol || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                          Type Campaign
                        </span>
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate block mt-0.5">
                          {item.type_kol || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                          Email
                        </span>
                        <span className="text-slate-600 dark:text-slate-300 truncate block mt-0.5">
                          {item.email || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                          Qty Tiket
                        </span>
                        <span className="font-bold text-slate-700 dark:text-slate-200 block mt-0.5">
                          {item.qty ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-slate-100 dark:border-[#2e303a] flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Kedatangan:</span>
                        <strong className="font-mono text-slate-800 dark:text-white">
                          {item.kedatangan || '-'}
                        </strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          />
        </div>
      </div>

      {/* Floating Action Button Export (Mobile) */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 md:hidden pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleExportExcel();
          }}
          title="Export Reservasi"
          className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg active:scale-95 transition cursor-pointer hover:bg-blue-700"
        >
          <FileSpreadsheet className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}