import React, { useRef, useState } from 'react';
import { exportBackup, importBackup } from '../services/backupService';

export const BackupManager: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    setBusy(true);
    setError(null);
    try {
      await exportBackup();
      alert('Backup exported successfully!');
    } catch (err: any) {
      setError(err.message || 'Export failed');
    }
    setBusy(false);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Importing will OVERWRITE all existing data (papers, themes, settings).\nAre you sure you want to continue?')) {
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await importBackup(file);
      alert('Import successful! Please restart the app for all changes to take effect.');
      window.location.reload();
    } catch (err: any) {
      setError(err.message || 'Import failed');
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold text-gray-700">
        <i className="fas fa-database text-green-500 mr-2"></i>Backup & Restore
      </h3>

      {error && (
        <div className="p-3 bg-red-100 text-red-600 rounded-lg text-sm flex items-center">
          <i className="fas fa-exclamation-circle mr-2"></i>{error}
        </div>
      )}

      <div className="bg-white rounded-xl border-2 border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-gray-700">Export Backup</p>
            <p className="text-sm text-gray-500">Download all papers, themes, and settings as a ZIP file.</p>
          </div>
          <button
            onClick={handleExport}
            disabled={busy}
            className="px-5 py-2 rounded-xl bg-green-500 text-white font-bold hover:bg-green-600 disabled:opacity-50"
          >
            {busy ? <><i className="fas fa-spinner fa-spin mr-1"></i>Exporting...</> : <><i className="fas fa-download mr-1"></i>Export</>}
          </button>
        </div>

        <hr className="border-gray-100" />

        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-gray-700">Import Backup</p>
            <p className="text-sm text-gray-500">Restore from a previous backup ZIP. <span className="text-red-500 font-bold">Overwrites all current data.</span></p>
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="px-5 py-2 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 disabled:opacity-50"
          >
            {busy ? <><i className="fas fa-spinner fa-spin mr-1"></i>Importing...</> : <><i className="fas fa-upload mr-1"></i>Import</>}
          </button>
          <input ref={fileRef} type="file" accept=".zip" className="hidden" onChange={handleImport} />
        </div>
      </div>
    </div>
  );
};
