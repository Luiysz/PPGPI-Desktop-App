import { useState } from "react";
import Modal from "../components/Modal.jsx";
import { uid } from "../lib/db.js";

export default function Informasi({ db, saveDb, editor }) {
  const [editing, setEditing] = useState(null);
  const items = db.information || [];
  const selected = editing && editing !== "new" ? items.find(item => item.id === editing) : null;

  const save = async values => {
    const updated = new Date().toISOString();
    const information = editing === "new"
      ? [{ id: uid(), ...values, updated }, ...items]
      : items.map(item => item.id === editing ? { ...item, ...values, updated } : item);
    try {
      await saveDb({ ...db, information });
      setEditing(null);
    } catch { /* saveDb displays the error. */ }
  };

  const remove = async item => {
    if (!window.confirm(`Hapus informasi "${item.title}"?`)) return;
    try { await saveDb({ ...db, information: items.filter(entry => entry.id !== item.id) }); }
    catch { /* saveDb displays the error. */ }
  };

  return (
    <div className="card">
      <div className="toolbar">
        <h2 style={{ border: 0, margin: 0 }}>Informasi</h2>
        <span className="sp" />
        {editor && <button className="btn" type="button" onClick={() => setEditing("new")}>+ Tambah Informasi</button>}
      </div>
      {items.length === 0 ? <p className="muted">Belum ada informasi.</p> : (
        <div className="information-list">
          {items.map(item => (
            <article className="information-item" key={item.id}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              {editor && <div className="actions information-actions">
                <button className="btn sm sec" type="button" onClick={() => setEditing(item.id)}>Edit</button>
                <button className="btn sm dan" type="button" onClick={() => remove(item)}>Hapus</button>
              </div>}
            </article>
          ))}
        </div>
      )}
      {editor && editing && <InformationForm item={selected} onClose={() => setEditing(null)} onSave={save} />}
    </div>
  );
}

function InformationForm({ item, onClose, onSave }) {
  const [title, setTitle] = useState(item?.title || "");
  const [body, setBody] = useState(item?.body || "");
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (saving) return;
    if (!title.trim() || !body.trim()) return alert("Judul dan isi informasi wajib diisi.");
    setSaving(true);
    try { await onSave({ title: title.trim(), body: body.trim() }); }
    finally { setSaving(false); }
  };
  return (
    <Modal title={item ? "Edit Informasi" : "Tambah Informasi"} onClose={onClose} onSave={submit} saveLabel={saving ? "Menyimpan..." : "Simpan"}>
      <div className="fld"><label htmlFor="info-title">Judul Informasi</label><input id="info-title" value={title} onChange={event => setTitle(event.target.value)} autoFocus /></div>
      <div className="fld"><label htmlFor="info-body">Isi Informasi</label><textarea id="info-body" rows="8" value={body} onChange={event => setBody(event.target.value)} /></div>
    </Modal>
  );
}
