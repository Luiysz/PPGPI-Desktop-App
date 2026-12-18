import { useEffect, useState } from "react";

import {
  canZipBackup,
  createZipBackup,
  exportJson,
  hydrate,
  importJson,
  openStorageFolder,
  resetDb,
  storageInfo
} from "../lib/storage.js";

export default function Backup({ db, saveDb }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    storageInfo().then(setInfo);
  }, []);

  const doExport = async () => {
    const ok = await exportJson(db);
    if (ok) alert("Backup JSON berhasil disimpan.");
  };

  const doImport = async () => {
    if (!confirm("Impor JSON akan mengganti data saat ini. Lanjutkan?")) return;

    try {
      const imported = await importJson();
      if (!imported) return;

      await hydrate(imported);
      await saveDb(imported);
      alert("Data berhasil diimpor.");
    } catch (err) {
      alert("Gagal mengimpor data: " + (err.message || err));
    }
  };

  const doZip = async () => {
    if (!canZipBackup) {
      return alert(
        "Backup ZIP lengkap tidak tersedia di mode web. Gunakan Export JSON untuk menyimpan cadangan data."
      );
    }

    const ok = await createZipBackup();
    if (ok) alert("Backup ZIP lengkap berhasil dibuat.");
  };

  const doOpenFolder = async () => {
    const ok = await openStorageFolder();
    if (!ok) {
      alert(
        "Data disimpan di Supabase (cloud) dan foto di Supabase Storage, jadi tidak ada folder lokal yang bisa dibuka. Gunakan Export JSON untuk menyimpan cadangan."
      );
    }
  };

  const doReset = async () => {
    if (!confirm("Reset database ke data awal? Semua data input akan hilang.")) return;

    const fresh = await resetDb();
    await saveDb(fresh);
    alert("Database sudah direset.");
  };

  return (
    <div className="card">
      <h2>Backup, Impor dan Lokasi Data</h2>

      <div className="toolbar">
        <button className="btn" type="button" onClick={doExport}>
          Export JSON
        </button>
        <button className="btn sec editor-only" type="button" onClick={doImport}>
          Import JSON
        </button>
        <button className="btn sec" type="button" onClick={doZip}>
          Backup ZIP Lengkap
        </button>
        <button className="btn sec" type="button" onClick={doOpenFolder}>
          Buka Folder Data
        </button>
        <button className="btn dan editor-only" type="button" onClick={doReset}>
          Reset Database
        </button>
      </div>

      <div className="alert">
        <b>Lokasi penyimpanan:</b>
        <div id="storageInfo" style={{ marginTop: 8, wordBreak: "break-all" }}>
          {info ? (
            <>
              Folder utama: {info.baseDir}
              <br />
              Database: {info.dbFile}
              <br />
              Foto: {info.photoDir}
              <br />
              Logo: {info.logoDir}
              <br />
              Backup: {info.backupDir}
            </>
          ) : (
            "Memuat informasi penyimpanan…"
          )}
        </div>
      </div>
    </div>
  );
}
