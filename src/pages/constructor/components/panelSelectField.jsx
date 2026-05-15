// FILE: src/pages/constructor/components/PanelSelectField.jsx

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updatePanelData } from "../slices/panelsSlice";
import "../styles/panelSelectField.scss";

export default function PanelSelectField({
  panelId,
  field,
  label = "",
  options = [],
  placeholder = "Выбрать",
}) {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const value = useSelector(
    (s) => s.panels.byId[panelId]?.data?.[field]
  );

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handler, true);
    return () => document.removeEventListener("pointerdown", handler, true);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  const displayValue = value?.label ?? value ?? "";

  const handleSelect = useCallback(
    (opt) => {
      dispatch(updatePanelData({ id: panelId, field, value: opt }));
      setOpen(false);
    },
    [dispatch, panelId, field]
  );

  return (
    <div className="panel-select" ref={wrapperRef}>
      {label && <div className="panel-select__label">{label}</div>}

      <div
        className={`panel-select__control ${open ? "panel-select__control--open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <span className={`panel-select__value ${!displayValue ? "panel-select__value--placeholder" : ""}`}>
          {displayValue || placeholder}
        </span>
        <svg
          className={`panel-select__chevron ${open ? "panel-select__chevron--open" : ""}`}
          width="12" height="12" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>

      {open && (
        <div className="panel-select__dropdown">
          {options.map((opt) => {
            const optValue = opt?.value ?? opt;
            const optLabel = opt?.label ?? opt;
            const isActive = (value?.value ?? value) === optValue;

            return (
              <div
                key={optValue}
                className={`panel-select__option ${isActive ? "panel-select__option--active" : ""}`}
                onClick={() => handleSelect(opt)}
              >
                {optLabel}
                {isActive && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}