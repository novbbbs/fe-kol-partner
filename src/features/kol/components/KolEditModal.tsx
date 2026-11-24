import { useMemo } from 'react';
import FormModal, { type FieldConfig } from '../../../components/FormModal';
import type { Kol } from '../types/kol.type';

interface KolEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess: (formData: Record<string, any>) => void;
  initialData: Kol | null;
  isDarkMode: boolean;
  provinceOptions: { label: string; value: string | number }[];
  cityOptions: { label: string; value: string }[];
  campaignOptions: { label: string; value: string }[];
  onProvinceChange: (provinceName: string, updateFormValue?: any) => void;
  onRegenerate?: (item: Kol) => void;
  onViewDetail?: (item: Kol) => void;
}

const checkActiveStatus = (rawStatus: unknown): boolean => {
  return (
    rawStatus === 1 ||
    rawStatus === '1' ||
    rawStatus === true ||
    String(rawStatus || '').toLowerCase().trim() === 'active' ||
    String(rawStatus || '').toLowerCase().trim() === 'aktif'
  );
};

export default function KolEditModal({
  isOpen,
  onClose,
  onSubmitSuccess,
  initialData,
  isDarkMode,
  provinceOptions,
  cityOptions,
  campaignOptions,
  onProvinceChange,
}: KolEditModalProps) {
  const normalizedInitialData = useMemo(() => {
    if (!initialData) return null;

    return {
      ...initialData,
      status: checkActiveStatus(initialData.status) ? 1 : 0,
    };
  }, [initialData]);

  const editFields: FieldConfig[] = useMemo(() => {
    return [
      { name: 'name', label: 'Name', placeholder: 'Masukkan Name', required: true },
      { name: 'username', label: 'Username', placeholder: 'Masukkan Username', required: true },
      {
        name: 'whatsapp',
        label: 'Whatsapp',
        placeholder: 'Masukkan Whatsapp (11-14 digit)',
        type: 'number-only',
        minLength: 11,
        maxLength: 14,
        required: true,
      },
      {
        name: 'province_name',
        label: 'Provinsi',
        type: 'select',
        options: provinceOptions,
        required: true,
        onChange: (selectedVal: any, updateFormValue?: any) => {
          const provName =
            typeof selectedVal === 'object' && selectedVal !== null
              ? String(selectedVal.value || selectedVal.label || '')
              : String(selectedVal || '');

          onProvinceChange(provName, updateFormValue);
        },
      },
      {
        name: 'city_name',
        label: 'Kota Asal',
        type: 'select',
        options: cityOptions,
        required: true,
      },
      {
        name: 'type',
        label: 'Type (Campaign)',
        type: 'select',
        options: campaignOptions,
        required: true,
      },
      {
        name: 'campaign_start_date',
        label: 'Mulai Campaign',
        type: 'date',
        required: true,
      },
      {
        name: 'campaign_end_date',
        label: 'Selesai Campaign',
        type: 'date',
        required: true,
      },
      {
        name: 'status',
        label: 'Status KOL',
        type: 'switch',
        required: true,
      },
    ];
  }, [provinceOptions, cityOptions, campaignOptions, onProvinceChange]);

  const handleFormSubmitWithStatus = (formData: Record<string, any>) => {
    const resolvedActive =
      formData.status !== undefined
        ? checkActiveStatus(formData.status)
        : checkActiveStatus(initialData?.status);

    onSubmitSuccess({
      ...formData,
      status: resolvedActive ? 1 : 0,
    });
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      onSubmitSuccess={handleFormSubmitWithStatus}
      initialData={normalizedInitialData}
      titleCreate="Tambah Data KOL"
      titleEdit="Edit Data KOL"
      fields={editFields}
      isDarkMode={isDarkMode}
    />
  );
}