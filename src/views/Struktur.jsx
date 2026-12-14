import { useState } from "react";

import Modal from "../components/Modal.jsx";
import PrintHeader from "../components/PrintHeader.jsx";
import { uid } from "../lib/db.js";

export default function Struktur({ db, saveDb, printPage, logoUrl }) {
  const [sectionModal, setSectionModal] = useState(null);
  const [rowModal, setRowModal] = useState(null);

  const org = db.org;

  const saveSection = async values => {
    const next = {
      ...db,
      org: sectionModal.id
        ? org.map(s => (s.id === sectionModal.id ? { ...s, ...values } : s))
        : [...org, { id: uid(), ...values, rows: [] }]
    };

    await saveDb(next);
    setSectionModal(null);
  };

  const deleteSection = async id => {
    if (!confirm("Hapus bagian beserta seluruh anggotanya?")) return;
    await saveDb({ ...db, org: org.filter(s => s.id !== id) });
  };

  const saveRow = async values => {
    const { id: rowId, ...fields } = values;

    const next = {
      ...db,
      org: org.map(s => {
        if (s.id !== rowModal.sectionId) return s;

        const rows = rowId
          ? s.rows.map(r => (r.id === rowId ? { ...r, ...fields } : r))
          : [...s.rows, { id: uid(), ...fields }];

        return { ...s, rows };
      })
    };

    await saveDb(next);
    setRowModal(null);
  };

  const deleteRow = async (sectionId, rowId) => {
    if (!confirm("Hapus nama ini?")) return;

    const next = {
      ...db,
      org: org.map(s =>
        s.id === sectionId ? { ...s, rows: s.rows.filter(r => r.id !== rowId) } : s
      )
    };

    await saveDb(next);
  };

  const sectionForModal = sectionModal?.id ? org.find(s => s.id === sectionModal.id) : null;
  const rowSection = rowModal ? org.find(s => s.id === rowModal.sectionId) : null;
  const rowForModal = rowModal?.rowId
    ? rowSection?.rows.find(r => r.id === rowModal.rowId)
    : null;

  return (
    <>
      <PrintHeader
        title="STRUKTUR ORGANISASI PPGPI IMANUEL DANAWERIA"
        logoUrl={logoUrl}
        settings={db.settings}
      />

      <div className="card">
        <div className="toolbar no-print">
          <h2 style={{ border: 0, margin: 0 }}>Struktur Organisasi</h2>
          <span className="sp" />
          <button className="editor-only btn" type="button" onClick={() => setSectionModal({})}>
            + Tambah Bagian
          </button>
          <button className="btn sec" type="button" onClick={() => printPage("struktur")}>
            Cetak PDF
          </button>
        </div>

        <h3 style={{ textAlign: "center" }}>KOMPOSISI PENGURUS PPGPI JEMAAT IMANUEL DANAWERIA</h3>

        <div>
          {org.map(section => (
            <div className="org-sec" key={section.id}>
              <div className="org-head">
                <span>{section.title}</span>
                <span className="actions no-print">
                  <button
                    className="editor-only btn sm sec"
                    type="button"
                    onClick={() => setSectionModal({ id: section.id })}
                  >
                    Edit Bagian
                  </button>
                  <button
                    className="editor-only btn sm sec"
                    type="button"
                    onClick={() => setRowModal({ sectionId: section.id })}
                  >
                    + Nama
                  </button>
                  <button
                    className="editor-only btn sm dan"
                    type="button"
                    onClick={() => deleteSection(section.id)}
                  >
                    Hapus
                  </button>
                </span>
              </div>

              <div className="org-body">
                {(section.rows || []).length === 0 && <div className="muted">Belum ada anggota.</div>}

                {(section.rows || []).map(row => (
                  <div className="org-row" key={row.id}>
                    <div>
                      {section.single && <b>{(row.jab || "") + " : "}</b>}
                      {row.nama}
                      {row.koor && <span className="org-koor">KOORDINATOR</span>}
                    </div>
                    <span className="actions no-print">
                      <button
                        className="editor-only btn sm sec"
                        type="button"
                        onClick={() => setRowModal({ sectionId: section.id, rowId: row.id })}
                      >
                        Edit
                      </button>
                      <button
                        className="editor-only btn sm dan"
                        type="button"
                        onClick={() => deleteRow(section.id, row.id)}
                      >
                        Hapus
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {sectionModal && (
        <SectionForm
          section={sectionForModal}
          onClose={() => setSectionModal(null)}
          onSave={saveSection}
        />
      )}

      {rowModal && rowSection && (
        <OrgRowForm
          section={rowSection}
          row={rowForModal}
          onClose={() => setRowModal(null)}
          onSave={row => saveRow({ ...row, id: rowForModal?.id })}
        />
      )}
    </>
  );
}

function SectionForm({ section, onClose, onSave }) {
  const [title, setTitle] = useState(section?.title || "");
  const [single, setSingle] = useState(!!section?.single);

  const submit = () => {
    const value = title.trim();
    if (!value) return alert("Nama bagian wajib diisi.");

    onSave({ title: value, single });
  };

  return (
    <Modal
      title={section ? "Edit Bagian" : "Tambah Bagian"}
      onClose={onClose}
      onSave={submit}
    >
      <div className="fld">
        <label>Nama Bagian</label>
        <input value={title} onChange={event => setTitle(event.target.value)} autoFocus />
      </div>

      <label className="check">
        <input
          type="checkbox"
          checked={single}
          onChange={event => setSingle(event.target.checked)}
        />
        Format jabatan khusus, contoh Ketua/Sekretaris
      </label>
    </Modal>
  );
}

function OrgRowForm({ section, row, onClose, onSave }) {
  const [nama, setNama] = useState(row?.nama || "");
  const [jab, setJab] = useState(row?.jab || "");
  const [koor, setKoor] = useState(!!row?.koor);

  const submit = () => {
    const value = nama.trim();
    if (!value) return alert("Nama wajib diisi.");

    onSave({
      nama: value,
      jab: section.single ? jab.trim() : "",
      koor: section.single ? false : koor
    });
  };

  return (
    <Modal title={row ? "Edit Anggota" : "Tambah Anggota"} onClose={onClose} onSave={submit}>
      {section.single && (
        <div className="fld">
          <label>Jabatan</label>
          <input value={jab} onChange={event => setJab(event.target.value)} />
        </div>
      )}

      <div className="fld">
        <label>Nama</label>
        <input value={nama} onChange={event => setNama(event.target.value)} autoFocus />
      </div>

      {!section.single && (
        <label className="check">
          <input
            type="checkbox"
            checked={koor}
            onChange={event => setKoor(event.target.checked)}
          />
          Koordinator
        </label>
      )}
    </Modal>
  );
}
