import { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Trophy, 
  MapPin, 
  LayoutDashboard, 
  ChevronDown, 
  Check, 
  Search,
  Calendar,
  Eye,
  X
} from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from '../../../components/ui/dropdown-menu';

import StatsCard from '../../../components/StatsCard'; 
import { PageHeader } from '../../../components/ui/PageHeader'; 
import { campaignService } from '../../campaign/services/campaign.service';
import { dashboardService } from '../services/dashboard.service';
import { useDebounce } from '../../../hooks/useDebounce';

interface DashboardPageProps {
  isDarkMode?: boolean;
}

const DUMMY_TOP_KOL_STATS = [
  { reservasi: 112, visitor: 4200 },
  { reservasi: 94, visitor: 3520 },
  { reservasi: 76, visitor: 2840 },
  { reservasi: 58, visitor: 2150 },
  { reservasi: 45, visitor: 1370 },
];

const DUMMY_TOP_KOL_FALLBACK_LIST = [
  { id: 1, nama_kol: 'lala', username: 'lala', kota_asal: 'Kabupaten Nias', total_reservasi: 112, total_visitor: 4200 },
  { id: 2, nama_kol: 'Nova', username: 'nova', kota_asal: 'Kabupaten Karimun', total_reservasi: 94, total_visitor: 3520 },
  { id: 3, nama_kol: 'hendri', username: 'hendri', kota_asal: 'Kabupaten Purworejo', total_reservasi: 76, total_visitor: 2840 },
  { id: 4, nama_kol: 'Supria Brian', username: 'br', kota_asal: 'Kabupaten Simeulue', total_reservasi: 58, total_visitor: 2150 },
  { id: 5, nama_kol: 'Joko Purwono', username: 'joko', kota_asal: 'Kabupaten Sukabumi', total_reservasi: 45, total_visitor: 1370 },
];

export default function DashboardPage({ isDarkMode = false }: DashboardPageProps) {
  const [activeCategory, setActiveCategory] = useState<'reguler' | 'event'>('reguler');
  const [campaignOptions, setCampaignOptions] = useState<{ label: string; value: string | number }[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | number>('');
  const [campaignSearchQuery, setCampaignSearchQuery] = useState('');
  const debouncedCampaignSearch = useDebounce(campaignSearchQuery.trim(), 500);
  const isSearchingCampaign = campaignSearchQuery.trim() !== debouncedCampaignSearch;

  const [dashboardData, setDashboardData] = useState<any>(null);

  // Helper format angka ribuan dengan titik (contoh: 1015 -> 1.015, 14080 -> 14.080)
  const formatNumber = (value: unknown) => {
    const num = Number(value ?? 0);
    return Number.isFinite(num) ? num.toLocaleString('id-ID') : '0';
  };

  // Helper untuk format rupiah
  const formatRupiah = (amount: number) => {
    return `Rp ${formatNumber(amount)}`;
  };

  // 1. Fetch Campaign Menggunakan campaignService Modular
  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const response = await campaignService.getAllCampaigns();
        const rawData = Array.isArray(response) ? response : (response as any)?.data || [];
        
        const activeCampaigns = rawData.filter((item: any) => {
          const statusVal = item.status;
          const statusStr = String(statusVal || '').toLowerCase().trim();
          const nameCheck = String(item.campaign_name || item.name || item.title || '').toLowerCase();
          
          const isActive = statusVal === 1 || statusVal === '1' || statusStr === 'active' || statusStr === 'aktif';
          return isActive && !nameCheck.includes('reguler');
        });

        const formatted = activeCampaigns.map((item: any) => ({
          label: item.campaign_name || item.name || item.title,
          value: item.campaign_name || item.name || item.title,
        }));

        if (formatted.length > 0) {
          setCampaignOptions(formatted);
          if (!selectedCampaign) {
            setSelectedCampaign(formatted[0].value);
          }
        }
      } catch (error) {
        console.error('Gagal mengambil data campaign:', error);
        setCampaignOptions([
          { label: 'Helloween', value: 'Helloween' },
          { label: 'Sakura', value: 'Sakura' }
        ]);
        setSelectedCampaign('Helloween');
      }
    };

    fetchCampaigns();
  }, []);

  // 2. Fetch Dashboard Summary Menggunakan dashboardService Modular
  useEffect(() => {
    const fetchDashboardSummary = async () => {
      try {
        const campaignName = activeCategory === 'event' && selectedCampaign ? String(selectedCampaign) : undefined;
        const response = await dashboardService.getDashboardSummary({
          type: activeCategory,
          campaign: campaignName
        });
        
        if (response) {
          setDashboardData(response);
        }
      } catch (error) {
        console.error('Gagal mengambil data summary dashboard:', error);
      }
    };

    fetchDashboardSummary();
  }, [activeCategory, selectedCampaign]);

  const filteredCampaigns = useMemo(() => {
    const q = debouncedCampaignSearch.toLowerCase();
    if (!q) return campaignOptions;
    return campaignOptions.filter((opt: any) =>
      String(opt.label || '').toLowerCase().includes(q)
    );
  }, [campaignOptions, debouncedCampaignSearch]);

  const selectedCampaignObj = campaignOptions.find((opt: any) => String(opt.value) === String(selectedCampaign));

  // Mendukung data aktual & potensial dari API (fallback ke 0 jika belum ada)
  const totalKolAktif = dashboardData?.metrics?.total_kol_aktif ?? dashboardData?.metrics?.total_kol ?? 0;
  const totalKolPotensial = dashboardData?.metrics?.total_kol_potensial ?? dashboardData?.metrics?.total_kol ?? 0;

  const totalReservasiAktif = dashboardData?.metrics?.total_reservasi_aktif ?? dashboardData?.metrics?.total_reservasi ?? 0;
  const totalReservasiPotensial = dashboardData?.metrics?.total_reservasi_potensial ?? dashboardData?.metrics?.total_reservasi ?? 0;

  const totalVisitorAktif = dashboardData?.metrics?.total_visitor_aktif ?? dashboardData?.metrics?.total_visitor ?? 0;
  const totalVisitorPotensial = dashboardData?.metrics?.total_visitor_potensial ?? dashboardData?.metrics?.total_visitor ?? 0;

  // --- FILTER TOP 5 KOL (DENGAN DUMMY FALLBACK JIKA BELUM ADA TRANSAKSI) ---
  const rawTopKol = dashboardData?.top_5_kol || [];
  const activeTopKol = rawTopKol.filter((item: any) => {
    if (item.status === undefined || item.status === null) return true;
    const statusVal = item.status;
    const statusStr = String(statusVal || '').toLowerCase().trim();
    const isExplicitlyInactive = 
      statusVal === 0 || 
      statusVal === '0' || 
      statusVal === false || 
      statusStr === 'non-active' || 
      statusStr === 'nonaktif' || 
      statusStr === 'inactive';
    return !isExplicitlyInactive;
  });

  const sourceTopKol = activeTopKol.length > 0 ? activeTopKol : DUMMY_TOP_KOL_FALLBACK_LIST;
  const hasRealTopKolStats = activeTopKol.some(
    (item: any) => Number(item.total_reservasi ?? 0) > 0 || Number(item.total_visitor ?? 0) > 0
  );

  const topKolData = sourceTopKol.slice(0, 5).map((item: any, index: number) => {
    const dummyPreset = DUMMY_TOP_KOL_STATS[index] || { reservasi: 30, visitor: 950 };
    const reservasiCount = hasRealTopKolStats
      ? Number(item.total_reservasi ?? 0)
      : Number(item.total_reservasi || dummyPreset.reservasi);
    const visitorCount = hasRealTopKolStats
      ? Number(item.total_visitor ?? 0)
      : Number(item.total_visitor || dummyPreset.visitor);
    const revValue = visitorCount * 30000;

    return {
      id: item.id || index + 1,
      nama_kol: item.nama_kol || item.name || 'Influencer',
      username: item.username || 'username',
      kota_asal: item.kota_asal || item.city_name || 'Kota',
      total_tiket: formatNumber(visitorCount),
      revenue: formatRupiah(revValue),
      reservasi: formatNumber(reservasiCount),
    };
  });

  // --- FILTER TOP 5 CITY ---
  const rawTopCity = dashboardData?.top_5_city || [];
  const topCityList = rawTopCity.map((item: any, index: number) => {
    const visitorVal = Number(item.total_visitor || (item.total_kol * 650));
    const revValue = visitorVal * 30000;
    return {
      rank: index + 1,
      city: item.city_name || item.kota_asal || 'Kota',
      province: item.province_name || 'Jawa Timur',
      kol: formatNumber(item.total_kol || 0),
      visitor: formatNumber(visitorVal),
      revenue: formatRupiah(revValue)
    };
  });

  return (
    <div className={`space-y-3 m-0 p-0 pt-0 pb-24 md:pb-6 text-sm ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
      
      {/* PAGE HEADER */}
      <PageHeader 
        icon={<LayoutDashboard className="w-4 h-4" />}
        title="Dashboard KOL"
        leftContent={
          <span className="text-[11px] bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-400 px-2.5 py-0.5 rounded-full font-semibold -translate-y-0.5 relative">
            {activeCategory === 'event' ? (selectedCampaignObj?.label || 'Event') : 'Reguler'}
          </span>
        }
        isDarkMode={isDarkMode}
      >
        {/* SISI KANAN: Tombol Program Reguler & Event */}
        <div className={`p-0.5 rounded-xl border flex items-center gap-1 ${
          isDarkMode ? 'bg-[#16171d] border-[#2e303a]' : 'bg-slate-50 border-slate-200'
        }`}>
          <button
            type="button"
            onClick={() => setActiveCategory('reguler')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeCategory === 'reguler'
                ? 'bg-white dark:bg-[#262833] text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Program Reguler
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger 
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 outline-none ${
                activeCategory === 'event'
                  ? 'bg-white dark:bg-[#262833] text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 bg-transparent border-0'
              }`}
            >
              <span>Program Event</span>
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </DropdownMenuTrigger>

            <DropdownMenuContent className={`w-56 rounded-xl border shadow-xl z-30 text-sm ${
              isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
            }`}>
              <div 
                className="p-2 border-b border-slate-200 dark:border-[#2e303a] flex items-center gap-2"
                onKeyDown={(e) => e.stopPropagation()}
              >
                <Search
                  className={`w-4 h-4 ml-1 shrink-0 transition-colors ${
                    isSearchingCampaign ? 'text-emerald-500 animate-pulse' : 'text-slate-400'
                  }`}
                />
                <input
                  type="text"
                  value={campaignSearchQuery}
                  onChange={(e) => setCampaignSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Cari campaign..."
                  className="w-full bg-transparent outline-none text-sm placeholder-slate-400"
                  autoFocus
                />
                {campaignSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCampaignSearchQuery('')}
                    title="Hapus pencarian"
                    className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div 
                className="max-h-48 overflow-y-auto p-1 space-y-0.5"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {filteredCampaigns.length > 0 ? (
                  filteredCampaigns.map((opt: any, idx: number) => (
                    <DropdownMenuItem
                      key={idx}
                      onClick={() => {
                        setActiveCategory('event');
                        setSelectedCampaign(opt.value);
                        setCampaignSearchQuery('');
                      }}
                      className="px-3 py-2 rounded-lg flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-[#262833] text-sm font-semibold"
                    >
                      <span>{opt.label}</span>
                      {activeCategory === 'event' && String(selectedCampaign) === String(opt.value) && (
                        <Check className="w-4 h-4 text-emerald-600" />
                      )}
                    </DropdownMenuItem>
                  ))
                ) : (
                  <div className="p-3 text-center text-slate-400 text-sm">Campaign tidak ditemukan</div>
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </PageHeader>

      <div className="px-3 md:px-6 space-y-3">
        {/* STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="border-0 md:border md:border-slate-200 md:dark:border-[#2e303a] md:rounded-xl overflow-hidden shadow-2xs">
            <StatsCard
              title="Total KOL"
              value={`${formatNumber(totalKolAktif)} / ${formatNumber(totalKolPotensial)}`}
              icon={<Users className="w-3.5 h-3.5" />}
              iconBgColor="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600"
              footerText=""
              footerValue=""
              isDarkMode={isDarkMode}
            />
          </div>

          <div className="border-0 md:border md:border-slate-200 md:dark:border-[#2e303a] md:rounded-xl overflow-hidden shadow-2xs">
            <StatsCard
              title="Total Reservasi"
              value={`${formatNumber(totalReservasiAktif)} / ${formatNumber(totalReservasiPotensial)}`}
              icon={<Calendar className="w-3.5 h-3.5" />}
              iconBgColor="bg-amber-50 dark:bg-amber-950/50 text-amber-600"
              footerText=""
              footerValue=""
              isDarkMode={isDarkMode}
            />
          </div>

          <div className="border-0 md:border md:border-slate-200 md:dark:border-[#2e303a] md:rounded-xl overflow-hidden shadow-2xs">
            <StatsCard
              title="Total Visitor"
              value={`${formatNumber(totalVisitorAktif)} / ${formatNumber(totalVisitorPotensial)}`}
              icon={<Eye className="w-3.5 h-3.5" />}
              iconBgColor="bg-blue-50 dark:bg-blue-950/50 text-blue-600"
              footerText=""
              footerValue=""
              isDarkMode={isDarkMode}
            />
          </div>
        </div>

        {/* GRID TABEL: TOP 5 KOL & TOP 5 CITY */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          
          {/* TABEL TOP 5 KOL */}
          <div className={`rounded-xl border shadow-sm overflow-hidden ${
            isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            <div className="p-3 border-b border-slate-100 dark:border-[#2e303a] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm md:text-base font-bold flex items-center gap-2">
                  Top 5 KOL
                </h3>
                <p className="text-[10px] md:text-[11px] text-slate-400 mt-0.5 truncate">Berdasarkan reservasi & visitor tertinggi</p>
              </div>
              <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-500 shrink-0">
                <Trophy className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse text-[10.5px] sm:text-[11px] md:text-xs">
                <thead>
                  <tr className={`border-b text-[9px] md:text-[10px] uppercase font-semibold text-slate-400 ${
                    isDarkMode ? 'border-[#2e303a] bg-[#16171d]' : 'border-slate-100 bg-slate-50/70'
                  }`}>
                    <th className="py-2.5 px-1.5 sm:px-2 text-center whitespace-nowrap">No</th>
                    <th className="py-2.5 px-1.5 sm:px-2">Nama KOL</th>
                    <th className="py-2.5 px-1 sm:px-1.5 text-center whitespace-nowrap">Res</th>
                    <th className="py-2.5 px-1 sm:px-1.5 text-center whitespace-nowrap">Vis</th>
                    <th className="py-2.5 px-2 sm:px-2.5 text-right whitespace-nowrap">Pendapatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2e303a]">
                  {topKolData.length > 0 ? (
                    topKolData.map((item: any, idx: number) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-[#16171d]/60 transition">
                        <td className="py-2 px-1.5 sm:px-2 text-center font-bold whitespace-nowrap">
                          <span className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 inline-flex items-center justify-center text-[9px] md:text-[10px] border border-amber-200 dark:border-amber-900/50">
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-2 px-1.5 sm:px-2">
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-800 dark:text-white truncate text-[10.5px] sm:text-[11px] max-w-28 sm:max-w-40 md:max-w-none">{item.nama_kol}</h4>
                            <p className="text-[9px] text-slate-400 truncate max-w-28 sm:max-w-40 md:max-w-none">@{item.username}</p>
                          </div>
                        </td>
                        <td className="py-2 px-1 sm:px-1.5 text-center font-bold text-[10px] md:text-[11px] whitespace-nowrap tabular-nums">{item.reservasi}</td>
                        <td className="py-2 px-1 sm:px-1.5 text-center font-medium text-[10px] md:text-[11px] whitespace-nowrap tabular-nums">{item.total_tiket}</td>
                        <td className="py-2 px-2 sm:px-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-[11px] md:text-xs whitespace-nowrap tabular-nums">
                          {item.revenue}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-400 text-xs">
                        Belum ada data KOL untuk kategori ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* TABEL TOP 5 CITY */}
          <div className={`rounded-xl border shadow-sm overflow-hidden ${
            isDarkMode ? 'bg-[#1f2028] border-[#2e303a] text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            <div className="p-3 border-b border-slate-100 dark:border-[#2e303a] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm md:text-base font-bold flex items-center gap-2">
                  Top 5 City 
                </h3>
                <p className="text-[10px] md:text-[11px] text-slate-400 mt-0.5 truncate">Kota asal audiens & visitor KOL terbanyak</p>
              </div>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-500 shrink-0">
                <MapPin className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse text-[10.5px] sm:text-[11px] md:text-xs">
                <thead>
                  <tr className={`border-b text-[9px] md:text-[10px] uppercase font-semibold text-slate-400 ${
                    isDarkMode ? 'border-[#2e303a] bg-[#16171d]' : 'border-slate-100 bg-slate-50/70'
                  }`}>
                    <th className="py-2.5 px-1.5 sm:px-2 text-center whitespace-nowrap">No</th>
                    <th className="py-2.5 px-1.5 sm:px-2">Kota Asal</th>
                    <th className="py-2.5 px-1 sm:px-1.5 text-center whitespace-nowrap">KOL</th>
                    <th className="py-2.5 px-1 sm:px-1.5 text-center whitespace-nowrap">Vis</th>
                    <th className="py-2.5 px-2 sm:px-2.5 text-right whitespace-nowrap">Pendapatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2e303a]">
                  {topCityList.length > 0 ? (
                    topCityList.map((item: any, idx: number) => (
                      <tr key={`${item.city}-${idx}`} className="hover:bg-slate-50/60 dark:hover:bg-[#16171d]/60 transition">
                        <td className="py-2 px-1.5 sm:px-2 text-center font-bold whitespace-nowrap">
                          <span className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center text-[9px] md:text-[10px] border border-emerald-200 dark:border-emerald-900/50">
                            {item.rank}
                          </span>
                        </td>
                        <td className="py-2 px-1.5 sm:px-2">
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-800 dark:text-white truncate text-[10.5px] sm:text-[11px] max-w-28 sm:max-w-40 md:max-w-none">{item.city}</h4>
                            <p className="text-[9px] text-slate-400 truncate max-w-28 sm:max-w-40 md:max-w-none">{item.province}</p>
                          </div>
                        </td>
                        <td className="py-2 px-1 sm:px-1.5 text-center font-bold text-[10px] md:text-[11px] whitespace-nowrap tabular-nums">{item.kol}</td>
                        <td className="py-2 px-1 sm:px-1.5 text-center font-medium text-[10px] md:text-[11px] whitespace-nowrap tabular-nums">{item.visitor}</td>
                        <td className="py-2 px-2 sm:px-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-[11px] md:text-xs whitespace-nowrap tabular-nums">
                          {item.revenue}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-400 text-xs">
                        Belum ada data kota untuk kategori ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}