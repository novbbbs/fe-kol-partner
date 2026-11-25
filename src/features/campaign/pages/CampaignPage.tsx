import { useState, useEffect, useRef, useMemo } from 'react';
import { Plus, Search, Edit2, Megaphone, Save, Filter, X, ChevronDown, Check, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import ReusableTable from '../../../components/ReusableTable';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { campaignService } from '../services/campaign.service';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Switch } from '../../../components/ui/switch';
import { useDebounce } from '../../../hooks/useDebounce';

// Import komponen modal terpisah
import CampaignCreateModal from '../components/CampaignCreateModal';
import CampaignEditModal from '../components/CampaignEditModal';

interface Campaign {
  id: number | string;
  campaign_name: string;
  discount?: number;
  status: string | number;
}

interface CampaignPageProps {
  isDarkMode?: boolean;
}

const CAMPAIGN_STATUS_OPTIONS = [
  { label: 'Semua Status', value: 'Semua Status' },
  { label: 'Active', value: 'Active' },
  { label: 'Non Active', value: 'Non Active' },
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

export default function CampaignPage({ isDarkMode = false }: CampaignPageProps) {
  const [campaignList, setCampaignList] = useState<Campaign[]>([]);
  const [inputValue, setInputValue] = useState('');
  const debouncedSearch = useDebounce(inputValue.trim(), 500);
  const isDebouncing = inputValue.trim() !== debouncedSearch;
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filter State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Active');
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const filterDropdownRef = useRef<HTMLDivElement | null>(null);

  const [selectedCampaignToEdit, setSelectedCampaignToEdit] = useState<Campaign | null>(null);

  const [statusItem, setStatusItem] = useState<Campaign | null>(null);
  const [pendingFormData, setPendingFormData] = useState<Record<string, any> | null>(null);

  // Tutup popover saat klik di luar
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isFilterOpen &&
        filterDropdownRef.current &&
        !filterDropdownRef.current.contains(event.target as Node)
      ) {
        setIsStatusDropdownOpen(false);
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFilterOpen]);

  // Fungsi Fetch Data Campaign menggunakan campaignService modular
  const fetchCampaigns = async (params?: { search?: string; status?: string }) => {
    try {
      const response = await campaignService.getAllCampaigns(params);
      const rawData = Array.isArray(response) ? response : (response as any)?.data || [];
      setCampaignList(rawData);
    } catch (error) {
      console.error('Gagal mengambil data campaign:', error);
    }
  };

  useEffect(() => {
    fetchCampaigns({
      search: debouncedSearch,
      status: statusFilter,
    });
  }, [debouncedSearch, statusFilter]);

  const filteredCampaigns = useMemo(() => {
    if (!debouncedSearch) return campaignList;
    const q = debouncedSearch.toLowerCase();
    return campaignList.filter((item) => {
      const searchableText = [item.campaign_name, String(item.discount ?? '')]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return searchableText.includes(q);
    });
  }, [campaignList, debouncedSearch]);

  const handleToggleStatus = (item: Campaign) => {
    setStatusItem(item);
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusItem) return;

    const targetId = statusItem?.id;
    if (!targetId) return;

    const rawStatus = statusItem?.status;
    const isCurrentlyActive =
      rawStatus === 1 ||
      rawStatus === '1' ||
      String(rawStatus).toLowerCase() === 'active' ||
      String(rawStatus).toLowerCase() === 'aktif';

    const newStatusInt = isCurrentlyActive ? 0 : 1;

    try {
      await campaignService.updateCampaign(targetId, {
        campaign_name: statusItem.campaign_name,
        discount: Number(statusItem.discount ?? 0),
        status: newStatusInt,
      });

      await fetchCampaigns({
        search: debouncedSearch,
        status: statusFilter,
      });

      setStatusItem(null);
    } catch (error: any) {
      console.error('Gagal mengubah status campaign:', error);
      setStatusItem(null);
      toast.error('Gagal menyimpan data', {
        description:
          error?.response?.data?.message ||
          'Terjadi kesalahan saat memperbarui status campaign.',
      });
    }
  };

  const handleInitialFormSubmit = async (formData: Record<string, any>) => {
    const finalData = {
      ...formData,
      discount: Number(formData.discount || 0),
      status: selectedCampaignToEdit ? formData.status : 'Active',
    };
    setPendingFormData(finalData);
    setIsModalOpen(false);
  };

  const handleConfirmSave = async () => {
    if (!pendingFormData) return;

    const rawStatus = pendingFormData.status;
    const isStatusActive =
      rawStatus === 'Active' ||
      rawStatus === '1' ||
      rawStatus === 1 ||
      String(rawStatus).toLowerCase() === 'aktif';

    const intStatus = isStatusActive ? 1 : 0;

    const payload = {
      campaign_name: pendingFormData.campaign_name,
      discount: Number(pendingFormData.discount || 0),
      status: intStatus,
    };

    const activeEditTarget = selectedCampaignToEdit;

    try {
      if (activeEditTarget && activeEditTarget.id) {
        await campaignService.updateCampaign(activeEditTarget.id, payload);
      } else {
        await campaignService.createCampaign(payload);
      }

      await fetchCampaigns({
        search: debouncedSearch,
        status: statusFilter,
      });

      toast.success(
        activeEditTarget ? 'Berhasil memperbarui data' : 'Berhasil menyimpan data',
        {
          description: activeEditTarget
            ? `Data Campaign ${pendingFormData.campaign_name} berhasil diperbarui.`
            : `Campaign ${pendingFormData.campaign_name} berhasil ditambahkan.`,
        }
      );
    } catch (error: any) {
      console.error('Gagal menyimpan campaign:', error);
      const errorMsg =
        error.response?.data?.message ||
        'Terjadi kesalahan saat menyimpan data Campaign.';
      toast.error('Gagal menyimpan data', {
        description: errorMsg,
      });
    } finally {
      setSelectedCampaignToEdit(null);
      setPendingFormData(null);
    }
  };

  const columns = [
    {
      accessorKey: 'id',
      header: () => <div className="text-center">ID</div>,
      cell: ({ row }: any) => (
        <div className="text-center font-normal text-slate-800 dark:text-white">
          {row.index + 1}
        </div>
      ),
      label: 'ID',
    },
    {
      accessorKey: 'campaign_name',
      header: () => (
        <div className="text-center justify-center flex w-full">
          Nama Campaign
        </div>
      ),
      cell: ({ row }: any) => (
        <div className="text-center justify-center flex w-full">
          <span className="font-normal text-center block text-slate-800 dark:text-white">
            {row.original?.campaign_name || '-'}
          </span>
        </div>
      ),
      label: 'Nama Campaign',
    },
    {
      accessorKey: 'discount',
      header: () => (
        <div className="text-center justify-center flex w-full">
          Potongan Harga
        </div>
      ),
      cell: ({ row }: any) => {
        const discountVal = Number(row.original?.discount ?? 0);
        return (
          <div className="text-center justify-center flex w-full">
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              {formatRupiah(discountVal)}
            </span>
          </div>
        );
      },
      label: 'Potongan Harga',
    },
    {
      accessorKey: 'status',
      header: () => <div className="text-center">Status</div>,
      cell: ({ row }: any) => {
        const rawStatus = row.original?.status;
        const st = String(rawStatus || '').toLowerCase().trim();
        const isActive =
          rawStatus === 1 ||
          rawStatus === '1' ||
          st === 'active' ||
          st === 'aktif';

        return (
          <div className="flex items-center justify-center">
            <Switch
              checked={isActive}
              onCheckedChange={() => handleToggleStatus(row.original)}
              style={{
                backgroundColor: isActive ? '#0d8a6a' : '#e11d48',
              }}
              className="cursor-pointer shadow-2xs transition-colors"
              title={isActive ? 'Nonaktifkan Campaign' : 'Aktifkan Campaign'}
            />
          </div>
        );
      },
      label: 'Status',
    },
    {
      accessorKey: 'actions',
      header: () => <div className="text-center">Aksi</div>,
      cell: ({ row }: any) => (
        <div className="flex items-center justify-center gap-1.5">
          <Badge
            variant="outline"
            onClick={() => {
              const rawSt = row.original?.status;
              const isStActive =
                rawSt === 1 ||
                rawSt === '1' ||
                String(rawSt || '').toLowerCase() === 'active' ||
                String(rawSt || '').toLowerCase() === 'aktif';

              setSelectedCampaignToEdit({
                id: row.original.id,
                campaign_name: row.original?.campaign_name || '',
                discount: Number(row.original?.discount ?? 0),
                status: isStActive ? 'Active' : 'Non Active',
              });
              setIsModalOpen(true);
            }}
            className="h-9 w-9 p-0 flex items-center justify-center text-amber-600 bg-amber-50 dark:bg-amber-950/45 border-amber-200 dark:border-amber-900/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer rounded-lg shadow-2xs transition"
            title="Edit Campaign"
          >
            <Edit2 className="w-4 h-4" />
          </Badge>
        </div>
      ),
      label: 'Aksi',
    },
  ];

  const selectedStatusLabel =
    CAMPAIGN_STATUS_OPTIONS.find((opt) => opt.value === statusFilter)?.label || 'Semua Status';

  return (
    <div className="space-y-6 pb-24 md:pb-6 relative z-10 text-sm">
      <div
        className={`w-full rounded-t-2xl shadow-sm border overflow-visible transition-colors duration-300 ${
          isDarkMode
            ? 'bg-[#1f2028] border-[#2e303a] text-white'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <PageHeader
          icon={<Megaphone className="w-5 h-5" />}
          title="Master Campaign"
          isDarkMode={isDarkMode}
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
                placeholder="Cari campaign..."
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
                  setIsStatusDropdownOpen(false);
                }}
                title="Filter Campaign"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center text-white shadow-sm cursor-pointer transition"
              >
                <Filter className="w-4 h-4" />
              </button>

              {/* Indikator titik merah jika filter aktif selain default 'Active' */}
              {statusFilter && statusFilter !== 'Active' && (
                <span className="absolute top-1 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-[#16171d] pointer-events-none z-20" />
              )}

              {/* POPOVER FILTER STATUS CAMPAIGN */}
              {isFilterOpen && (
                <div
                  className={`absolute right-0 mt-2.5 w-72 sm:w-80 rounded-2xl border p-4 shadow-xl z-50 transition-all text-left ${
                    isDarkMode
                      ? 'bg-[#1f2028] border-[#2e303a] text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {/* Header Popover */}
                  <div className="flex items-center justify-between mb-3.5">
                    <h3 className="text-sm font-bold tracking-tight">Filter Status Campaign</h3>
                    <button
                      type="button"
                      onClick={() => {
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
                      onClick={() => setIsStatusDropdownOpen((prev) => !prev)}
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
                        {CAMPAIGN_STATUS_OPTIONS.map((option) => {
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

                  {/* Tombol Reset */}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('Active');
                        setIsStatusDropdownOpen(false);
                      }}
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
              onClick={(e) => {
                e.currentTarget.blur();
                setSelectedCampaignToEdit(null);
                setIsModalOpen(true);
              }}
              className="hidden md:flex shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm h-10 px-4 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              <span>Tambah</span>
            </Button>
          </div>
        </PageHeader>

        <div className="w-full overflow-x-auto">
          <ReusableTable
            data={filteredCampaigns}
            columns={columns}
            isDarkMode={isDarkMode}
          />
        </div>
      </div>

      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 md:hidden pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSelectedCampaignToEdit(null);
            setIsModalOpen(true);
          }}
          title="Tambah Campaign"
          className="w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xl active:scale-95 transition cursor-pointer hover:bg-emerald-700"
        >
          <Plus className="w-7 h-7" />
        </button>
      </div>

      {selectedCampaignToEdit ? (
        <CampaignEditModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCampaignToEdit(null);
          }}
          onSubmitSuccess={handleInitialFormSubmit}
          initialData={selectedCampaignToEdit}
          isDarkMode={isDarkMode}
        />
      ) : (
        <CampaignCreateModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCampaignToEdit(null);
          }}
          onSubmitSuccess={handleInitialFormSubmit}
          isDarkMode={isDarkMode}
        />
      )}

      {/* Dialog Konfirmasi Simpan Campaign */}
      <ConfirmDialog
        isOpen={Boolean(pendingFormData)}
        onOpenChange={(open) => !open && setPendingFormData(null)}
        title={
          selectedCampaignToEdit
            ? 'Konfirmasi Perubahan?'
            : 'Simpan Campaign Baru?'
        }
        description={
          <>
            Apakah Anda yakin ingin{' '}
            {selectedCampaignToEdit ? 'memperbarui' : 'menambahkan'} campaign{' '}
            <span className="font-semibold text-emerald-600">
              {pendingFormData?.campaign_name}
            </span>
            {pendingFormData?.discount !== undefined && (
              <>
                {' '}
                dengan potongan harga{' '}
                <span className="font-semibold text-emerald-600">
                  {formatRupiah(Number(pendingFormData.discount || 0))}
                </span>
              </>
            )}
            ?
          </>
        }
        confirmText="Ya, Simpan"
        onConfirm={handleConfirmSave}
        onCancel={() => setSelectedCampaignToEdit(null)}
        icon={<Save className="w-6 h-6" />}
        variant="success"
        isDarkMode={isDarkMode}
      />

      {/* Dialog Konfirmasi Ubah Status Campaign */}
      <ConfirmDialog
        isOpen={Boolean(statusItem)}
        onOpenChange={(open) => !open && setStatusItem(null)}
        title="Ubah Status Campaign?"
        description={
          <>
            Apakah Anda yakin ingin mengubah status campaign{' '}
            <span
              className={`font-semibold ${
                isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
              }`}
            >
              {statusItem?.campaign_name}
            </span>
            ?
          </>
        }
        confirmText="Ya, Ubah"
        onConfirm={handleConfirmToggleStatus}
        icon={<Megaphone className="w-6 h-6" />}
        variant="success"
        isDarkMode={isDarkMode}
      />
    </div>
  );
}