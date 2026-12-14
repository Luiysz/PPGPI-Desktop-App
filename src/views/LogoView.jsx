import { imageSrc, selectLogo } from "../lib/storage.js";

export default function LogoView({ db, saveDb }) {
  const settings = db.settings;
  const logoUrl = settings.logoPath
    ? imageSrc({ path: settings.logoPath })
    : settings.logo || "";

  const change = async patch => saveDb({ ...db, settings: { ...settings, ...patch } });

  const pickLogo = async () => {
    try {
      const logo = await selectLogo();
      if (!logo) return;

      await change({ logoPath: logo.path, logo: "" });
    } catch (err) {
      alert(err.message || String(err));
    }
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
          <label>Upload/Ganti Logo</label>
          <button className="btn" type="button" onClick={pickLogo}>
            Pilih Logo
          </button>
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
        <button className="btn dan" type="button" onClick={removeLogo}>
          Hapus Logo
        </button>
        <button className="btn sec" type="button" onClick={() => saveDb(db)}>
          Simpan Pengaturan
        </button>
      </div>

      <div className="alert" style={{ marginTop: 14 }}>
        Logo tersimpan di perangkat dan otomatis tampil pada bagian atas PDF.
      </div>
    </div>
  );
}
