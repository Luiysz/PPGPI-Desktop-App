import { useEffect, useState } from "react";

import { isLink } from "../lib/db.js";

const DEFAULT_IMAGE = import.meta.env.BASE_URL + "imanuel.png";

// Accept links typed with or without a protocol, and turn common Google Drive
// share links into direct image links that an <img> tag can load.
export function normalizeImageLink(value) {
  let link = (value || "").trim();
  if (!link) return "";

  if (link.startsWith("//")) link = "https:" + link;
  else if (!/^https?:\/\//i.test(link)) link = "https://" + link;

  try {
    const url = new URL(link);

    if (/(^|\.)drive\.google\.com$/i.test(url.hostname)) {
      const match = url.pathname.match(/\/file\/d\/([^/]+)/);
      const id = match ? match[1] : url.searchParams.get("id");
      if (id) return `https://lh3.googleusercontent.com/d/${id}=w1600`;
    }
  } catch {
    /* Keep the original text; isLink will reject it. */
  }

  return link;
}

export default function Beranda({ db, editor, saveDb, onNavigate }) {
  const beranda = db.beranda || {};
  const image = normalizeImageLink(beranda.gambar);
  const [failedImage, setFailedImage] = useState("");
  const [moto, setMoto] = useState(beranda.moto || "");
  const [gambar, setGambar] = useState(beranda.gambar || "");
  const [saving, setSaving] = useState(false);
  const [failedPreview, setFailedPreview] = useState("");

  useEffect(() => {
    setMoto(beranda.moto || "");
    setGambar(beranda.gambar || "");
    setFailedImage("");
  }, [beranda.moto, beranda.gambar]);

  const previewSrc = normalizeImageLink(gambar);
  const previewValid = isLink(previewSrc);
  const previewBroken = previewValid && failedPreview === previewSrc;
  const imageSrc = image && failedImage !== image ? image : DEFAULT_IMAGE;

  const submit = async event => {
    event.preventDefault();
    if (saving) return;

    const link = normalizeImageLink(gambar);
    if (link && !isLink(link)) {
      alert("Link gambar harus berupa alamat gambar, misalnya https://contoh.com/foto.jpg.");
      return;
    }

    setSaving(true);
    try {
      await saveDb({ ...db, beranda: { ...beranda, moto: moto.trim(), gambar: link } });
    } catch {
      /* saveDb displays the error. */
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="beranda-hero">
        <div className="beranda-media">
          <img
            src={imageSrc}
            alt="Gedung Gereja GPI Papua Jemaat Imanuel Danaweria"
            referrerPolicy="no-referrer"
            onError={() => {
              if (image && failedImage !== image) setFailedImage(image);
            }}
          />
          <span className="beranda-media-tag">PPGPI · JEMAAT IMANUEL DANAWERIA</span>
        </div>

        <div className="beranda-copy">
          <div className="beranda-kicker">BERANDA</div>
          <h1>PPGPI</h1>
          <p className="beranda-church">Jemaat Imanuel Danaweria</p>

          <div className="moto-box">
            <span className="moto-label">MOTO / VISI GEREJA</span>
            <p className={"moto-text" + (beranda.moto ? "" : " is-empty")}>
              {beranda.moto || "Moto atau visi gereja belum diisi admin."}
            </p>
          </div>

          <div className="beranda-actions">
            <button className="btn" type="button" onClick={() => onNavigate("jadwal")}>
              Cek Jadwal Ibadah
            </button>
            <button className="btn sec" type="button" onClick={() => onNavigate("dokumentasi")}>
              Dokumentasi
            </button>
          </div>
        </div>
      </div>

      {editor && (
        <form className="card editor-only beranda-edit" onSubmit={submit}>
          <h2>Pengaturan Beranda</h2>
          <p className="muted">Teks dan gambar ini tampil di halaman Beranda.</p>

          <div className="fld">
            <label htmlFor="beranda-moto">Moto / Visi Gereja</label>
            <textarea
              id="beranda-moto"
              rows="4"
              value={moto}
              placeholder="Tulis moto atau visi gereja"
              onChange={event => setMoto(event.target.value)}
            />
          </div>

          <div className="fld">
            <label htmlFor="beranda-gambar">Link gambar beranda</label>
            <input
              id="beranda-gambar"
              type="text"
              inputMode="url"
              value={gambar}
              placeholder="https://contoh.com/foto-gereja.jpg"
              onChange={event => setGambar(event.target.value)}
            />
            <p className="muted" style={{ marginTop: 4 }}>
              Tempel link gambar (jpg, png, webp) atau link Google Drive. Kosongkan untuk memakai
              gambar bawaan.
            </p>
            {previewValid && (
              <div className="beranda-link-preview">
                {!previewBroken && (
                  <img
                    src={previewSrc}
                    alt="Pratinjau gambar beranda"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedPreview(previewSrc)}
                  />
                )}
                {previewBroken && (
                  <span className="muted">
                    Gambar tidak dapat dimuat. Pastikan link langsung mengarah ke file gambar.
                  </span>
                )}
              </div>
            )}
          </div>

          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </form>
      )}
    </>
  );
}
