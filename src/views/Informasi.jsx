import { useState } from "react";
import Modal from "../components/Modal.jsx";
import { rp, uid } from "../lib/db.js";

const formatInfoValue = value => {
  const text = (value || "").trim();
  if (/^\d[\d.]*$/.test(text)) return rp(Number(text.replace(/\./g, "")));
  return text;
};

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
              {item.type === "table" && (item.rows || []).length > 0 ? (
                <div className="table-wrap info-table-wrap">
                  <table className="info-table">
                    <thead>
                      <tr>
                        <th>Nama</th>
                        <th>Harga / Nilai</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(item.rows || []).map(row => (
                        <tr key={row.id}>
                          <td>{row.nama}</td>
                          <td>{formatInfoValue(row.harga)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : item.body ? (
                <p>{item.body}</p>
              ) : (
                <p className="muted">Belum ada isi.</p>
              )}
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
  const [type, setType] = useState(item?.type === "table" ? "table" : "text");
  const [body, setBody] = useState(item?.body || "");
  const [rows, setRows] = useState(() => {
    if (item?.type === "table" && Array.isArray(item.rows) && item.rows.length) {
      return item.rows.map(row => ({
        id: row.id || uid(),
        nama: row.nama || "",
        harga: row.harga || ""
      }));
    }
    return [{ id: uid(), nama: "", harga: "" }];
  });
  const [saving, setSaving] = useState(false);

  const updateRow = (id, key, value) =>
    setRows(current => current.map(row => (row.id === id ? { ...row, [key]: value } : row)));

  const addRow = () => setRows(current => [...current, { id: uid(), nama: "", harga: "" }]);

  const removeRow = id =>
    setRows(current =>
      current.length > 1
        ? current.filter(row => row.id !== id)
        : current.map(row => (row.id === id ? { ...row, nama: "", harga: "" } : row))
    );

  const submit = async () => {
    if (saving) return;
    if (!title.trim()) return alert("Judul informasi wajib diisi.");

    if (type === "text") {
      if (!body.trim()) return alert("Isi informasi wajib diisi.");
      setSaving(true);
      try { await onSave({ title: title.trim(), type: "text", body: body.replace(/\r\n?/g, "\n"), rows: [] }); }
      finally { setSaving(false); }
      return;
    }

    const cleanRows = rows
      .map(row => ({ id: row.id, nama: row.nama.trim(), harga: row.harga.trim() }))
      .filter(row => row.nama || row.harga);

    if (!cleanRows.length) return alert("Isi minimal satu baris tabel.");
    if (cleanRows.some(row => !row.nama || !row.harga)) {
      return alert("Setiap baris tabel harus berisi nama dan harga/nilai.");
    }

    setSaving(true);
    try { await onSave({ title: title.trim(), type: "table", body: "", rows: cleanRows }); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={item ? "Edit Informasi" : "Tambah Informasi"} onClose={onClose} onSave={submit} saveLabel={saving ? "Menyimpan..." : "Simpan"}>
      <div className="fld"><label htmlFor="info-title">Judul Informasi</label><input id="info-title" value={title} onChange={event => setTitle(event.target.value)} autoFocus /></div>
      <div className="fld">
        <label htmlFor="info-type">Jenis Isi</label>
        <select id="info-type" value={type} onChange={event => setType(event.target.value)}>
          <option value="text">Teks Biasa</option>
          <option value="table">Tabel (Nama : Harga)</option>
        </select>
      </div>
      {type === "text" ? (
        <div className="fld"><label htmlFor="info-body">Isi Informasi</label><textarea id="info-body" rows="8" value={body} onChange={event => setBody(event.target.value)} /></div>
      ) : (
        <div className="fld">
          <label>Isi Tabel</label>
          <div className="muted" style={{ marginBottom: 8 }}>Contoh: Ayam — 17.000 (akan tampil Rp 17.000).</div>
          {rows.map((row, index) => (
            <div className="info-row-edit" key={row.id}>
              <input
                aria-label={"Nama baris " + (index + 1)}
                placeholder="Nama (mis. Ayam)"
                value={row.nama}
                onChange={event => updateRow(row.id, "nama", event.target.value)}
              />
              <input
                aria-label={"Harga atau nilai baris " + (index + 1)}
                placeholder="Harga (mis. 17000)"
                value={row.harga}
                onChange={event => updateRow(row.id, "harga", event.target.value)}
              />
              <button className="btn sm dan" type="button" onClick={() => removeRow(row.id)}>
                Hapus
              </button>
            </div>
          ))}
          <button className="btn sm sec" type="button" onClick={addRow}>
            + Tambah Baris
          </button>
        </div>
      )}
    </Modal>
  );
}
