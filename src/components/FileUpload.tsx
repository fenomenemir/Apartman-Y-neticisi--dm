import React, { useState } from 'react';
import { Upload, FileCheck, AlertCircle, FileText, Loader2 } from 'lucide-react';
import { api } from '../services/api';

interface FileUploadProps {
  onUploadSuccess: (fileUrl: string, fileName: string) => void;
  label?: string;
  accept?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onUploadSuccess,
  label = 'Dekont, Fatura veya Fiş Yükle (JPG, PNG, PDF)',
  accept = '.jpg,.jpeg,.png,.pdf'
}) => {
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('Dosya boyutu en fazla 10MB olabilir.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.uploadFile(file);
      setUploadedFile({ url: res.file_url, name: res.file_name });
      onUploadSuccess(res.file_url, res.file_name);
    } catch (err: any) {
      setError(err.message || 'Dosya yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-slate-400 transition-colors bg-slate-50/50">
        <input
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={loading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />

        {loading ? (
          <div className="flex items-center justify-center space-x-2 py-3 text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-slate-800" />
            <span className="text-sm font-medium">Belge yükleniyor...</span>
          </div>
        ) : uploadedFile ? (
          <div className="flex items-center justify-between p-2 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200">
            <div className="flex items-center space-x-2 overflow-hidden">
              <FileCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-sm font-medium truncate">{uploadedFile.name}</span>
            </div>
            <a
              href={uploadedFile.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded-md font-medium hover:bg-emerald-700 transition-colors shrink-0"
            >
              Görüntüle
            </a>
          </div>
        ) : (
          <div className="py-2 space-y-1">
            <div className="w-10 h-10 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm text-slate-600">
              Dosya seçmek için <span className="font-semibold text-slate-800 underline">tıklayın</span> veya sürükleyin
            </p>
            <p className="text-xs text-slate-400">JPG, PNG veya PDF (Maks. 10MB)</p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center space-x-1.5 text-xs text-rose-600 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
