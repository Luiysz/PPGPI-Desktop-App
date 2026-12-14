import { useEffect } from "react";

export default function Modal({
  title,
  onClose,
  onSave,
  children,
  wide = false,
  saveLabel = "Simpan",
  closeLabel = "Batal"
}) {
  useEffect(() => {
    const onKey = event => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={"modal-panel" + (wide ? " wide" : "")} role="dialog" aria-modal="true">
        <div className="dlg-h">{title}</div>
        <div className="dlg-b">{children}</div>
        <div className="dlg-f">
          <button className="btn sec" type="button" onClick={onClose}>
            {closeLabel}
          </button>
          {onSave && (
            <button className="btn" type="button" onClick={onSave}>
              {saveLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
