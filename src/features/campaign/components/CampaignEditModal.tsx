import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Edit2, Save, X } from 'lucide-react';
import { Switch } from '../../../components/ui/switch';
import { Button } from '../../../components/ui/button';

interface CampaignEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess: (formData: Record<string, any>) => void;
  initialData?: Record<string, any> | null;
  isDarkMode: boolean;
}

const formatThousandSeparator = (raw: string | number): string => {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
};

export default function CampaignEditModal({
  isOpen,
  onClose,
  onSubmitSuccess,
  initialData,
  isDarkMode,
}: CampaignEditModalProps) {
  const [campaignName, setCampaignName] = useState('');
  const [discount, setDiscount] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (isOpen && initialData) {
      setCampaignName(initialData.campaign_name || '');
      setDiscount(
        initialData.discount !== undefined && initialData.discount !== null
          ? formatThousandSeparator(initialData.discount)
          : '0'
      );

      const rawSt = initialData.status;
      const st = String(rawSt ?? '').toLowerCase().trim();
      const active =
        rawSt === 1 ||
        rawSt === '1' ||
        rawSt === true ||
        st === 'active' ||
        st === 'aktif';

      setIsActive(active);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName.trim()) return;

    const numericDiscount = Number(discount.replace(/\D/g, '') || 0);

    onSubmitSuccess({
      ...initialData,
      campaign_name: campaignName.trim(),
      discount: numericDiscount,
      status: isActive ? 'Active' : 'Non Active',
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-md p-4">
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden transition-colors ${
          isDarkMode
            ? 'bg-[#1f2028] border-[#2e303a] text-white'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        {/* Header Modal */}
        <div
          className={`flex items-start justify-between px-6 py-5 border-b ${
            isDarkMode ? 'border-[#2e303a]' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center text-amber-500 shrink-0">
              <Edit2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">
                Edit Data Campaign
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Perbarui informasi data yang sudah ada.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              isDarkMode
                ? 'text-slate-400 hover:text-white hover:bg-[#2a2b35]'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-6">
            <div
              className={`rounded-2xl border p-5 ${
                isDarkMode
                  ? 'bg-[#16171d]/60 border-[#2e303a]'
                  : 'bg-slate-50/40 border-slate-200/80'
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Campaign Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold">
                    Campaign Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Masukkan nama campaign"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none transition ${
                      isDarkMode
                        ? 'bg-[#16171d] border-[#2e303a] text-white focus:border-emerald-500'
                        : 'bg-white border-slate-200 text-slate-800 focus:border-emerald-500'
                    }`}
                  />
                </div>

                {/* Potongan Harga */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold">
                    Potongan Harga (Rp) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={discount}
                    onChange={(e) =>
                      setDiscount(formatThousandSeparator(e.target.value))
                    }
                    placeholder="Contoh: 20.000"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none transition tabular-nums ${
                      isDarkMode
                        ? 'bg-[#16171d] border-[#2e303a] text-white focus:border-emerald-500'
                        : 'bg-white border-slate-200 text-slate-800 focus:border-emerald-500'
                    }`}
                  />
                </div>

                {/* Status Campaign */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold">
                    Status Campaign <span className="text-rose-500">*</span>
                  </label>
                  <div
                    className={`w-full h-[42px] flex items-center justify-between px-3.5 rounded-xl border ${
                      isDarkMode
                        ? 'bg-[#16171d] border-[#2e303a]'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <span className="text-sm font-medium">
                      {isActive ? 'Aktif' : 'Nonaktif'}
                    </span>

                    <Switch
                      checked={isActive}
                      onCheckedChange={setIsActive}
                      style={{
                        backgroundColor: isActive ? '#0d8a6a' : '#e11d48',
                      }}
                      className="cursor-pointer shadow-2xs transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div
            className={`flex items-center justify-end gap-2.5 px-6 py-4 border-t ${
              isDarkMode
                ? 'bg-[#16171d]/40 border-[#2e303a]'
                : 'bg-slate-50/70 border-slate-100'
            }`}
          >
            <Button
              type="button"
              onClick={onClose}
              className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl px-5 h-10 text-xs font-semibold cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-5 h-10 text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              Simpan
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}