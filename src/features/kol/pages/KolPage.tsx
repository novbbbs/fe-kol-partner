import { useState, useMemo, useEffect, useRef } from 'react';
import { Plus, FileSpreadsheet, Filter, Search, Edit2, Ticket, RefreshCw, Calendar, Eye, X, RotateCcw, ChevronLeft, ChevronRight, ChevronDown, Check } from 'lucide-react';
import { PiUsers } from 'react-icons/pi';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

import ReusableTable from '../../../components/ReusableTable';
import { PageHeader } from '../../../components/ui/PageHeader'; 
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'; 
import { kolService } from '../services/kol.service';
import { campaignService } from '../../campaign/services/campaign.service';
import { 
  Card, 
  CardContent, 
  CardFooter 
} from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../../../components/ui/dropdown-menu';
import { useKol } from '../hooks/useKol';
import { useDebounce } from '../../../hooks/useDebounce';
import type { Kol } from '../types/kol.type';

// Import komponen modal terpisah
import KolCreateModal from '../components/KolCreateModal';
import KolEditModal from '../components/KolEditModal';

interface KolPageProps {
  isDarkMode?: boolean;
  isModalOpen?: boolean;                     
  setIsModalOpen?: (open: boolean) => void;  
  onOpenDetailModal?: (username: string) => void;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const STATUS_OPTIONS = [
  { label: 'Semua Status', value: 'Semua' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Non Active', value: 'NON-ACTIVE' },
];

const formatDisplayDate = (isoDate: string) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y}`;
};

export default function KolPage({ 
  isDarkMode = false, 
  isModalOpen: externalIsModalOpen, 
  setIsModalOpen: externalSetIsModalOpen,
  onOpenDetailModal 
}: KolPageProps) {
  const { kols, refetch } = useKol();

  const [inputValue, setInputValue] = useState('');
  const debouncedSearch = useDebounce(inputValue.trim(), 500);
  const isDebouncing = inputValue.trim() !== debouncedSearch;
  
  const [internalIsModalOpen, setInternalIsModalOpen] = useState(false);
  const isModalOpen = externalIsModalOpen !== undefined ? externalIsModalOpen : internalIsModalOpen;
  const setIsModalOpen = externalSetIsModalOpen || setInternalIsModalOpen;

  // Filter State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() => new Date());
  const filterDropdownRef = useRef<HTMLDivElement | null>(null);

  const [regenerateItem, setRegenerateItem] = useState<Kol | null>(null);

  const [pendingFormData, setPendingFormData] = useState<Record<string, any> | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportConfirmOpen, setIsExportConfirmOpen] = useState(false); 

  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({
    referral_code: true,
    name: true,
    username: true,
    whatsapp: true,
    city_name: true,
    province_name: true,
    type: true,
    campaign_start_date: true,
    campaign_end_date: true,
    status: true,
  });

  const [provinceOptions, setProvinceOptions] = useState<{ label: string; value: string | number }[]>([
    { label: 'Memuat provinsi...', value: '' }
  ]);
  const [cityOptions, setCityOptions] = useState<{ label: string; value: string }[]>([
    { label: 'Pilih Provinsi terlebih dahulu', value: '' }
  ]);
  const [campaignOptions, setCampaignOptions] = useState<{ label: string; value: string }[]>([
    { label: 'Memuat tipe campaign...', value: '' }
  ]);

  const [selectedKolToEdit, setSelectedKolToEdit] = useState<Kol | null>(null);
  const [rawProvincesData, setRawProvincesData] = useState<any[]>([]);
  const [, setSelectedProvinceName] = useState('');

  const getFormattedDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Tutup popover filter saat klik di luar
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isFilterOpen &&
        filterDropdownRef.current &&
        !filterDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCalendarOpen(false);
        setIsStatusDropdownOpen(false);
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFilterOpen]);

  const handleSingleDateClick = (dayNumber: number) => {
    const clickedIso = getFormattedDate(
      new Date(viewMonth.getFullYear(), viewMonth.getMonth(), dayNumber)
    );
    setDateFilter(clickedIso);
    setIsCalendarOpen(false);
  };

  const handleResetFilters = () => {
    setStatusFilter('ACTIVE');
    setDateFilter('');
    setIsCalendarOpen(false);
    setIsStatusDropdownOpen(false);
  };

  const defaultStartDate = useMemo(() => getFormattedDate(new Date()), []);
  const defaultEndDate = useMemo(() => {
    const d = new Date();
    const targetMonth = d.getMonth() + 1;
    d.setMonth(targetMonth);
    if (d.getMonth() !== targetMonth % 12) {
      d.setDate(0); 
    }
    return getFormattedDate(d);
  }, []);

  const isKolActive = (rawStatus: unknown) => {
    return (
      rawStatus === 1 ||
      rawStatus === '1' ||
      rawStatus === true ||
      String(rawStatus || '').toLowerCase().trim() === 'active' ||
      String(rawStatus || '').toLowerCase().trim() === 'aktif'
    );
  };

  // Fetch Provinsi
  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const axios = (await import('axios')).default;
        const response = await axios.get('https://serviceevent.salokapark.app/api/get-provinces');
        const rawData = response.data?.data || [];
        setRawProvincesData(rawData);
        const formattedProv = rawData.map((item: any) => ({ label: item.name, value: item.name }));
        if (formattedProv.length > 0) {
          setProvinceOptions([{ label: 'Pilih Provinsi', value: '' }, ...formattedProv]);
        }
      } catch (error) {
        console.error('Gagal mengambil data provinsi:', error);
        setProvinceOptions([{ label: 'Pilih Provinsi', value: '' }]);
      }
    };
    fetchProvinces();
  }, []);

  // Fetch Kota Berdasarkan Provinsi
  const fetchCitiesByProvinceName = async (provinceName: string) => {
    try {
      if (!provinceName) {
        setCityOptions([{ label: 'Pilih Provinsi terlebih dahulu', value: '' }]);
        return;
      }
      const axios = (await import('axios')).default;
      let provs = rawProvincesData;
      if (provs.length === 0) {
        const res = await axios.get('https://serviceevent.salokapark.app/api/get-provinces');
        provs = res.data?.data || [];
        setRawProvincesData(provs);
      }
      const matched = provs.find((p: any) => String(p.name).trim().toLowerCase() === String(provinceName).trim().toLowerCase());
      if (!matched) {
        setCityOptions([{ label: 'Pilih Kota/Kabupaten', value: '' }]);
        return;
      }
      const regRes = await axios.get(`https://serviceevent.salokapark.app/api/get-regencies?province_id=${matched.id}`);
      const rawReg = regRes.data?.data || [];
      const formattedCities = rawReg.map((reg: any) => ({ label: reg.name || reg.reg_name, value: reg.name || reg.reg_name }));
      setCityOptions(formattedCities.length > 0 ? [{ label: 'Pilih Kota Asal', value: '' }, ...formattedCities] : [{ label: 'Tidak ada kota tersedia', value: '' }]);
    } catch (error) {
      console.error('Gagal mengambil data kota:', error);
      setCityOptions([{ label: 'Gagal memuat kota', value: '' }]);
    }
  };

  // Fetch Campaign Options
  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const response = await campaignService.getAllCampaigns();
        const rawData = Array.isArray(response) ? response : (response as any)?.data || [];
        const activeCampaigns = rawData.filter((item: any) => {
          const statusStr = String(item.status || '').toLowerCase().trim();
          return item.status === 1 || item.status === '1' || statusStr === 'active' || statusStr === 'aktif';
        });
        const formatted = activeCampaigns.map((item: any) => ({
          label: item.campaign_name || item.name || item.title,
          value: item.campaign_name || item.name || item.title,
        }));
        const uniqueCampaigns = Array.from(new Map([{ label: 'Reguler', value: 'Reguler' }, ...formatted].map(item => [item.value.toLowerCase(), item])).values());
        if (uniqueCampaigns.length > 0) setCampaignOptions(uniqueCampaigns);
      } catch (error) {
        console.error('Gagal mengambil data campaign:', error);
        setCampaignOptions([{ label: 'Reguler', value: 'Reguler' }]);
      }
    };
    fetchCampaigns();
  }, []);

  useEffect(() => {
    refetch({ search: debouncedSearch, status: statusFilter });
  }, [debouncedSearch, statusFilter, refetch]);

  // Filter tanggal & pencarian client-side fallback
  const filteredData = useMemo(() => {
    return kols.filter((item) => {
      if (dateFilter) {
        const start = item.campaign_start_date ? String(item.campaign_start_date).split('T')[0] : '';
        const end = item.campaign_end_date ? String(item.campaign_end_date).split('T')[0] : '';
        const matchDate =
          start && end
            ? dateFilter >= start && dateFilter <= end
            : start
              ? dateFilter === start
              : end
                ? dateFilter === end
                : false;
        if (!matchDate) return false;
      }

      if (debouncedSearch) {
        const q = debouncedSearch.toLowerCase();
        const searchableText = [
          item.name,
          item.nama_kol,
          item.username,
          item.referral_code,
          item.kode_referral,
          item.whatsapp,
          item.city_name,
          item.kota_asal,
          item.province_name,
          item.provinsi,
          item.type,
          item.tipe_kol,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(q)) return false;
      }

      return true;
    });
  }, [kols, dateFilter, debouncedSearch]);

  const handleOpenRegenerateModal = (item: Kol) => {
    setSelectedKolToEdit(null);
    setIsModalOpen(false);
    const prov = item.province_name || item.provinsi;
    if (prov) {
      fetchCitiesByProvinceName(prov);
    }
    setRegenerateItem(item);
  };

  const handleExecuteRegenerate = async (formData: Record<string, any>) => {
    if (!regenerateItem) return;
    const targetId = regenerateItem.id || regenerateItem.uid;

    try {
      await kolService.updateKol(targetId as string | number, { status: 0 });

      const formatDate = (val: any) => val ? (String(val).includes('T') ? String(val).split('T')[0] : String(val).slice(0, 10)) : undefined;

      const rawType = formData.type || formData.tipe_kol || regenerateItem.type || regenerateItem.tipe_kol || 'Reguler';
      const resolvedType = typeof rawType === 'object' && rawType !== null ? (rawType.value || rawType.label || 'Reguler') : String(rawType);

      const generateNewReferralCode = (oldCode?: string) => {
        const cleanOld = oldCode ? oldCode.split('-')[0] : 'KOL';
        const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `${cleanOld}-${randomSuffix}`;
      };

      const resolvedName = regenerateItem.name || regenerateItem.nama_kol || formData.name || '';
      const resolvedUsername = String(regenerateItem.username || formData.username || '');
      const resolvedWhatsapp = String(regenerateItem.whatsapp || formData.whatsapp || '').replace(/\D/g, '');
      const resolvedProvince = String(regenerateItem.province_name || regenerateItem.provinsi || formData.province_name || formData.provinsi || '');
      const resolvedCity = String(regenerateItem.city_name || regenerateItem.kota_asal || formData.city_name || formData.kota_asal || '');

      const newPayload = {
        name: resolvedName,
        nama_kol: resolvedName,
        username: resolvedUsername,
        whatsapp: resolvedWhatsapp,
        province_name: resolvedProvince,
        provinsi: resolvedProvince,
        city_name: resolvedCity,
        kota_asal: resolvedCity,
        type: resolvedType,
        campaign_start_date: formatDate(formData.campaign_start_date),
        campaign_end_date: formatDate(formData.campaign_end_date),
        referral_code: generateNewReferralCode(regenerateItem.referral_code || regenerateItem.kode_referral),
        status: 1
      };

      await kolService.createKol(newPayload);

      toast.success('Berhasil regenerate data', {
        description: `Campaign KOL ${newPayload.name} berhasil diregenerate dengan periode baru.`
      });

      setRegenerateItem(null);
      await refetch({ search: debouncedSearch, status: statusFilter });
    } catch (error: any) {
      console.error('Gagal meregenerate KOL:', error);
      const errorMsg = error.response?.data?.message || 'Terjadi kesalahan saat meregenerate data.';
      toast.error('Gagal regenerate data', { description: errorMsg });
    }
  };

  const handleInitialFormSubmit = async (formData: Record<string, any>) => {
    setPendingFormData(formData);
    setIsModalOpen(false);
  };

  const handleConfirmSave = async () => {
    if (!pendingFormData) return;
    try {
      const formatDate = (val: any) => val ? (String(val).includes('T') ? String(val).split('T')[0] : String(val).slice(0, 10)) : undefined;

      const rawWhatsapp = String(pendingFormData.whatsapp || '').replace(/\D/g, '');
      const resolvedName = pendingFormData.name || pendingFormData.nama_kol || pendingFormData.nama || '';
      const resolvedUsername = pendingFormData.username || '';
      const resolvedProvince = String(pendingFormData.province_name || pendingFormData.provinsi || '').trim();
      const resolvedCity = String(pendingFormData.city_name || pendingFormData.kota_asal || '').trim();
      const rawType = pendingFormData.type || pendingFormData.tipe_kol || 'Reguler';
      const resolvedType = typeof rawType === 'object' && rawType !== null ? (rawType.value || rawType.label || 'Reguler') : String(rawType);

      const resolvedStatus =
        pendingFormData.status !== undefined
          ? (isKolActive(pendingFormData.status) ? 1 : 0)
          : selectedKolToEdit
            ? (isKolActive(selectedKolToEdit.status) ? 1 : 0)
            : 1;

      const payload: any = {
        name: resolvedName,
        nama_kol: resolvedName,
        username: resolvedUsername,
        whatsapp: rawWhatsapp,
        province_name: resolvedProvince,
        provinsi: resolvedProvince,
        city_name: resolvedCity,
        kota_asal: resolvedCity,
        type: resolvedType,
        campaign_start_date: formatDate(pendingFormData.campaign_start_date),
        campaign_end_date: formatDate(pendingFormData.campaign_end_date),
        status: resolvedStatus,
      };

      let response;
      const isEditing = Boolean(selectedKolToEdit);
      if (selectedKolToEdit) {
        const targetId = selectedKolToEdit.id || selectedKolToEdit.uid;
        response = await kolService.updateKol(targetId as string | number, payload);
      } else {
        response = await kolService.createKol(payload);
      }

      const successMessage =
        (response as any)?.message ||
        (isEditing
          ? `Data KOL ${resolvedName} berhasil diperbarui.`
          : `KOL ${resolvedName} berhasil ditambahkan.`);

      let nextFilter = statusFilter;
      if (isEditing && resolvedStatus === 0 && statusFilter === 'ACTIVE') {
        nextFilter = 'Semua';
        setStatusFilter('Semua');
      }

      toast.success(
        isEditing ? 'Berhasil memperbarui data' : 'Berhasil menyimpan data',
        {
          description: successMessage,
        }
      );

      await refetch({ search: debouncedSearch, status: nextFilter });
      
      setSelectedKolToEdit(null);
      setPendingFormData(null);
    } catch (error: any) {
      console.error('Gagal menyimpan data:', error);
      
      const errorMessage = error.response?.data?.message || 'Terjadi kesalahan pada server.';

      toast.error('Gagal menyimpan data', { 
        description: errorMessage 
      });

      setIsModalOpen(true);
      setPendingFormData(null);
    }
  };

  const handleExportClick = () => {
    setIsExportConfirmOpen(true);
  };

  const handleConfirmExport = async () => {
    setIsExportConfirmOpen(false);
    setIsExporting(true);
    try {
      const activeColumnsList = Object.keys(columnVisibility).filter(key => columnVisibility[key]);

      const checkRes = await kolService.checkExportData({
        search: debouncedSearch,
        status: statusFilter,
        startDate: dateFilter,
        endDate: dateFilter,
        columns: activeColumnsList,
      } as any);

      if (checkRes && checkRes.success) {
        const worksheetData = filteredData.map((item, index) => {
          const rowObj: Record<string, any> = { No: index + 1 };

          if (columnVisibility['referral_code']) rowObj['Kode Referral'] = item.referral_code || item.kode_referral || '';
          if (columnVisibility['name']) rowObj['Nama KOL'] = item.name || item.nama_kol || '';
          if (columnVisibility['username']) rowObj['Username'] = item.username || '';
          if (columnVisibility['whatsapp']) rowObj['No. WhatsApp'] = item.whatsapp || '';
          if (columnVisibility['city_name']) rowObj['Kota Asal'] = item.city_name || item.kota_asal || '';
          if (columnVisibility['province_name']) rowObj['Provinsi'] = item.province_name || item.provinsi || '';
          if (columnVisibility['type']) rowObj['Tipe Campaign'] = item.type || item.tipe_kol || '';
          if (columnVisibility['campaign_start_date']) rowObj['Campaign Start Date'] = item.campaign_start_date ? String(item.campaign_start_date).split('T')[0] : '-';
          if (columnVisibility['campaign_end_date']) rowObj['Campaign End Date'] = item.campaign_end_date ? String(item.campaign_end_date).split('T')[0] : '-';
          if (columnVisibility['status']) rowObj['Status'] = isKolActive(item.status) ? 'Aktif' : 'Nonaktif';

          return rowObj;
        });

        const worksheet = XLSX.utils.json_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Master KOL');
        XLSX.writeFile(workbook, `Master_KOL_${new Date().toISOString().slice(0, 10)}.xlsx`);
        toast.success('Berhasil!', { description: 'File Excel berhasil didownload.' });
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Tidak ada data KOL yang tersedia untuk diexport.';
      toast.error('Gagal Export!', { description: errorMsg });
    } finally {
      setIsExporting(false);
    }
  };

  const renderStatusBadge = (rawStatus: unknown) => {
    const active = isKolActive(rawStatus);
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
          active
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800'
            : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
        {active ? 'Aktif' : 'Nonaktif'}
      </span>
    );
  };

  const columns = [
    { 
      accessorKey: 'id', 
      header: () => <div className="text-center">ID</div>, 
      cell: ({ row }: any) => <div className="text-center font-normal text-slate-700 dark:text-slate-300">{row.index + 1}</div>, 
      label: 'ID'
    },
    { 
      accessorKey: 'referral_code', 
      header: () => <div className="text-center">Kode Referral</div>, 
      cell: ({ row }: any) => <div className="text-center"><span className="font-mono text-sm font-bold text-slate-800 dark:text-white">{row.original.referral_code || row.original.kode_referral || '-'}</span></div>, 
      label: 'Kode Referral'
    },
    { 
      accessorKey: 'name', 
      header: () => <div className="text-left -ml-2">Nama</div>, 
      cell: ({ row }: any) => <div className="text-left -ml-2"><span className="font-normal text-slate-700 dark:text-slate-300">{row.original.name || row.original.nama_kol}</span></div>, 
      label: 'Nama'
    },
    { 
      accessorKey: 'username', 
      header: () => <div className="text-left -ml-2">Username</div>, 
      cell: ({ row }: any) => <div className="text-left -ml-2">{row.original.username || '-'}</div>, 
      label: 'Username'
    },
    { 
      accessorKey: 'whatsapp', 
      header: () => <div className="text-left -ml-2">WhatsApp</div>, 
      cell: ({ row }: any) => <div className="text-left -ml-2">{row.original.whatsapp || '-'}</div>, 
      label: 'WhatsApp'
    },
    { 
      accessorKey: 'city_name', 
      header: () => <div className="text-left -ml-2">Kota Asal</div>, 
      cell: ({ row }: any) => <div className="text-left -ml-2">{row.original.city_name || row.original.kota_asal || '-'}</div>, 
      label: 'Kota Asal'
    },
    { 
      accessorKey: 'province_name', 
      header: () => <div className="text-left -ml-2">Provinsi</div>, 
      cell: ({ row }: any) => <div className="text-left -ml-2">{row.original.province_name || row.original.provinsi || '-'}</div>, 
      label: 'Provinsi'
    },
    { 
      accessorKey: 'type', 
      header: () => <div className="text-center">Type</div>, 
      cell: ({ row }: any) => <div className="text-center">{row.original.type || row.original.tipe_kol || '-'}</div>, 
      label: 'Type'
    },
    { 
      accessorKey: 'campaign_start_date', 
      header: () => <div className="text-center">Start Date</div>, 
      cell: ({ row }: any) => <div className="text-center"><span className="font-mono text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#16171d] px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#2e303a] inline-block whitespace-nowrap">{row.original.campaign_start_date ? String(row.original.campaign_start_date).split('T')[0] : '-'}</span></div>,
      label: 'Mulai Campaign'
    },
    { 
      accessorKey: 'campaign_end_date', 
      header: () => <div className="text-center">End Date</div>, 
      cell: ({ row }: any) => <div className="text-center"><span className="font-mono text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#16171d] px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#2e303a] inline-block whitespace-nowrap">{row.original.campaign_end_date ? String(row.original.campaign_end_date).split('T')[0] : '-'}</span></div>,
      label: 'Selesai Campaign'
    },
    { 
      accessorKey: 'status', 
      header: () => <div className="text-center">Status</div>, 
      cell: ({ row }: any) => <div className="flex items-center justify-center">{renderStatusBadge(row.original.status)}</div>,
      label: 'Status'
    },
    {
      accessorKey: 'actions',
      header: () => <div className="text-center">Aksi</div>,
      cell: ({ row }: any) => {
        return (
          <div className="flex items-center justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger>
                <div className="h-8 px-3 bg-amber-500 hover:bg-amber-600 text-white rounded-lg shadow-xs cursor-pointer flex items-center justify-center font-medium text-xs transition">
                  <span>Aksi</span>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={`w-44 ${isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200'}`}>
                <DropdownMenuItem 
                  onClick={() => {
                    if (onOpenDetailModal) {
                      onOpenDetailModal(row.original.username);
                    }
                  }}
                  className="cursor-pointer flex items-center gap-2 text-blue-600 dark:text-blue-400 focus:text-blue-700"
                >
                  <Eye className="w-4 h-4" />
                  <span>Detail & Log</span>
                </DropdownMenuItem>

                <DropdownMenuItem 
                  onClick={() => handleOpenRegenerateModal(row.original)}
                  className="cursor-pointer flex items-center gap-2 text-emerald-600 dark:text-emerald-400 focus:text-emerald-700"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Regenerate</span>
                </DropdownMenuItem>

                <DropdownMenuItem 
                  onClick={() => {
                    setSelectedKolToEdit(row.original);
                    if (row.original.province_name || row.original.provinsi) {
                      fetchCitiesByProvinceName(row.original.province_name || row.original.provinsi);
                    }
                    setIsModalOpen(true);
                  }}
                  className="cursor-pointer flex items-center gap-2 text-amber-600 dark:text-amber-400 focus:text-amber-700"
                >
                  <Edit2 className="w-4 h-4" />
                  <span>Edit Data</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
      label: 'Aksi'
    }
  ];

  // Variabel pembantu kalender
  const calYear = viewMonth.getFullYear();
  const calMonth = viewMonth.getMonth();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const selectedStatusLabel =
    STATUS_OPTIONS.find((opt) => opt.value === statusFilter)?.label || 'Semua Status';

  return (
    <div className="space-y-6 pb-24 md:pb-6 relative z-10 text-sm">
      <div className={`w-full rounded-t-2xl shadow-sm border overflow-visible transition-colors duration-300 ${isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
        
        <PageHeader 
          icon={<PiUsers className="w-5 h-5" />}
          title="Master KOL"
          isDarkMode={isDarkMode}
          className="[&_h2]:text-xs [&_h2]:font-semibold"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 overflow-visible">
            <div ref={filterDropdownRef} className="relative w-full sm:w-72 overflow-visible">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <Search className={`w-4 h-4 transition-colors ${isDebouncing ? 'text-emerald-500 animate-pulse' : ''}`} />
              </span>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Cari data disini..."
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
                onClick={() => {
                  setIsFilterOpen((prev) => !prev);
                  setIsCalendarOpen(false);
                  setIsStatusDropdownOpen(false);
                }}
                title="Filter Lanjutan"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white shadow-sm cursor-pointer hover:bg-emerald-700 transition"
              >
                <Filter className="w-4 h-4" />
              </button>

              {((statusFilter && statusFilter !== 'ACTIVE') || dateFilter) && (
                <span className="absolute top-1 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-[#16171d] pointer-events-none z-20" />
              )}

              {/* POPOVER FILTER DATA */}
              {isFilterOpen && (
                <div
                  className={`absolute right-0 mt-2.5 w-80 sm:w-[340px] rounded-2xl border p-4 shadow-xl z-50 transition-all text-left ${
                    isDarkMode
                      ? 'bg-[#1f2028] border-[#2e303a] text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {/* Header Popover */}
                  <div className="flex items-center justify-between mb-3.5">
                    <h3 className="text-sm font-bold tracking-tight">Filter Data</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCalendarOpen(false);
                        setIsStatusDropdownOpen(false);
                        setIsFilterOpen(false);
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

                  <div className="space-y-3.5">
                    {/* Input Date */}
                    <div className="space-y-1.5 relative">
                      <label
                        className={`block text-xs font-semibold ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        Date
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setIsCalendarOpen((prev) => !prev);
                          setIsStatusDropdownOpen(false);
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
                            dateFilter
                              ? isDarkMode
                                ? 'text-white font-medium'
                                : 'text-slate-800 font-medium'
                              : 'text-slate-400'
                          }
                        >
                          {dateFilter ? formatDisplayDate(dateFilter) : 'DD-MM-YYYY'}
                        </span>
                      </button>

                      {/* Kalender Picker */}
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
                              <span
                                key={d}
                                className="text-[10px] font-semibold text-slate-400"
                              >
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
                              const isSelected = cellIso === dateFilter;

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

                    {/* Custom Dropdown Status */}
                    <div className="space-y-1.5 relative">
                      <label
                        className={`block text-xs font-semibold ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        Status
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setIsStatusDropdownOpen((prev) => !prev);
                          setIsCalendarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs rounded-xl border transition cursor-pointer text-left ${
                          isStatusDropdownOpen
                            ? isDarkMode
                              ? 'bg-[#16171d] border-slate-500 text-white'
                              : 'bg-white border-slate-300 text-slate-800'
                            : isDarkMode
                              ? 'bg-[#16171d] border-[#2e303a] text-white hover:border-slate-600'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="font-medium">{selectedStatusLabel}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                            isStatusDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {/* Menu List Status */}
                      {isStatusDropdownOpen && (
                        <div
                          className={`mt-1.5 rounded-2xl border p-1.5 shadow-lg space-y-1 ${
                            isDarkMode
                              ? 'bg-[#16171d] border-[#2e303a]'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          {STATUS_OPTIONS.map((option) => {
                            const isSelected = statusFilter === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setStatusFilter(option.value);
                                  setIsStatusDropdownOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs rounded-xl transition cursor-pointer text-left ${
                                  isSelected
                                    ? 'bg-emerald-600 text-white font-semibold shadow-2xs'
                                    : isDarkMode
                                      ? 'text-slate-200 hover:bg-[#262730] font-medium'
                                      : 'text-slate-700 hover:bg-slate-100 font-medium'
                                }`}
                              >
                                <span>{option.label}</span>
                                {isSelected && <Check className="w-4 h-4 text-white stroke-[2.5]" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tombol Reset */}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleResetFilters}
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
              )}
            </div>

            <Button
              type="button"
              onClick={handleExportClick}
              disabled={isExporting}
              className="hidden md:flex shrink-0 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm h-10 px-4 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1.5" />
              <span>{isExporting ? 'Memeriksa...' : 'Export'}</span>
            </Button>

            <Button
              type="button"
              onClick={() => {
                setSelectedKolToEdit(null);
                setCityOptions([{ label: 'Pilih Provinsi terlebih dahulu', value: '' }]);
                setIsModalOpen(true);
              }}
              className="hidden md:flex shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm h-10 px-4 shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              <span>Tambah</span>
            </Button>
          </div>
        </PageHeader>

        {/* Tabel Data (ReusableTable) */}
        <div className="w-full overflow-x-auto">
          <ReusableTable
            data={filteredData}
            columns={columns}
            isDarkMode={isDarkMode}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
            renderCardMobile={(item, absoluteIndex) => {
              const provName = item.province_name || item.provinsi || '-';

              return (
                <div key={item.id || item.uid || absoluteIndex} className="block md:hidden mb-3">
                  <Card className={`overflow-hidden rounded-2xl border shadow-sm ${isDarkMode ? 'bg-[#16171d] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
                    
                    {/* BAGIAN ATAS: Nama di kiri, Badge Status Aktif/Nonaktif di kanan */}
                    <div className="p-3.5 pb-3 flex items-center justify-between border-b border-slate-100 dark:border-[#2e303a]">
                      <div className="text-left min-w-0 pr-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{item.name || item.nama_kol}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">@{item.username || '-'}</p>
                      </div>

                      <div className="shrink-0">
                        {renderStatusBadge(item.status)}
                      </div>
                    </div>
                    
                    <CardContent className="p-3 space-y-3 text-xs">
                      <div className={`p-2.5 rounded-xl border flex items-center gap-3 ${isDarkMode ? 'bg-[#1f2028] border-[#2e303a]' : 'bg-slate-50/80 border-slate-100'}`}>
                        <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                          <Ticket className="w-4 h-4" />
                        </div>
                        <div className="text-left min-w-0">
                          <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">KODE REFERRAL</span>
                          <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 tracking-wide block truncate">
                            {item.referral_code || item.kode_referral || '-'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs text-left">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold block">WhatsApp</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200 truncate block mt-0.5">{item.whatsapp || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Type</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200 truncate block mt-0.5">{item.type || item.tipe_kol || 'Reguler'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Kota Asal</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200 truncate block mt-0.5">{item.city_name || item.kota_asal || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Provinsi</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200 truncate block mt-0.5">{provName}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs text-left">
                        <div>
                          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 mb-0.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span className="text-[10px] uppercase font-semibold">Mulai</span>
                          </div>
                          <span className="font-mono font-medium text-slate-700 dark:text-slate-300 block">
                            {item.campaign_start_date ? String(item.campaign_start_date).split('T')[0] : '-'}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 mb-0.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span className="text-[10px] uppercase font-semibold">Selesai</span>
                          </div>
                          <span className="font-mono font-medium text-slate-700 dark:text-slate-300 block">
                            {item.campaign_end_date ? String(item.campaign_end_date).split('T')[0] : '-'}
                          </span>
                        </div>
                      </div>

                    </CardContent>

                    <CardFooter className={`p-2.5 flex justify-end gap-2 border-t ${isDarkMode ? 'bg-[#1f2028]/50 border-[#2e303a]' : 'bg-slate-50/80 border-slate-100'}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenRegenerateModal(item)}
                        className="h-7 text-xs px-2.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900 dark:hover:bg-emerald-950/30"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" /> Regenerate
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedKolToEdit(item);
                          if (item.province_name || item.provinsi) fetchCitiesByProvinceName(item.province_name || item.provinsi);
                          setIsModalOpen(true);
                        }}
                        className="h-7 text-xs px-3 text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-900 dark:hover:bg-amber-950/30"
                      >
                        <Edit2 className="w-3 h-3 mr-1" /> Edit
                      </Button>
                    </CardFooter>

                  </Card>
                </div>
              );
            }}
          />
        </div>
      </div>

      {/* Floating Action Button (Mobile) */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 md:hidden pointer-events-auto">
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleExportClick(); }}
          disabled={isExporting}
          className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg active:scale-95 transition cursor-pointer hover:bg-blue-700 disabled:opacity-50"
        >
          <FileSpreadsheet className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSelectedKolToEdit(null); setCityOptions([{ label: 'Pilih Provinsi terlebih dahulu', value: '' }]); setIsModalOpen(true); }}
          className="w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xl active:scale-95 transition cursor-pointer hover:bg-emerald-700"
        >
          <Plus className="w-7 h-7" />
        </button>
      </div>

      {/* MODAL REGENERATE */}
      {regenerateItem && (
        <KolCreateModal
          isOpen={Boolean(regenerateItem)}
          onClose={() => setRegenerateItem(null)}
          onSubmitSuccess={handleExecuteRegenerate}
          initialData={regenerateItem}
          modalTitle="Regenerate Campaign KOL"
          isDarkMode={isDarkMode}
          provinceOptions={provinceOptions}
          cityOptions={cityOptions}
          campaignOptions={campaignOptions}
          defaultStartDate={defaultStartDate}
          defaultEndDate={defaultEndDate}
          onProvinceChange={(provName, updateFormValue) => {
            setSelectedProvinceName(provName);
            if (provName.trim() !== '') {
              fetchCitiesByProvinceName(provName);
              if (updateFormValue) {
                updateFormValue('province_name', provName);
                updateFormValue('provinsi', provName);
                updateFormValue('city_name', '');
                updateFormValue('kota_asal', '');
              }
            }
          }}
        />
      )}

      {/* RENDER MODAL EDIT ATAU CREATE SECARA KONDISIONAL */}
      {selectedKolToEdit ? (
        <KolEditModal
          isOpen={isModalOpen}
          onClose={() => { setIsModalOpen(false); setSelectedKolToEdit(null); }}
          onSubmitSuccess={handleInitialFormSubmit}
          initialData={selectedKolToEdit}
          isDarkMode={isDarkMode}
          provinceOptions={provinceOptions}
          cityOptions={cityOptions}
          campaignOptions={campaignOptions}
          onProvinceChange={(provName, updateFormValue) => {
            setSelectedProvinceName(provName);
            if (provName.trim() !== '') {
              fetchCitiesByProvinceName(provName);
              if (updateFormValue) {
                updateFormValue('province_name', provName);
                updateFormValue('provinsi', provName);
                updateFormValue('city_name', '');
                updateFormValue('kota_asal', '');
              }
            }
          }}
          onRegenerate={(item) => handleOpenRegenerateModal(item)}
          onViewDetail={(item) => {
            if (onOpenDetailModal) onOpenDetailModal(item.username);
          }}
        />
      ) : (
        <KolCreateModal
          isOpen={isModalOpen}
          onClose={() => { setIsModalOpen(false); setSelectedKolToEdit(null); }}
          onSubmitSuccess={handleInitialFormSubmit}
          isDarkMode={isDarkMode}
          provinceOptions={provinceOptions}
          cityOptions={cityOptions}
          campaignOptions={campaignOptions}
          defaultStartDate={defaultStartDate}
          defaultEndDate={defaultEndDate}
          onProvinceChange={(provName, updateFormValue) => {
            setSelectedProvinceName(provName);
            if (provName.trim() !== '') {
              fetchCitiesByProvinceName(provName);
              if (updateFormValue) {
                updateFormValue('province_name', provName);
                updateFormValue('provinsi', provName);
                updateFormValue('city_name', '');
                updateFormValue('kota_asal', '');
              }
            }
          }}
        />
      )}

      {/* Dialog Konfirmasi Export */}
      <ConfirmDialog
        isOpen={isExportConfirmOpen}
        onOpenChange={setIsExportConfirmOpen}
        title="Export Data Master KOL?"
        description="Apakah Anda yakin ingin meng-export data Master KOL ini ke file Excel?"
        confirmText="Ya, Export"
        onConfirm={handleConfirmExport}
        icon={<FileSpreadsheet className="w-6 h-6" />}
        variant="success"
        isDarkMode={isDarkMode}
      />

      {/* Dialog Konfirmasi Simpan */}
      <ConfirmDialog
        isOpen={Boolean(pendingFormData)}
        onOpenChange={(open) => !open && setPendingFormData(null)}
        title={selectedKolToEdit ? 'Konfirmasi Perubahan?' : 'Simpan KOL Baru?'}
        description={
          <>
            Apakah Anda yakin ingin {selectedKolToEdit ? 'memperbarui' : 'menambahkan'} data KOL{' '}
            <span className="font-semibold text-emerald-600">
              {pendingFormData?.name || pendingFormData?.nama_kol || pendingFormData?.nama}
            </span>
            ?
          </>
        }
        confirmText="Ya, Simpan"
        onConfirm={handleConfirmSave}
        onCancel={() => setSelectedKolToEdit(null)}
        icon={<Plus className="w-6 h-6" />}
        variant="success"
        isDarkMode={isDarkMode}
      />
    </div>
  );
}