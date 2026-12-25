import { useCallback, useEffect, useState } from "react";

import {
  canZipBackup,
  createZipBackup,
  exportJson,
  importJson,
  listHistory,
  resetDb,
  storageInfo
} from "../lib/storage.js";

const formatWaktu = value => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};

export default function Backup({ db, saveDb, applyDb }) {
  const [info, setInfo] = useState(null);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipProgress, setZipProgress] = useState("");
  const [history, setHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const loadHistory = useCallback(() => {
    listHistory(20).then(rows => {
      setHistory(rows);
      setHistoryLoaded(true);
    });
  }, []);

  useEffect(() => {
    storageInfo().then(setInfo);
    loadHistory();
  }, [loadHistory]);

  const doExport = async () => {
    const ok = await exportJson(db);
    if (ok) alert("Backup JSON berhasil disimpan.");
  };

  const doImport = async () => {
    if (!confirm("Impor JSON akan mengganti data saat ini. Lanjutkan?")) return;

    try {
      const imported = await importJson();
      if (!imported) return;

      await saveDb(imported);
      alert("Data berhasil diimpor.");
      loadHistory();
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
    if (zipBusy) return;

    setZipBusy(true);
    setZipProgress("Menyiapkan backup…");
    try {
      const result = await createZipBackup(db, (done, total) =>
        setZipProgress(total ? `Memproses gambar ${done}/${total}…` : "Menyiapkan backup…")
      );
      const skipped = result.skipped
        ? ` ${result.skipped} gambar tidak dapat diunduh dan dilewati.`
        : "";
      alert(`Backup ZIP lengkap berhasil dibuat (${result.images} gambar).${skipped}`);
    } catch (err) {
      alert("Gagal membuat backup ZIP: " + (err.message || err));
    } finally {
      setZipBusy(false);
      setZipProgress("");
    }
  };

  const doOpenFolder = async () => {
    alert(
      "Data disimpan di Supabase (cloud) dan foto di Supabase Storage, jadi tidak ada folder lokal yang bisa dibuka. Gunakan Export JSON atau Backup ZIP untuk menyimpan cadangan."
    );
  };

  const doReset = async () => {
    if (!confirm("Reset database ke data awal? Semua data input dan gambar akan hilang.")) return;

    try {
      const fresh = await resetDb();
      applyDb?.(fresh);
      alert("Database sudah direset.");
      loadHistory();
    } catch (err) {
      alert("Gagal mereset database: " + (err.message || err));
    }
  };

  return (
    <>
      <div className="card">
        <h2>Backup, Impor dan Lokasi Data</h2>

        <div className="toolbar">
          <button className="btn" type="button" onClick={doExport}>
            Export JSON
          </button>
          <button className="btn sec editor-only" type="button" onClick={doImport}>
            Import JSON
          </button>
          <button className="btn sec" type="button" onClick={doZip} disabled={zipBusy}>
            {zipBusy ? "Membuat Backup ZIP…" : "Backup ZIP Lengkap"}
          </button>
          <button className="btn sec" type="button" onClick={doOpenFolder}>
            Buka Folder Data
          </button>
          <button className="btn dan editor-only" type="button" onClick={doReset}>
            Reset Database
          </button>
        </div>
        {zipProgress && <p className="muted">{zipProgress}</p>}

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

        <p className="muted" style={{ marginTop: 12 }}>
          Export JSON hanya berisi data dan link gambar. Backup ZIP menyertakan file gambar yang
          dapat diunduh, kecuali link luar yang menolak unduhan.
        </p>
      </div>

      <div className="card">
        <h2>Riwayat Perubahan</h2>
        {!historyLoaded ? (
          <p className="muted">Memuat riwayat…</p>
        ) : history.length === 0 ? (
          <p className="muted">Belum ada riwayat perubahan.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Ringkasan</th>
                </tr>
              </thead>
              <tbody>
                {history.map(row => (
                  <tr key={row.id}>
                    <td>{formatWaktu(row.changed_at)}</td>
                    <td>{row.changed_by_email || "-"}</td>
                    <td>{row.summary || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
