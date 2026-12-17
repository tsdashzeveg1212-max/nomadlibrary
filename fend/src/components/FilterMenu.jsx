import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

export default function FilterMenu({ icon, value, options, onChange, label }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const selected = options.find((item) => item.value === value) || options[0];

  useEffect(() => {
    const closeMenu = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };

    document.addEventListener("pointerdown", closeMenu);
    return () => document.removeEventListener("pointerdown", closeMenu);
  }, []);

  return (
    <div className="filter-menu" ref={menuRef}>
      <button
        type="button"
        className={`filter-menu-trigger${open ? " open" : ""}`}
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        {icon}
        <span>{selected.label}</span>
        <ChevronRight className="filter-menu-chevron" size={15} />
      </button>
      {open && (
        <div className="filter-menu-options" role="listbox">
          {options.map((item) => (
            <button
              type="button"
              role="option"
              aria-selected={item.value === value}
              className={`filter-menu-option${item.value === value ? " active" : ""}`}
              key={item.value}
              onClick={() => {
                onChange(item.value);
                setOpen(false);
              }}
            >
              <span>{item.label}</span>
              {item.value === value && (
                <span className="filter-option-check">✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
