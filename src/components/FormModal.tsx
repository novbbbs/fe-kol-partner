import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Button } from './ui/button';
import {
  Search,
  ChevronDown,
  Check,
  Plus,
  Pencil,
  Save,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DatePicker } from './ui/date-picker';
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from './ui/alert';

export interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'select' | 'date' | 'number-only' | 'currency' | 'textarea' | 'switch';
  options?: any[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
  value?: any;
  defaultValue?: any;
  onChange?: (
    val: any,
    updateFormValue?: (field: string, val: any) => void
  ) => void;
}

interface FormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess: (
    formData: Record<string, any>
  ) => Promise<void> | void;
  initialData?: Record<string, any> | null;
  titleCreate?: string;
  titleEdit?: string;
  fields: FieldConfig[];
  isDarkMode?: boolean;
  customFooterButtons?: React.ReactNode;
}

function isTruthyStatus(val: any): boolean {
  return (
    val === 1 ||
    val === '1' ||
    val === true ||
    String(val || '').toLowerCase().trim() === 'active' ||
    String(val || '').toLowerCase().trim() === 'aktif'
  );
}

function formatThousandSeparator(val: any): string {
  const digits = String(val ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

/* =========================================================
   SEARCHABLE SELECT (REUSABLE)
========================================================= */

function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Pilih opsi...',
  isDarkMode = false,
  disabled = false,
}: {
  options: any[];
  value: any;
  onChange: (val: any) => void;
  placeholder?: string;
  isDarkMode?: boolean;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
    }
  }, [disabled]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(
          event.target as Node
        )
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener(
      'mousedown',
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        'mousedown',
        handleClickOutside
      );
    };
  }, []);

  const normalizedOptions = (
    Array.isArray(options) ? options : []
  ).map((opt) => {
    if (!opt && opt !== 0) {
      return {
        label: '',
        value: '',
      };
    }

    if (
      typeof opt === 'string' ||
      typeof opt === 'number'
    ) {
      return {
        label: String(opt),
        value: opt,
      };
    }

    const label =
      opt.label !== undefined
        ? opt.label
        : opt.name || opt.text || '';

    const val =
      opt.value !== undefined
        ? opt.value
        : opt.id !== undefined
        ? opt.id
        : label;

    return {
      label: String(label),
      value: val,
    };
  });

  const selectedOption = normalizedOptions.find(
    (opt) => {
      if (
        value !== undefined &&
        value !== null &&
        value !== ''
      ) {
        const valStr =
          typeof value === 'object'
            ? String(
                value.value !== undefined
                  ? value.value
                  : value.label || ''
              )
            : String(value);

        return (
          String(opt.value)
            .trim()
            .toLowerCase() ===
            valStr.trim().toLowerCase() ||
          String(opt.label)
            .trim()
            .toLowerCase() ===
            valStr.trim().toLowerCase()
        );
      }

      return false;
    }
  );

  const filteredOptions = normalizedOptions
    .filter((opt) =>
      opt.label
        .toLowerCase()
        .includes(
          (searchQuery || '').toLowerCase()
        )
    )
    .sort((a, b) => {
      const isPlaceholderA =
        a.value === '' ||
        a.label.toLowerCase().includes('pilih');
      const isPlaceholderB =
        b.value === '' ||
        b.label.toLowerCase().includes('pilih');

      if (isPlaceholderA) return -1;
      if (isPlaceholderB) return 1;

      return 0;
    });

  return (
    <div
      className="relative w-full text-sm"
      ref={dropdownRef}
    >
      <div
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
        className={`w-full h-10 px-3.5 rounded-lg border flex items-center justify-between transition uppercase ${
          disabled
            ? isDarkMode
              ? 'bg-[#121318] border-[#262832] text-slate-500 cursor-not-allowed opacity-70'
              : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-80'
            : isDarkMode
            ? 'bg-[#16171d] border-[#2e303a] text-white cursor-pointer'
            : 'bg-white border-slate-200 text-slate-800 shadow-2xs cursor-pointer'
        }`}
      >
        <span
          className={
            selectedOption
              ? 'uppercase truncate font-medium'
              : 'text-slate-400 truncate normal-case font-medium'
          }
        >
          {selectedOption
            ? selectedOption.label
            : placeholder}
        </span>

        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </div>

      {isOpen && !disabled && (
        <div
          className={`absolute left-0 right-0 top-full mt-1.5 rounded-lg border shadow-xl z-50 overflow-hidden backdrop-blur-md ${
            isDarkMode
              ? 'bg-[#1f2028] border-[#2e303a] text-white'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          <div className="p-2 border-b border-slate-100 dark:border-[#2e303a] flex items-center gap-2 bg-slate-50/50 dark:bg-[#16171d]/50">
            <Search className="w-4 h-4 text-slate-400 ml-1" />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) =>
                setSearchQuery(e.target.value)
              }
              placeholder="Cari..."
              className="w-full bg-transparent outline-none text-sm placeholder-slate-400 font-medium"
              autoFocus
            />
          </div>

          <div className="max-h-48 overflow-y-auto p-1 space-y-0.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, idx) => {
                const isSelected =
                  selectedOption &&
                  String(selectedOption.value)
                    .trim()
                    .toLowerCase() ===
                    String(opt.value)
                      .trim()
                      .toLowerCase();

                const isPlaceholderItem =
                  opt.value === '' ||
                  opt.label.toLowerCase().includes('pilih');

                return (
                  <div
                    key={
                      opt.value !== undefined
                        ? String(opt.value)
                        : idx
                    }
                    onClick={() => {
                      onChange(opt.value !== '' ? opt.value : '');
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`px-3.5 py-2.5 rounded-md flex items-center justify-between cursor-pointer transition text-sm ${
                      isPlaceholderItem
                        ? 'normal-case text-slate-400 hover:bg-slate-100 dark:hover:bg-[#262833]'
                        : isSelected
                        ? 'bg-emerald-600 text-white font-semibold uppercase'
                        : 'uppercase hover:bg-slate-100 dark:hover:bg-[#262833]'
                    }`}
                  >
                    <span className="truncate">
                      {opt.label}
                    </span>

                    {isSelected && (
                      <Check className="w-4 h-4 shrink-0 text-white" />
                    )}
                  </div>
                );
              })
            ) : (
              <div className="p-3 text-center text-slate-400 text-sm">
                Tidak ada hasil ditemukan
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   BASE FORM MODAL TEMPLATE
========================================================= */

export default function FormModal({
  isOpen,
  onClose,
  onSubmitSuccess,
  initialData = null,
  titleCreate = 'Tambah Data Baru',
  titleEdit = 'Edit Data',
  fields,
  isDarkMode = false,
  customFooterButtons,
}: FormModalProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const prevIsOpenRef = useRef(false);
  const isEditMode = Boolean(initialData);

  useEffect(() => {
    const justOpened = isOpen && !prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (!isOpen) return;
    if (!justOpened && !initialData) return;

    setValidationError(null);

    if (initialData) {
      const hydratedData: Record<string, any> = { ...initialData };
      fields.forEach((field) => {
        if (field.type === 'currency' && hydratedData[field.name] !== undefined && hydratedData[field.name] !== null) {
          hydratedData[field.name] = formatThousandSeparator(hydratedData[field.name]);
        }
      });
      setFormData(hydratedData);
    } else {
      const initialValues: Record<string, any> = {};

      fields.forEach((field) => {
        if (field.defaultValue !== undefined) {
          initialValues[field.name] =
            field.type === 'currency'
              ? formatThousandSeparator(field.defaultValue)
              : field.defaultValue;
        } else if (field.value !== undefined) {
          initialValues[field.name] =
            field.type === 'currency'
              ? formatThousandSeparator(field.value)
              : field.value;
        } else if (field.type === 'switch') {
          initialValues[field.name] = 1;
        } else {
          initialValues[field.name] = '';
        }
      });

      setFormData(initialValues);
    }
  }, [isOpen, initialData]);

  const updateFormValue = (fieldName: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
  };

  const handleChange = (field: FieldConfig, value: any) => {
    if (field.disabled) return;
    setValidationError(null);
    let newValue = value;

    if (field.type === 'currency') {
      const rawDigits = String(newValue).replace(/\D/g, '');
      const maxLen = field.maxLength || 15;
      const trimmedDigits = rawDigits.slice(0, maxLen);
      newValue = formatThousandSeparator(trimmedDigits);
    } else if (
      field.type === 'number-only' ||
      field.name === 'whatsapp'
    ) {
      newValue = String(newValue).replace(/\D/g, '');
      const maxLen = field.maxLength || 15;
      if (newValue.length > maxLen) {
        newValue = newValue.slice(0, maxLen);
      }
    }

    setFormData((prev) => ({
      ...prev,
      [field.name]: newValue,
    }));

    if (typeof field.onChange === 'function') {
      field.onChange(newValue, updateFormValue);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Validasi seluruh field wajib (required: true)
    const hasEmptyRequired = fields.some((field) => {
      if (!field.required || field.disabled) return false;
      const val = formData[field.name];
      return val === undefined || val === null || String(val).trim() === '';
    });

    if (hasEmptyRequired) {
      toast.error('Gagal menyimpan data', {
        description: 'Semua field formulir wajib diisi dengan lengkap.',
      });
      return;
    }

    // Bersihkan pemisah titik untuk field bertipe 'currency' sebelum dikirim ke parent
    const sanitizedFormData: Record<string, any> = { ...formData };
    fields.forEach((field) => {
      if (field.type === 'currency') {
        const rawDigits = String(sanitizedFormData[field.name] ?? '').replace(/\D/g, '');
        sanitizedFormData[field.name] = rawDigits ? Number(rawDigits) : 0;
      }
    });

    try {
      setIsSubmitting(true);
      await onSubmitSuccess(sanitizedFormData);
      setIsSubmitting(false);
    } catch (error: any) {
      console.error('Gagal menyimpan form:', error);
      toast.error('Gagal menyimpan data', {
        description:
          error?.response?.data?.message ||
          'Terjadi kesalahan saat memproses formulir.',
      });
      setIsSubmitting(false);
    }
  };

  const isSimpleForm = fields.length <= 2;

  const disabledInputClass = isDarkMode
    ? 'bg-[#121318] border-[#262832] text-slate-500 cursor-not-allowed opacity-70'
    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-80';

  const activeInputClass = isDarkMode
    ? 'bg-[#16171d] border-[#2e303a] text-white'
    : 'bg-white border-slate-200 text-slate-800';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        style={{
          width: '94vw',
          maxWidth: isSimpleForm ? '540px' : '980px',
          backgroundColor: isDarkMode ? '#1f2028' : '#ffffff',
        }}
        className={`rounded-xl border-0 p-0 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden ${
          isDarkMode
            ? 'dark bg-[#1f2028] text-white'
            : 'bg-white text-slate-800'
        }`}
      >
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-[#2e303a] shrink-0">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold border ${
                isEditMode
                  ? 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400'
                  : 'bg-emerald-600/10 text-emerald-600 border-emerald-600/20'
              }`}
            >
              {isEditMode ? (
                <Pencil className="w-5 h-5" />
              ) : (
                <Plus className="w-5 h-5" />
              )}
            </div>

            <DialogHeader className="space-y-0.5 text-left">
              <DialogTitle className="text-base font-bold tracking-tight">
                {isEditMode ? titleEdit : titleCreate}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                {isEditMode
                  ? 'Perbarui informasi data yang sudah ada.'
                  : 'Masukkan data baru ke dalam sistem.'}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700">
            {validationError && (
              <Alert
                variant="destructive"
                className="rounded-lg bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 py-3 px-4 text-sm"
              >
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <AlertTitle className="text-sm font-bold">
                  Peringatan Validasi
                </AlertTitle>
                <AlertDescription className="text-sm opacity-90">
                  {validationError}
                </AlertDescription>
              </Alert>
            )}

            <div
              className={`px-5 py-4 sm:px-6 sm:py-5 rounded-lg border ${
                isDarkMode
                  ? 'bg-[#16171d]/60 border-[#2e303a]'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div
                className={`grid ${
                  isSimpleForm
                    ? 'grid-cols-1 gap-y-3'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-5 gap-y-3.5'
                }`}
              >
                {fields.map((field) => {
                  const isTextarea = field.type === 'textarea';
                  const isSwitch = field.type === 'switch';
                  const isDisabled = Boolean(field.disabled);
                  const fieldValue =
                    formData[field.name] !== undefined &&
                    formData[field.name] !== null
                      ? formData[field.name]
                      : '';

                  if (isSwitch) {
                    const checked = isTruthyStatus(fieldValue);

                    return (
                      <div
                        key={field.name}
                        className="space-y-1 relative"
                      >
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                          {field.label}
                          {field.required && (
                            <span className="text-rose-500 ml-0.5">*</span>
                          )}
                        </label>

                        <div
                          className={`h-10 px-3.5 rounded-lg border flex items-center justify-between ${
                            isDisabled
                              ? disabledInputClass
                              : activeInputClass
                          }`}
                        >
                          <span className="text-sm font-semibold">
                            {checked ? 'Aktif' : 'Nonaktif'}
                          </span>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={checked}
                            disabled={isDisabled}
                            onClick={() =>
                              handleChange(field, checked ? 0 : 1)
                            }
                            style={{
                              backgroundColor: checked ? '#0d8a6a' : '#e11d48',
                            }}
                            className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                                checked ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={field.name}
                      className={`space-y-1 relative ${
                        isTextarea ? 'lg:col-span-2' : ''
                      }`}
                    >
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                        {field.label}
                        {field.required && (
                          <span className="text-rose-500 ml-0.5">*</span>
                        )}
                      </label>

                      {field.type === 'date' ? (
                        <div
                          className={
                            isDisabled
                              ? 'pointer-events-none opacity-65 select-none rounded-lg'
                              : ''
                          }
                        >
                          <DatePicker
                            value={fieldValue}
                            onChange={(dateString) =>
                              handleChange(field, dateString)
                            }
                            placeholder={
                              field.placeholder || 'DD MM YYYY'
                            }
                            isDarkMode={isDarkMode}
                          />
                        </div>
                      ) : field.type === 'select' ? (
                        <SearchableSelect
                          options={field.options || []}
                          value={fieldValue}
                          onChange={(val) =>
                            handleChange(field, val)
                          }
                          placeholder={
                            field.placeholder || `Pilih ${field.label}`
                          }
                          isDarkMode={isDarkMode}
                          disabled={isDisabled}
                        />
                      ) : isTextarea ? (
                        <textarea
                          rows={3}
                          required={field.required}
                          disabled={isDisabled}
                          readOnly={isDisabled}
                          value={fieldValue}
                          onChange={(e) =>
                            handleChange(field, e.target.value)
                          }
                          placeholder={
                            field.placeholder ||
                            `Masukkan ${field.label}`
                          }
                          className={`w-full p-3 rounded-lg border text-sm outline-none transition resize-none font-medium ${
                            isDisabled
                              ? disabledInputClass
                              : activeInputClass
                          }`}
                        />
                      ) : (
                        <input
                          type="text"
                          inputMode={
                            field.type === 'number-only' ||
                            field.type === 'currency' ||
                            field.name === 'whatsapp'
                              ? 'numeric'
                              : 'text'
                          }
                          required={field.required}
                          disabled={isDisabled}
                          readOnly={isDisabled}
                          maxLength={field.maxLength || 525}
                          value={fieldValue}
                          onChange={(e) =>
                            handleChange(field, e.target.value)
                          }
                          placeholder={
                            field.placeholder ||
                            `Masukkan ${field.label}`
                          }
                          className={`w-full h-10 px-3.5 rounded-lg border text-sm outline-none transition font-medium ${
                            field.type === 'currency' ? 'tabular-nums' : ''
                          } ${
                            isDisabled
                              ? disabledInputClass
                              : activeInputClass
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: isDarkMode ? '#1f2028' : '#ffffff',
            }}
            className="p-4 px-6 border-t border-slate-200 dark:border-[#2e303a] flex items-center justify-between gap-3 shrink-0 rounded-b-xl"
          >
            <div>{customFooterButtons}</div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                onClick={onClose}
                className="rounded-lg h-10 px-6 text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Batal
              </Button>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg h-10 px-7 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </span>
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}