export default function PrintHeader({ title, logoUrl, settings }) {
  const position = settings.logoPosition || "center";
  const size = settings.logoPrintSize || 90;
  const positionClass = position === "left" ? " left" : position === "right" ? " right" : "";

  return (
    <div className={"print-header" + positionClass}>
      {logoUrl && (
        <img
          className="print-logo"
          src={logoUrl}
          alt="Logo"
          style={{ width: size + "px", height: size + "px" }}
        />
      )}
      <div>
        <h1>{title}</h1>
      </div>
    </div>
  );
}
