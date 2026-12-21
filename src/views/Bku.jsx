import { useState } from "react";

import Modal from "../components/Modal.jsx";
import PrintHeader from "../components/PrintHeader.jsx";
import { pct, rp, sumAll, sumProg, sumPos, uid } from "../lib/db.js";

export default function Bku({ db, saveDb, printPage, logoUrl }) {
  const [modal, setModal] = useState(null);

  const kasIn = sumAll(db.pendapatan);
  const kasOut = sumAll(db.belanja);

  const saveProgram = async (kind, id, nama) => {
    const next = {
      ...db,
      [kind]: id
        ? db[kind].map(p => (p.id === id ? { ...p, nama } : p))
        : [...db[kind], { id: uid(), nama, pos: [] }]
    };

    await saveDb(next);
    setModal(null);
  };

  const deleteProgram = async (kind, id) => {
    if (!confirm("Hapus program beserta seluruh isinya?")) return;
    await saveDb({ ...db, [kind]: db[kind].filter(p => p.id !== id) });
  };

  const savePos = async (kind, progId, id, values) => {
    const next = {
      ...db,
      [kind]: db[kind].map(prog => {
        if (prog.id !== progId) return prog;

        const pos = id
          ? prog.pos.map(p => (p.id === id ? { ...p, ...values } : p))
          : [...prog.pos, { id: uid(), ...values, ayat: [] }];

        return { ...prog, pos };
      })
    };

    await saveDb(next);
    setModal(null);
  };

  const deletePos = async (kind, progId, id) => {
    if (!confirm("Hapus pos ini?")) return;

    const next = {
      ...db,
      [kind]: db[kind].map(prog =>
        prog.id === progId ? { ...prog, pos: prog.pos.filter(p => p.id !== id) } : prog
      )
    };

    await saveDb(next);
  };

  const saveAyat = async (kind, progId, posId, id, values) => {
    const next = {
      ...db,
      [kind]: db[kind].map(prog => {
        if (prog.id !== progId) return prog;

        const pos = prog.pos.map(item => {
          if (item.id !== posId) return item;

          const ayat = id
            ? item.ayat.map(a => (a.id === id ? { ...a, ...values } : a))
            : [...item.ayat, { id: uid(), ...values }];

          return { ...item, ayat };
        });

        return { ...prog, pos };
      })
    };

    await saveDb(next);
    setModal(null);
  };

  const deleteAyat = async (kind, progId, posId, id) => {
    if (!confirm("Hapus ayat ini?")) return;

    const next = {
      ...db,
      [kind]: db[kind].map(prog =>
        prog.id !== progId
          ? prog
          : {
              ...prog,
              pos: prog.pos.map(pos =>
                pos.id !== posId ? pos : { ...pos, ayat: pos.ayat.filter(a => a.id !== id) }
              )
            }
      )
    };

    await saveDb(next);
  };

  const findProgram = (kind, id) => db[kind].find(p => p.id === id);
  const findPos = (kind, progId, posId) =>
    findProgram(kind, progId)?.pos.find(p => p.id === posId);

  const modalProgram =
    modal?.type === "program" && modal.id ? findProgram(modal.kind, modal.id) : null;
  const modalPos =
    modal?.type === "pos" && modal.id
      ? findPos(modal.kind, modal.pid, modal.id)
      : null;
  const modalAyat =
    modal?.type === "ayat" && modal.id
      ? findPos(modal.kind, modal.pid, modal.posid)?.ayat.find(a => a.id === modal.id)
      : null;

  return (
    <>
      <PrintHeader title="BKU PPGPI IMANUEL DANAWERIA" logoUrl={logoUrl} settings={db.settings} />

      <div className="card">
        <h2>Kondisi Kas</h2>

        <div className="kas-box">
          <div className="kas in">
            <div className="l">TOTAL PENDAPATAN</div>
            <div className="v">{rp(kasIn.r)}</div>
            <div className="kas-bar">
              <i style={{ width: Math.min(100, pct(kasIn.r, kasIn.t)) + "%" }} />
            </div>
            <div className="s">
              Target {rp(kasIn.t)} · Capaian {pct(kasIn.r, kasIn.t)}%
            </div>
          </div>

          <div className="kas out">
            <div className="l">TOTAL BELANJA</div>
            <div className="v">{rp(kasOut.r)}</div>
            <div className="kas-bar">
              <i style={{ width: Math.min(100, pct(kasOut.r, kasOut.t)) + "%" }} />
            </div>
            <div className="s">
              Target {rp(kasOut.t)} · Capaian {pct(kasOut.r, kasOut.t)}%
            </div>
          </div>

          <div className="kas net">
            <div className="l">SISA KAS</div>
            <div className="v">{rp(kasIn.r - kasOut.r)}</div>
            <div className="s">Pendapatan − Belanja</div>
          </div>
        </div>

        <p className="bku-help">
          <b>Target</b> = rencana anggaran. <b>Realisasi</b> = jumlah yang sudah tercatat.
          <b> Capaian</b> = persentase realisasi dari target.
        </p>
      </div>

      <div className="card">
        <div className="toolbar no-print">
          <h2 style={{ border: 0, margin: 0 }}>Buku Kas Umum</h2>
          <span className="sp" />
          <button
            className="editor-only btn"
            type="button"
            onClick={() => setModal({ type: "program", kind: "pendapatan" })}
          >
            + Program Pendapatan
          </button>
          <button
            className="editor-only btn warn"
            type="button"
            onClick={() => setModal({ type: "program", kind: "belanja" })}
          >
            + Program Belanja
          </button>
          <button className="btn sec" type="button" onClick={() => printPage("bku")}>
            Cetak PDF
          </button>
        </div>

        <h3 className="bku-sec-title">REKAPITULASI ANGGARAN PENDAPATAN</h3>
        <div className="bku-list">
          {db.pendapatan.map(program => (
            <ProgramBlock
              key={program.id}
              kind="pendapatan"
              program={program}
              setModal={setModal}
              deleteProgram={deleteProgram}
              deletePos={deletePos}
              deleteAyat={deleteAyat}
            />
          ))}
          <TotalBox kind="pendapatan" list={db.pendapatan} />
        </div>

        <h3 className="bku-sec-title">REKAPITULASI ANGGARAN BELANJA</h3>
        <div className="bku-list">
          {db.belanja.map(program => (
            <ProgramBlock
              key={program.id}
              kind="belanja"
              program={program}
              setModal={setModal}
              deleteProgram={deleteProgram}
              deletePos={deletePos}
              deleteAyat={deleteAyat}
            />
          ))}
          <TotalBox kind="belanja" list={db.belanja} />
        </div>
      </div>

      {modal?.type === "program" && (
        <ProgramForm
          program={modalProgram}
          onClose={() => setModal(null)}
          onSave={nama => saveProgram(modal.kind, modal.id, nama)}
        />
      )}

      {modal?.type === "pos" && (
        <PosForm
          pos={modalPos}
          onClose={() => setModal(null)}
          onSave={values => savePos(modal.kind, modal.pid, modal.id, values)}
        />
      )}

      {modal?.type === "ayat" && (
        <AyatForm
          ayat={modalAyat}
          onClose={() => setModal(null)}
          onSave={values =>
            saveAyat(modal.kind, modal.pid, modal.posid, modal.id, values)
          }
        />
      )}
    </>
  );
}

function ProgramBlock({ kind, program, setModal, deleteProgram, deletePos, deleteAyat }) {
  const total = sumProg(program);
  const capai = pct(total.r, total.t);

  return (
    <details className="bku-prog" open>
      <summary>
        <span className="bku-prog-name">
          <span className="bku-tag">PROGRAM</span>
          <b>{program.nama}</b>
        </span>
        <span className="bku-prog-meta">
          <span className="bku-chip">Target <b>{rp(total.t)}</b></span>
          <span className="bku-chip">Realisasi <b>{rp(total.r)}</b></span>
          <span className="bku-pct">{capai}%</span>
          <span className="actions no-print">
            <button
              className="editor-only btn sm sec"
              type="button"
              onClick={event => {
                event.preventDefault();
                setModal({ type: "pos", kind, pid: program.id });
              }}
            >
              + Pos
            </button>
            <button
              className="editor-only btn sm sec"
              type="button"
              onClick={event => {
                event.preventDefault();
                setModal({ type: "program", kind, id: program.id });
              }}
            >
              Edit
            </button>
            <button
              className="editor-only btn sm dan"
              type="button"
              onClick={event => {
                event.preventDefault();
                deleteProgram(kind, program.id);
              }}
            >
              Hapus
            </button>
          </span>
        </span>
      </summary>

      <div className="bku-prog-progress">
        <div className="prog-bar">
          <i style={{ width: Math.min(100, capai) + "%" }} />
        </div>
        <span className="bku-prog-note">
          Sisa target {rp(Math.max(0, total.t - total.r))}
        </span>
      </div>

      <div className="bku-inner">
        {program.pos.length === 0 && <span className="muted">Belum ada pos.</span>}

        {program.pos.map(pos => (
          <PosBlock
            key={pos.id}
            kind={kind}
            progId={program.id}
            pos={pos}
            setModal={setModal}
            deletePos={deletePos}
            deleteAyat={deleteAyat}
          />
        ))}
      </div>
    </details>
  );
}

function PosBlock({ kind, progId, pos, setModal, deletePos, deleteAyat }) {
  const total = sumPos(pos);
  const capai = pct(total.r, total.t);

  return (
    <details className="bku-pos" open>
      <summary>
        <span className="bku-pos-name">
          <span className="bku-code">{pos.kode}</span>
          <b>{pos.nama}</b>
        </span>
        <span className="bku-pos-meta">
          <span className="bku-chip">Target <b>{rp(total.t)}</b></span>
          <span className="bku-chip">Realisasi <b>{rp(total.r)}</b></span>
          <span className="bku-pct">{capai}%</span>
          <span className="actions no-print">
            <button
              className="editor-only btn sm sec"
              type="button"
              onClick={event => {
                event.preventDefault();
                setModal({ type: "ayat", kind, pid: progId, posid: pos.id });
              }}
            >
              + Ayat
            </button>
            <button
              className="editor-only btn sm sec"
              type="button"
              onClick={event => {
                event.preventDefault();
                setModal({ type: "pos", kind, pid: progId, id: pos.id });
              }}
            >
              Edit
            </button>
            <button
              className="editor-only btn sm dan"
              type="button"
              onClick={event => {
                event.preventDefault();
                deletePos(kind, progId, pos.id);
              }}
            >
              Hapus
            </button>
          </span>
        </span>
      </summary>

      {pos.ayat.length === 0 && (
        <div className="muted" style={{ padding: 8 }}>
          Belum ada ayat.
        </div>
      )}

      {pos.ayat.length > 0 && (
        <div className="ayat-head">
          <span>Uraian Ayat</span>
          <span>Target</span>
          <span>Realisasi</span>
          <span>Capaian</span>
          <span className="no-print" />
        </div>
      )}

      {pos.ayat.map(ayat => {
        const persen = pct(ayat.real, ayat.target);
        return (
          <div className="ayat-row" key={ayat.id}>
            <div className="ayat-info">
              <span className="bku-code">{ayat.kode}</span>
              <b>{ayat.nama}</b>
              <div className="prog-bar">
                <i style={{ width: Math.min(100, persen) + "%" }} />
              </div>
            </div>

            <div className="ayat-num">
              <span>Target</span>
              <b>{rp(ayat.target)}</b>
            </div>

            <div className="ayat-num real">
              <span>Realisasi</span>
              <b>{rp(ayat.real)}</b>
            </div>

            <div className="ayat-pct">
              <span className="bku-pct">{persen}%</span>
            </div>

            <div className="actions no-print">
            <button
              className="editor-only btn sm sec"
              type="button"
              onClick={() =>
                setModal({ type: "ayat", kind, pid: progId, posid: pos.id, id: ayat.id })
              }
            >
              Edit
            </button>
            <button
              className="editor-only btn sm dan"
              type="button"
              onClick={() => deleteAyat(kind, progId, pos.id, ayat.id)}
            >
              Hapus
            </button>
          </div>
        </div>
        );
      })}
    </details>
  );
}

function TotalBox({ kind, list }) {
  const total = sumAll(list);

  return (
    <div className="total">
      <div className="total-label">
        TOTAL {kind === "pendapatan" ? "PENDAPATAN" : "BELANJA"}
      </div>
      <div className="total-grid">
        <div>
          <span>Target</span>
          <b>{rp(total.t)}</b>
        </div>
        <div>
          <span>Realisasi</span>
          <b>{rp(total.r)}</b>
        </div>
        <div>
          <span>Capaian</span>
          <b>{pct(total.r, total.t)}%</b>
        </div>
      </div>
    </div>
  );
}

function ProgramForm({ program, onClose, onSave }) {
  const [nama, setNama] = useState(program?.nama || "");

  const submit = () => {
    const value = nama.trim();
    if (!value) return alert("Nama program wajib diisi.");

    onSave(value);
  };

  return (
    <Modal title={program ? "Edit Program" : "Tambah Program"} onClose={onClose} onSave={submit}>
      <div className="fld">
        <label>Nama Program</label>
        <input value={nama} onChange={event => setNama(event.target.value)} autoFocus />
      </div>
    </Modal>
  );
}

function PosForm({ pos, onClose, onSave }) {
  const [kode, setKode] = useState(pos?.kode || "");
  const [nama, setNama] = useState(pos?.nama || "");

  return (
    <Modal
      title={pos ? "Edit Pos" : "Tambah Pos"}
      onClose={onClose}
      onSave={() => onSave({ kode: kode.trim(), nama: nama.trim() })}
    >
      <div className="fld">
        <label>Kode Pos</label>
        <input value={kode} onChange={event => setKode(event.target.value)} autoFocus />
      </div>

      <div className="fld">
        <label>Nama Pos</label>
        <input value={nama} onChange={event => setNama(event.target.value)} />
      </div>
    </Modal>
  );
}

function AyatForm({ ayat, onClose, onSave }) {
  const [form, setForm] = useState({
    kode: ayat?.kode || "",
    nama: ayat?.nama || "",
    target: ayat?.target || 0,
    real: ayat?.real || 0
  });

  const set = key => event => setForm({ ...form, [key]: event.target.value });

  return (
    <Modal
      title={ayat ? "Edit Ayat" : "Tambah Ayat"}
      onClose={onClose}
      onSave={() =>
        onSave({
          kode: form.kode.trim(),
          nama: form.nama.trim(),
          target: +form.target || 0,
          real: +form.real || 0
        })
      }
    >
      <div className="fld">
        <label>Kode Ayat</label>
        <input value={form.kode} onChange={set("kode")} autoFocus />
      </div>

      <div className="fld">
        <label>Nama Ayat</label>
        <input value={form.nama} onChange={set("nama")} />
      </div>

      <div className="fld">
        <label>Target (Rp)</label>
        <input type="number" min="0" value={form.target} onChange={set("target")} />
      </div>

      <div className="fld">
        <label>Realisasi (Rp)</label>
        <input type="number" min="0" value={form.real} onChange={set("real")} />
      </div>
    </Modal>
  );
}
