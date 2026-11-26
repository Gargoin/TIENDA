import { useEffect, useRef, useState } from "react";

function StyledSelect({ className = "", disabled = false, id, name, onChange, options, value }) {
  const [open, setOpen] = useState(false);
  const selectRef = useRef(null);
  const selected = options.find((option) => String(option.value) === String(value));

  useEffect(() => {
    if (!open) return undefined;

    const closeWhenClickingOutside = (event) => {
      if (!selectRef.current?.contains(event.target)) setOpen(false);
    };
    const closeWithEscape = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeWhenClickingOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("mousedown", closeWhenClickingOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [open]);

  const selectOption = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return <div className={`styled-select ${className}`} ref={selectRef}>
    <button aria-expanded={open} aria-haspopup="listbox" className="search-input styled-select-trigger" disabled={disabled} id={id} name={name} onClick={() => setOpen((current) => !current)} type="button">
      {selected?.label || "Selecciona una opción"}
    </button>
    {open && <div aria-labelledby={id} className="styled-select-options" role="listbox">
      {options.map((option) => <button aria-selected={String(option.value) === String(value)} key={option.value} onClick={() => selectOption(option.value)} role="option" type="button">{option.label}</button>)}
    </div>}
  </div>;
}

export default StyledSelect;
