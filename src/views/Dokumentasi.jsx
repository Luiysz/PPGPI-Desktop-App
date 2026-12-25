import { useMemo, useState } from "react";

import Modal from "../components/Modal.jsx";
import PrintHeader from "../components/PrintHeader.jsx";
import { dateID, isLink, normalizeImageLink, uid } from "../lib/db.js";
import { imageSrc, removeImages, selectPhotos } from "../lib/storage.js";

const blankDoc = () => ({
  tanggal: new Date().toISOString().slice(0, 10),
  uraian: "",
  deskripsi: "",
  keterangan: ""
});

export default function Dokumentasi({ db, saveDb, printPage, logoUrl }) {
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);

  const docs = db.documentation;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();

    return docs
      .filter(doc => {
        const text = (
          doc.uraian +
          " " +
          (doc.deskripsi || "") +
          " " +
          (doc.keterangan || "")
        ).toLowerCase();

        return (
          (!needle || text.includes(needle)) &&
          (!month || (doc.tanggal || "").startsWith(month))
        );
      })
      .slice()
      .sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || ""));
  }, [docs, q, month]);

  const journalList = useMemo(
    () => filtered.slice().sort((a, b) => (a.tanggal || "").localeCompare(b.tanggal || "")),
    [filtered]
  );

  const totalPhotos = docs.reduce((sum, doc) => sum + (doc.photos || []).length, 0);
  const years = new Set(docs.map(doc => (doc.tanggal || "").slice(0, 4)).filter(Boolean)).size;

  const editingDoc = editing && editing !== "new" ? docs.find(doc => doc.id === editing) : null;
  const detailDoc = detailId ? docs.find(doc => doc.id === detailId) : null;

  const saveDoc = async item => {
    const existing = editing === "new" ? null : docs.find(doc => doc.id === editing);
    const next = {
      ...db,
      documentation:
        editing === "new"
          ? [...docs, { ...item, id: uid(), updated: new Date().toISOString() }]
          : docs.map(doc =>
              doc.id === editing ? { ...doc, ...item, updated: new Date().toISOString() } : doc
            )
    };

    await saveDb(next);

    // Hapus file foto lama yang sudah tidak dipakai dokumentasi ini.
    if (existing) {
      const kept = new Set((item.photos || []).map(photo => photo.path));
      await removeImages((existing.photos || []).filter(photo => !kept.has(photo.path)));
    }

    setEditing(null);
  };

  const deleteDoc = async id => {
    const doc = docs.find(d => d.id === id);
    if (!doc) return;
    if (!confirm(`Hapus dokumentasi "${doc.uraian}"?`)) return;

    await saveDb({ ...db, documentation: docs.filter(d => d.id !== id) });
    await removeImages(doc.photos || []);
  };

  const clearFilter = () => {
    setQ("");
    setMonth("");
  };

  const printJournal = () => {
    if (!journalList.length) return alert("Tidak ada dokumentasi untuk dicetak.");
    printPage("dokumentasi");
  };

  const periodLabel = month
    ? "Periode " +
      new Date(month + "-01T00:00:00").toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric"
      })
    : "Dokumentasi seluruh kegiatan";

  return (
    <>
      <PrintHeader
        title="DOKUMENTASI KEGIATAN PPGPI IMANUEL DANAWERIA"
        logoUrl={logoUrl}
        settings={db.settings}
      />

      <div className="doc-screen">
        <div className="stats" style={{ marginBottom: 16 }}>
          <div className="stat">
            <div className="n">{docs.length}</div>
            <div className="l">Total Kegiatan</div>
          </div>
          <div className="stat">
            <div className="n">{totalPhotos}</div>
            <div className="l">Total Foto</div>
          </div>
          <div className="stat">
            <div className="n">{years}</div>
            <div className="l">Tahun Dokumentasi</div>
          </div>
          <div className="stat">
            <div className="n">{filtered.length}</div>
            <div className="l">Ditampilkan</div>
          </div>
        </div>

        <div className="card">
          <div className="toolbar no-print">
            <h2 style={{ border: 0, margin: 0 }}>Dokumentasi Kegiatan</h2>
            <span className="sp" />
            <button className="editor-only btn" type="button" onClick={() => setEditing("new")}>
              + Tambah Dokumentasi
            </button>
            <button className="btn sec" type="button" onClick={printJournal}>
              Cetak Jurnal PDF
            </button>
          </div>

          <div className="toolbar no-print">
            <input
              placeholder="Cari kegiatan..."
              value={q}
              onChange={event => setQ(event.target.value)}
              style={{ maxWidth: 240 }}
            />
            <input
              type="month"
              value={month}
              onChange={event => setMonth(event.target.value)}
              style={{ maxWidth: 180 }}
            />
            <button className="btn sec" type="button" onClick={clearFilter}>
              Tampilkan Semua
            </button>
          </div>

          <div className="doc-grid">
            {filtered.length === 0 && (
              <div className="muted" style={{ gridColumn: "1/-1", textAlign: "center", padding: 28 }}>
                Belum ada dokumentasi.
              </div>
            )}

            {filtered.map(doc => {
              const photos = doc.photos || [];
              const cover = photos[0];

              return (
                <article className="doc-card" key={doc.id}>
                  <div className="doc-cover">
                    {cover ? (
                      <img src={imageSrc(cover)} alt={doc.uraian} referrerPolicy="no-referrer" />
                    ) : (
                      <div className="doc-no-photo">
                        DOKUMENTASI
                        <br />
                        PPGPI IMANUEL DANAWERIA
                      </div>
                    )}
                    {photos.length > 0 && (
                      <span className="doc-photo-count">{photos.length} Foto</span>
                    )}
                  </div>

                  <div className="doc-body">
                    <span className="doc-date">{dateID(doc.tanggal)}</span>
                    <h3>{doc.uraian}</h3>
                    <div className="doc-desc">{doc.deskripsi || "Belum ada deskripsi kegiatan."}</div>
                    {doc.keterangan && (
                      <div className="doc-note">
                        <b>Keterangan:</b> {doc.keterangan}
                      </div>
                    )}

                    <div className="doc-actions no-print">
                      <button className="btn sm" type="button" onClick={() => setDetailId(doc.id)}>
                        Lihat
                      </button>
                      <button className="editor-only btn sm sec" type="button" onClick={() => setEditing(doc.id)}>
                        Edit
                      </button>
                      <button className="editor-only btn sm dan" type="button" onClick={() => deleteDoc(doc.id)}>
                        Hapus
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <div className="journal-entry">
        <div className="journal-title">
          <h2>Jurnal Perjalanan dan Kegiatan</h2>
          <p>
            {periodLabel} · {journalList.length} kegiatan
          </p>
        </div>

        {journalList.map((doc, index) => {
          const photos = doc.photos || [];

          return (
            <article className={"journal-item" + (index === 0 ? " first" : "")} key={doc.id}>
              <div className="journal-date">{dateID(doc.tanggal)}</div>
              <h3>{doc.uraian}</h3>
              <div className="journal-text">
                {doc.deskripsi || "Dokumentasi kegiatan PPGPI Imanuel Danaweria."}
              </div>
              {doc.keterangan && (
                <div className="journal-note">
                  <b>Keterangan:</b>
                  <br />
                  {doc.keterangan}
                </div>
              )}

              {photos.length > 0 && (
                <div className={"journal-photos" + (photos.length === 1 ? " one" : "")}>
                  {photos.map((photo, photoIndex) => (
                    <figure className="journal-photo" key={photo.id || photoIndex}>
                      <img
                        src={imageSrc(photo)}
                        alt={"Dokumentasi " + (photoIndex + 1)}
                        referrerPolicy="no-referrer"
                      />
                    </figure>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {editing && (
        <DocForm
          doc={editingDoc}
          onClose={() => setEditing(null)}
          onSave={saveDoc}
        />
      )}

      {detailDoc && <DocDetail doc={detailDoc} onClose={() => setDetailId(null)} />}
    </>
  );
}

function DocForm({ doc, onClose, onSave }) {
  const [form, setForm] = useState(() => (doc ? { ...doc } : blankDoc()));
  const [photos, setPhotos] = useState(() => doc?.photos || []);
  const [photoLink, setPhotoLink] = useState("");
  const [failedPreview, setFailedPreview] = useState("");
  const [uploading, setUploading] = useState("");

  const set = key => event => setForm({ ...form, [key]: event.target.value });

  const uploadPhotos = async () => {
    if (uploading) return;
    setUploading("Menyiapkan unggahan…");
    try {
      const stored = await selectPhotos((done, total) => {
        setUploading(done >= total ? "Menyelesaikan…" : `Mengunggah foto ${done + 1} dari ${total}…`);
      });
      if (stored.length) setPhotos(current => [...current, ...stored]);
    } catch (err) {
      alert("Gagal mengunggah foto: " + (err.message || err));
    } finally {
      setUploading("");
    }
  };

  const previewSrc = normalizeImageLink(photoLink);
  const previewValid = isLink(previewSrc);
  const previewBroken = previewValid && failedPreview === previewSrc;

  const addPhotoLink = () => {
    const link = normalizeImageLink(photoLink);
    if (!isLink(link)) return alert("Link foto harus diawali http:// atau https://.");
    setPhotos(current => [...current, { id: uid(), path: link }]);
    setPhotoLink("");
    setFailedPreview("");
  };

  const removePhoto = index =>
    setPhotos(current => current.filter((_, i) => i !== index));

  const submit = () => {
    const tanggal = form.tanggal;
    const uraian = form.uraian.trim();

    if (!tanggal) return alert("Tanggal wajib diisi.");
    if (!uraian) return alert("Uraian wajib diisi.");

    let finalPhotos = photos;
    const pendingLink = normalizeImageLink(photoLink);

    if (photoLink.trim()) {
      if (!isLink(pendingLink)) {
        return alert("Link foto harus diawali http:// atau https://.");
      }
      finalPhotos = [...photos, { id: uid(), path: pendingLink }];
    }

    onSave({
      tanggal,
      uraian,
      deskripsi: (form.deskripsi || "").trim(),
      keterangan: (form.keterangan || "").trim(),
      photos: finalPhotos
    });
  };

  return (
    <Modal
      title={doc ? "Edit Dokumentasi Kegiatan" : "Tambah Dokumentasi Kegiatan"}
      onClose={onClose}
      onSave={submit}
    >
      <div className="fld">
        <label>Tanggal Kegiatan</label>
        <input type="date" value={form.tanggal} onChange={set("tanggal")} />
      </div>

      <div className="fld">
        <label>Uraian/Judul Kegiatan</label>
        <input value={form.uraian} onChange={set("uraian")} autoFocus />
      </div>

      <div className="fld">
        <label>Deskripsi Perjalanan/Kegiatan</label>
        <textarea value={form.deskripsi || ""} onChange={set("deskripsi")} />
      </div>

      <div className="fld">
        <label>Keterangan</label>
        <textarea value={form.keterangan || ""} onChange={set("keterangan")} />
      </div>

      <div className="fld">
        <label htmlFor="doc-photo-link">Link Foto Kegiatan</label>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <input
            id="doc-photo-link"
            type="text"
            inputMode="url"
            placeholder="https://contoh.com/foto.jpg"
            value={photoLink}
            onChange={event => {
              setPhotoLink(event.target.value);
              setFailedPreview("");
            }}
            onKeyDown={event => {
              if (event.key === "Enter") {
                event.preventDefault();
                addPhotoLink();
              }
            }}
            style={{ flex: 1, minWidth: 220 }}
          />
          <button className="btn sec" type="button" onClick={addPhotoLink}>
            + Tambah Link Foto
          </button>
        </div>
        <p className="muted" style={{ marginTop: 4 }}>
          Tambah satu link untuk setiap foto (jpg, png, webp) atau link Google Drive, atau unggah
          file dari perangkat (maksimal 8 MB per foto).
        </p>
        <div className="toolbar" style={{ marginTop: 8 }}>
          <button className="btn sec" type="button" onClick={uploadPhotos} disabled={!!uploading}>
            {uploading || "+ Unggah Foto"}
          </button>
        </div>
        {previewValid && (
          <div className="beranda-link-preview">
            {!previewBroken && (
              <img
                src={previewSrc}
                alt="Pratinjau foto kegiatan"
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

      <div className="photo-preview">
        {photos.map((photo, index) => (
          <div className="photo-item" key={photo.id || index}>
            <img src={imageSrc(photo)} alt={"Foto " + (index + 1)} referrerPolicy="no-referrer" />
            <button
              className="photo-remove"
              type="button"
              title="Hapus foto"
              aria-label={"Hapus foto " + (index + 1)}
              onClick={() => removePhoto(index)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function DocDetail({ doc, onClose }) {
  const photos = doc.photos || [];

  return (
    <Modal title={doc.uraian} onClose={onClose} closeLabel="Tutup" wide>
      <div className="journal-date">{dateID(doc.tanggal)}</div>
      <h2 style={{ textAlign: "center", border: 0, marginTop: 5 }}>{doc.uraian}</h2>
      <div className="journal-text">{doc.deskripsi || "Belum ada deskripsi kegiatan."}</div>

      {doc.keterangan && (
        <div className="journal-note">
          <b>Keterangan</b>
          <br />
          {doc.keterangan}
        </div>
      )}

      <div
        className="photo-preview"
        style={{ gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))" }}
      >
        {photos.map((photo, index) => (
          <div className="photo-item" style={{ height: 170 }} key={photo.id || index}>
            <img src={imageSrc(photo)} alt={"Foto " + (index + 1)} referrerPolicy="no-referrer" />
          </div>
        ))}
      </div>
    </Modal>
  );
}
