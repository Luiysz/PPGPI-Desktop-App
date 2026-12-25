import { useMemo, useState } from "react";

import Modal from "../components/Modal.jsx";
import PrintHeader from "../components/PrintHeader.jsx";
import { uid } from "../lib/db.js";

export default function Statistik({ db, saveDb, printPage, logoUrl }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);

  const members = db.members;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();

    return members
      .filter(m => (!needle || (m.nama || "").toLowerCase().includes(needle)) && (!status || m.status === status))
      .slice()
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [members, q, status]);

  const rekap = [
    ["Total Pemuda", members.length],
    ["Laki-laki", members.filter(x => x.gender === "L").length],
    ["Perempuan", members.filter(x => x.gender === "P").length],
    ["Aktif", members.filter(x => x.status === "AKTIF").length],
    ["Luar Kota", members.filter(x => x.status === "LUAR KOTA").length],
    ["Hilang", members.filter(x => x.status === "HILANG").length]
  ];

  const editingMember = editing && editing !== "new" ? members.find(m => m.id === editing) : null;

  const saveMember = async values => {
    const next = {
      ...db,
      members:
        editing === "new"
          ? [...members, { id: uid(), ...values }]
          : members.map(m => (m.id === editing ? { ...m, ...values } : m))
    };

    await saveDb(next);
    setEditing(null);
  };

  const deleteMember = async id => {
    if (!confirm("Hapus data pemuda ini?")) return;
    await saveDb({ ...db, members: members.filter(m => m.id !== id) });
  };

  return (
    <>
      <PrintHeader
        title="DATA STATISTIK PPGPI IMANUEL DANAWERIA"
        logoUrl={logoUrl}
        settings={db.settings}
      />

      <div className="card">
        <h2>Rekapitulasi Data Pemuda</h2>
        <div className="stats">
          {rekap.map(([label, value]) => (
            <div className="stat" key={label}>
              <div className="n">{value}</div>
              <div className="l">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="toolbar no-print">
          <h2 style={{ border: 0, margin: 0 }}>Data Statistik Pemuda</h2>
          <span className="sp" />
          <button className="editor-only btn" type="button" onClick={() => setEditing("new")}>
            + Tambah Data
          </button>
          <button className="btn sec" type="button" onClick={() => printPage("statistik")}>
            Cetak PDF
          </button>
        </div>

        <div className="toolbar no-print">
          <input
            placeholder="Cari nama..."
            value={q}
            onChange={event => setQ(event.target.value)}
            style={{ maxWidth: 240 }}
          />
          <select
            value={status}
            onChange={event => setStatus(event.target.value)}
            style={{ maxWidth: 180 }}
          >
            <option value="">Semua Status</option>
            <option>AKTIF</option>
            <option>LUAR KOTA</option>
            <option>HILANG</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Gender</th>
                <th>Status</th>
                <th>Keterangan</th>
                <th className="no-print editor-only">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center" }}>
                    Belum ada data.
                  </td>
                </tr>
              ) : (
                list.map((m, index) => (
                  <tr key={m.id}>
                    <td>{index + 1}</td>
                    <td>{m.nama}</td>
                    <td>
                      <span className={"tag " + m.gender}>{m.gender}</span>
                    </td>
                    <td>
                      <span className={"tag " + (m.status === "LUAR KOTA" ? "LUAR" : m.status)}>
                        {m.status}
                      </span>
                    </td>
                    <td>{m.ket || "-"}</td>
                    <td className="no-print editor-only">
                      <div className="actions">
                        <button className="editor-only btn sm sec" type="button" onClick={() => setEditing(m.id)}>
                          Edit
                        </button>
                        <button className="editor-only btn sm dan" type="button" onClick={() => deleteMember(m.id)}>
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <MemberForm
          member={editingMember}
          onClose={() => setEditing(null)}
          onSave={saveMember}
        />
      )}
    </>
  );
}

function MemberForm({ member, onClose, onSave }) {
  const [form, setForm] = useState({
    nama: member?.nama || "",
    gender: member?.gender || "L",
    status: member?.status || "AKTIF",
    ket: member?.ket || ""
  });

  const set = key => event => setForm({ ...form, [key]: event.target.value });

  const submit = () => {
    const nama = form.nama.trim();
    if (!nama) return alert("Nama wajib diisi.");

    onSave({ nama, gender: form.gender, status: form.status, ket: form.ket.trim() });
  };

  return (
    <Modal
      title={member ? "Edit Data Pemuda" : "Tambah Data Pemuda"}
      onClose={onClose}
      onSave={submit}
    >
      <div className="fld">
        <label>Nama</label>
        <input value={form.nama} onChange={set("nama")} autoFocus />
      </div>

      <div className="fld">
        <label>Gender</label>
        <select value={form.gender} onChange={set("gender")}>
          <option value="L">Laki-laki</option>
          <option value="P">Perempuan</option>
        </select>
      </div>

      <div className="fld">
        <label>Status</label>
        <select value={form.status} onChange={set("status")}>
          {["AKTIF", "LUAR KOTA", "HILANG"].map(item => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="fld">
        <label>Keterangan</label>
        <input value={form.ket} onChange={set("ket")} />
      </div>
    </Modal>
  );
}
