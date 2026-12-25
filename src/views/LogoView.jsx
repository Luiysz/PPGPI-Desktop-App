import { useEffect, useState } from "react";

import { isLink } from "../lib/db.js";
import { imageSrc, removeImages, selectLogo } from "../lib/storage.js";

export default function LogoView({ db, saveDb }) {
  const settings = db.settings;
  const logoUrl = settings.logoPath
    ? imageSrc({ path: settings.logoPath })
    : settings.logo || "";
  const currentLink = isLink(settings.logoPath)
    ? settings.logoPath
    : isLink(settings.logo)
      ? settings.logo
      : "";
  const [link, setLink] = useState(currentLink);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setLink(currentLink);
  }, [currentLink]);

  const change = async patch => {
    const oldLogo = settings.logoPath;
    await saveDb({ ...db, settings: { ...settings, ...patch } });

    // Hapus file logo lama di Storage setelah logo baru tersimpan.
    if (patch.logoPath !== undefined && oldLogo && oldLogo !== patch.logoPath) {
      await removeImages([oldLogo]);
    }
  };

  const uploadLogo = async () => {
    if (uploading) return;
    setUploading(true);
    try {
      const stored = await selectLogo();
      if (stored) await change({ logoPath: stored.path, logo: "" });
    } catch (err) {
      alert("Gagal mengunggah logo: " + (err.message || err));
    } finally {
      setUploading(false);
    }
  };

  const saveAll = async () => {
    const value = link.trim();
    if (value && !isLink(value)) {
      alert("Link logo harus diawali http:// atau https://.");
      return;
    }
    await change({ logoPath: value, logo: "" });
  };

  const removeLogo = async () => {
    if (!confirm("Hapus logo dari tampilan aplikasi?")) return;
    await change({ logo: "", logoPath: "" });
  };

  const setSize = (key, min, max) => async event => {
    const value = Math.min(max, Math.max(min, Number(event.target.value) || min));
    await change({ [key]: value });
  };

  return (
    <div className="card">
      <h2>Pengaturan Logo</h2>

      <div className="row">
        <div>
          <label htmlFor="logo-link">Link Logo</label>
          <input
            id="logo-link"
            type="text"
            inputMode="url"
            placeholder="https://contoh.com/logo.png"
            value={link}
            onChange={event => setLink(event.target.value)}
          />
        </div>

        <div>
          <label>Posisi Logo PDF</label>
          <select
            value={settings.logoPosition || "center"}
            onChange={event => change({ logoPosition: event.target.value })}
          >
            <option value="center">Tengah</option>
            <option value="left">Kiri</option>
            <option value="right">Kanan</option>
          </select>
        </div>

        <div>
          <label>Ukuran Logo Web</label>
          <input
            type="number"
            min="30"
            max="140"
            value={settings.logoWebSize || 60}
            onChange={setSize("logoWebSize", 30, 140)}
          />
        </div>

        <div>
          <label>Ukuran Logo PDF</label>
          <input
            type="number"
            min="40"
            max="180"
            value={settings.logoPrintSize || 90}
            onChange={setSize("logoPrintSize", 40, 180)}
          />
        </div>
      </div>

      {logoUrl && (
        <div className="logo-preview">
          <img src={logoUrl} alt="Logo saat ini" />
        </div>
      )}

      <div className="toolbar" style={{ marginTop: 14 }}>
        <button className="btn sec" type="button" onClick={uploadLogo} disabled={uploading}>
          {uploading ? "Mengunggah Logo…" : "Unggah Logo"}
        </button>
        <button className="btn dan" type="button" onClick={removeLogo}>
          Hapus Logo
        </button>
        <button className="btn sec" type="button" onClick={saveAll}>
          Simpan Pengaturan
        </button>
      </div>

      <div className="alert" style={{ marginTop: 14 }}>
        Logo diambil dari link gambar dan otomatis tampil pada bagian atas PDF.
      </div>
    </div>
  );
}
