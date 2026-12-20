import { useState } from "react";

import Modal from "../components/Modal.jsx";
import { isLink, uid } from "../lib/db.js";

// Link Google Drive diubah ke bentuk preview agar bisa tampil di iframe.
const pdfEmbedLink = value => {
  const link = (value || "").trim();
  const drive = link.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?[^#]*id=|thumbnail\?id=)([\w-]+)/i);
  if (drive) return "https://drive.google.com/file/d/" + drive[1] + "/preview";
  return link;
};

export default function Materi({ db, saveDb, editor }) {
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const items = db.materi || [];
  const selected = editing && editing !== "new" ? items.find(item => item.id === editing) : null;

  const save = async values => {
    const updated = new Date().toISOString();
    const materi = editing === "new"
      ? [{ id: uid(), ...values, updated }, ...items]
      : items.map(item => item.id === editing ? { ...item, ...values, updated } : item);
    try {
      await saveDb({ ...db, materi });
      setEditing(null);
    } catch { /* saveDb displays the error. */ }
  };

  const remove = async item => {
    if (!window.confirm(`Hapus materi "${item.judul}"?`)) return;
    try { await saveDb({ ...db, materi: items.filter(entry => entry.id !== item.id) }); }
    catch { /* saveDb displays the error. */ }
  };

  return (
    <div className="card">
      <div className="toolbar">
        <h2 style={{ border: 0, margin: 0 }}>Materi</h2>
        <span className="sp" />
        {editor && <button className="btn" type="button" onClick={() => setEditing("new")}>+ Tambah Materi</button>}
      </div>
      {items.length === 0 ? <p className="muted">Belum ada materi.</p> : (
        <div className="materi-grid">
          {items.map(item => (
            <article className="materi-item" key={item.id}>
              <button className="materi-open" type="button" onClick={() => setViewing(item)}>
                <span className="materi-badge">PDF</span>
                <h3>{item.judul}</h3>
                {item.keterangan && <p>{item.keterangan}</p>}
                <span className="materi-cta">Lihat PDF</span>
              </button>
              <div className="actions materi-actions">
                <a className="btn sm sec" href={item.link} target="_blank" rel="noopener noreferrer">
                  Buka di Tab Baru
                </a>
                {editor && (
                  <>
                    <button className="btn sm sec" type="button" onClick={() => setEditing(item.id)}>Edit</button>
                    <button className="btn sm dan" type="button" onClick={() => remove(item)}>Hapus</button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {editor && editing && <MateriForm item={selected} onClose={() => setEditing(null)} onSave={save} />}
      {viewing && (
        <Modal title={viewing.judul} onClose={() => setViewing(null)} closeLabel="Tutup" wide>
          <iframe
            className="materi-pdf-frame"
            src={pdfEmbedLink(viewing.link)}
            title={"PDF " + viewing.judul}
            allow="autoplay"
          />
          <p className="muted" style={{ marginTop: 8 }}>
            Jika PDF tidak tampil, buka langsung:{" "}
            <a href={viewing.link} target="_blank" rel="noopener noreferrer">buka di tab baru</a>.
          </p>
        </Modal>
      )}
    </div>
  );
}

function MateriForm({ item, onClose, onSave }) {
  const [judul, setJudul] = useState(item?.judul || "");
  const [keterangan, setKeterangan] = useState(item?.keterangan || "");
  const [link, setLink] = useState(item?.link || "");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (saving) return;
    if (!judul.trim()) return alert("Nama atau judul materi wajib diisi.");
    const cleanLink = link.trim();
    if (!isLink(cleanLink)) return alert("Link PDF harus diawali http:// atau https://.");

    setSaving(true);
    try {
      await onSave({
        judul: judul.trim(),
        keterangan: keterangan.replace(/\r\n?/g, "\n").trim(),
        link: cleanLink
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={item ? "Edit Materi" : "Tambah Materi"} onClose={onClose} onSave={submit} saveLabel={saving ? "Menyimpan..." : "Simpan"}>
      <div className="fld">
        <label htmlFor="materi-judul">Nama / Judul</label>
        <input id="materi-judul" value={judul} onChange={event => setJudul(event.target.value)} autoFocus />
      </div>
      <div className="fld">
        <label htmlFor="materi-keterangan">Keterangan</label>
        <textarea id="materi-keterangan" rows="5" value={keterangan} onChange={event => setKeterangan(event.target.value)} />
      </div>
      <div className="fld">
        <label htmlFor="materi-link">Link PDF</label>
        <input id="materi-link" type="url" inputMode="url" placeholder="https://contoh.com/materi.pdf" value={link} onChange={event => setLink(event.target.value)} />
        <p className="muted" style={{ marginTop: 4 }}>Tempel link file PDF dari Google Drive atau penyimpanan lain.</p>
      </div>
    </Modal>
  );
}
