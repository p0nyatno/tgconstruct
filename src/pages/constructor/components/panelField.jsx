// FILE: src/pages/constructor/panelField.jsx
// Production-ready. Auto-expanding textarea with label above.
//
// Key changes:
// - `label` prop displayed above the field
// - Single-line by default, auto-expands to multiline as content grows
// - Highlight layers preserved, sizing synced with auto-expand
// - Toolbar buttons moved BELOW the input field (class: panel-field-toolbar-below)
//   to avoid overlapping text. Uses new class name to prevent inheriting old absolute styles.
// - Fixed autocomplete popup flickering on scroll (wasOpenRef guard).

import React, { useMemo, useRef, useState, useEffect, useCallback, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import { updatePanelData } from "../slices/panelsSlice";
import "../styles/panelField.scss";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MIN_HEIGHT = 32;   // single line
const MAX_HEIGHT = 280;

function getElementScale(el) {
  let current = el;
  let scaleX = 1;
  let scaleY = 1;
  while (current && current !== document.body && current !== document.documentElement) {
    try {
      const style = window.getComputedStyle(current);
      const transform = style.transform || style.webkitTransform || "";
      if (transform && transform !== "none") {
        const m2 = transform.match(/matrix\(([^)]+)\)/i);
        if (m2) {
          const v = m2[1].split(",").map(Number);
          if (v.length >= 6 && isFinite(v[0]) && isFinite(v[3])) { scaleX *= v[0]; scaleY *= v[3]; }
        } else {
          const m3 = transform.match(/matrix3d\(([^)]+)\)/i);
          if (m3) {
            const v = m3[1].split(",").map(Number);
            if (v.length === 16 && isFinite(v[0]) && isFinite(v[5])) { scaleX *= v[0]; scaleY *= v[5]; }
          } else {
            const s = transform.match(/scale\(([^)]+)\)/i);
            if (s) {
              const v = s[1].split(",").map(Number);
              if (v.length === 1 && isFinite(v[0])) { scaleX *= v[0]; scaleY *= v[0]; }
              else if (v.length >= 2 && isFinite(v[0]) && isFinite(v[1])) { scaleX *= v[0]; scaleY *= v[1]; }
            }
          }
        }
      }
      const zoom = parseFloat(style.zoom);
      if (!isNaN(zoom) && zoom > 0) { scaleX *= zoom; scaleY *= zoom; }
    } catch { /* ignore */ }
    current = current.parentElement;
  }
  return { x: scaleX || 1, y: scaleY || 1 };
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export default function PanelField({
  panelId,
  field,
  label = "",
  placeholder = "",
  showPreview = false,
  showImageButtons = false,
}) {
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [acMounted, setAcMounted] = useState(false);
  const [filesOpen, setFilesOpen] = useState(true);

	const rawValue = useSelector(
	(state) => state.panels.byId[panelId]?.data?.[field] ?? ""
	);
	const value = typeof rawValue === "string" ? rawValue : String(rawValue ?? "");
  const panelData = useSelector((state) => state.panels.byId[panelId]?.data ?? {});
  const filesList = Array.isArray(panelData?.files) ? panelData.files : [];

  const BUILT_INS = useMemo(
    () => [
      "chat_id", "user_id", "text", "message_id", "message_date", "from_username",
      "from_first_name", "from_last_name", "from_is_bot", "from_language_code",
      "chat_type", "chat_title", "chat_username", "callback_data", "callback_query_id",
      "reply_to_message_id", "photo_count", "has_location", "location_latitude",
      "location_longitude", "contact_phone_number", "user_full_name", "update_type",
    ],
    []
  );

  const textareaRef = useRef(null);
  const highlightBgRef = useRef(null);
  const highlightColorRef = useRef(null);
  const measureRef = useRef(null);

  const [acVisible, setAcVisible] = useState(false);
  const [acItems, setAcItems] = useState([]);
  const [acIndex, setAcIndex] = useState(0);
  const [focusIdx, setFocusIdx] = useState(-1);
  const [visibleLocal, setVisibleLocal] = useState(false);
  const [acPos, setAcPos] = useState({ left: 0, top: 0 });
  const [menuLayout, setMenuLayout] = useState({ left: 0, top: 0, maxHeight: 320 });
  const [computedHeight, setComputedHeight] = useState(MIN_HEIGHT);

  const tokenRangeRef = useRef(null);
  const tokenKeyRef = useRef(null);
  const menuRef = useRef(null);
  const navByMouseRef = useRef(false);
  const wasOpenRef = useRef(false);

  // ── Auto-expand: measure content height ──
  const recalcHeight = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = `${MIN_HEIGHT}px`;
    const sh = ta.scrollHeight;
    const h = Math.max(MIN_HEIGHT, Math.min(sh, MAX_HEIGHT));
    ta.style.height = `${h}px`;
    setComputedHeight(h);
  }, []);

  useLayoutEffect(() => {
    recalcHeight();
  }, [value, recalcHeight]);

  const stats = useMemo(() => {
    if (!value) return { chars: 0, lines: 0, vars: 0 };
    const lines = value.split("\n").length;
    const vars = (value.match(/\$[A-Za-z0-9_]+/g) || []).length;
    return { chars: value.length, lines, vars };
  }, [value]);

  // ── Highlighting ──
  const highlighted = useMemo(() => {
    if (!value) return "";
    let s = escapeHtml(value.replace(/\r\n/g, "\n"));

    s = s.replace(/&lt;pre&gt;[\s\S]*?&lt;\/pre&gt;/gi, (m) => `<span class="token-code">${m}</span>`);
    s = s.replace(/&lt;b&gt;[\s\S]*?&lt;\/b&gt;/gi, (m) => `<span class="token-bold">${m}</span>`);
    s = s.replace(/&lt;i&gt;[\s\S]*?&lt;\/i&gt;/gi, (m) => `<span class="token-italic">${m}</span>`);
    s = s.replace(/&lt;u&gt;[\s\S]*?&lt;\/u&gt;/gi, (m) => `<span class="token-underline">${m}</span>`);
    s = s.replace(/&lt;code&gt;[\s\S]*?&lt;\/code&gt;/gi, (m) => `<span class="token-code">${m}</span>`);
    s = s.replace(/&lt;a\s+href=&quot;[^&]+&quot;[^&]*&gt;[\s\S]*?&lt;\/a&gt;/gi, (m) => `<span class="token-link">${m}</span>`);

    s = s.replace(/\*\*(?:(?!\*\*).)+?\*\*/gs, (m) => `<span class="token-bold">${m}</span>`);
    s = s.replace(/__(?:(?!__).)+?__/gs, (m) => `<span class="token-italic">${m}</span>`);
    s = s.replace(/~~(?:(?!~~).)+?~~/gs, (m) => `<span class="token-strike">${m}</span>`);
    s = s.replace(/`[^`]+?`/g, (m) => `<span class="token-code">${m}</span>`);
    s = s.replace(/\|\|(?:(?!\|\|).)+?\|\|/gs, (m) => `<span class="token-hidden">${m}</span>`);
    s = s.replace(/\[[^\]]+?\]\(https?:\/\/[^\s)]+\)/g, (m) => `<span class="token-link">${m}</span>`);

    s = s.replace(/\$[A-Za-z0-9_]+/g, (m) => `<span class="token-var">${m}</span>`);

    s = s.replace(/\n/g, "<br/>");
    if (value.endsWith("\n")) s += "&nbsp;";
    return s;
  }, [value]);

  // ── Sync scroll ──
  const syncScroll = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const { scrollTop, scrollLeft } = ta;
    if (highlightBgRef.current) {
      highlightBgRef.current.scrollTop = scrollTop;
      highlightBgRef.current.scrollLeft = scrollLeft;
    }
    if (highlightColorRef.current) {
      highlightColorRef.current.scrollTop = scrollTop;
      highlightColorRef.current.scrollLeft = scrollLeft;
    }
  }, []);

  const insertAtCursor = useCallback((textToInsert) => {
    const ta = textareaRef.current;
    if (ta) {
      const start = ta.selectionStart ?? value.length;
      const end = ta.selectionEnd ?? value.length;
      const before = value.substring(0, start);
      const after = value.substring(end);
      dispatch(updatePanelData({ id: panelId, field, value: before + textToInsert + after }));
      setTimeout(() => {
        try { const p = start + textToInsert.length; ta.focus(); ta.setSelectionRange(p, p); } catch { /* ignore */ }
      }, 0);
    } else {
      dispatch(updatePanelData({ id: panelId, field, value: value ? value + "\n" + textToInsert : textToInsert }));
    }
  }, [dispatch, panelId, field, value]);

  const insertFileLink = useCallback((file) => {
    if (!file?.url) return;
    const nameSafe = (file.name || "file").replace(/[[\]]/g, "\\$&");
    const md = file.mime?.startsWith("image/") ? `![${nameSafe}](${file.url})` : `[${nameSafe}](${file.url})`;
    insertAtCursor(md);
  }, [insertAtCursor]);

  const onAddByUrl = useCallback(() => {
    const url = window.prompt("URL файла/изображения");
    if (!url?.trim()) return;
    const trimmed = url.trim();
    dispatch(updatePanelData({ id: panelId, field: "files", value: [...filesList, { url: trimmed, name: trimmed.split("/").pop() || "file", mime: "" }] }));
  }, [dispatch, panelId, filesList]);

  const fileTypeRef = useRef("image/*");
  const onClickUpload = useCallback((accept = "image/*") => {
    if (uploading) return;
    fileTypeRef.current = accept;
    if (fileInputRef.current) { fileInputRef.current.accept = accept; fileInputRef.current.click(); }
  }, [uploading]);

  const onFileSelected = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      alert(`Файл слишком большой: ${(file.size / 1024 / 1024).toFixed(1)} МБ (максимум ${MAX_UPLOAD_BYTES / 1024 / 1024} МБ)`);
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error(`Upload failed: ${res.status} – ${await res.text().catch(() => "Unknown error")}`);
      const json = await res.json();
      const url = json?.url || json;
      if (!url) throw new Error("No URL returned");
      dispatch(updatePanelData({ id: panelId, field: "files", value: [...filesList, { url: String(url), name: file.name, mime: file.type || "" }] }));
    } catch (err) {
      console.error("Upload error:", err);
      alert(`Не удалось загрузить файл: ${err.message}`);
    } finally { setUploading(false); }
  }, [dispatch, panelId, filesList]);

  const removeFile = useCallback((index) => {
    dispatch(updatePanelData({ id: panelId, field: "files", value: filesList.filter((_, i) => i !== index) }));
  }, [dispatch, panelId, filesList]);

  // ── Autocomplete helpers ──
  const getCaretCoordinates = useCallback((ta, position) => {
    if (!ta) return { left: 0, top: 0 };
    const style = window.getComputedStyle(ta);
    const div = document.createElement("div");
    div.style.cssText = "white-space:pre-wrap;word-wrap:break-word;position:absolute;visibility:hidden;left:-99999px;top:0";
    for (const p of ["boxSizing","width","fontSize","fontFamily","fontStyle","fontWeight","lineHeight","paddingTop","paddingRight","paddingBottom","paddingLeft","borderLeftWidth","borderTopWidth","textAlign","letterSpacing","wordSpacing"]) {
      try { div.style[p] = style[p]; } catch { /* ignore */ }
    }
    document.body.appendChild(div);
    const text = ta.value.substring(0, Math.max(0, Math.min(position, ta.value.length)));
    div.innerHTML = text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br/>").replace(/ {2}/g," &nbsp;");
    const span = document.createElement("span");
    span.textContent = "\u200b";
    div.appendChild(span);
    const spanRect = span.getBoundingClientRect();
    const divRect = div.getBoundingClientRect();
    const taRect = ta.getBoundingClientRect();
    const sc = getElementScale(ta);
    let left = taRect.left + (spanRect.left - divRect.left) * sc.x - ta.scrollLeft * sc.x;
    let top = taRect.top + (spanRect.top - divRect.top) * sc.y - ta.scrollTop * sc.y;
    document.body.removeChild(div);
    return { left: isFinite(left) ? Math.round(left) : taRect.left, top: isFinite(top) ? Math.round(top) : taRect.top };
  }, []);

  const findTokenAt = useCallback((text, pos) => {
    if (!text || pos < 0) return null;
    let start = pos - 1;
    while (start >= 0 && /[$A-Za-z0-9_]/.test(text[start])) start--;
    start++;
    if (start < text.length && text[start] === "$") return { start, end: pos };
    return null;
  }, []);

  const openAutocompleteIfNeeded = useCallback((ta) => {
    if (!ta) return;
    const pos = ta.selectionStart ?? 0;
    const token = findTokenAt(ta.value, pos);
    if (!token) { setAcVisible(false); tokenRangeRef.current = null; tokenKeyRef.current = null; return; }
    const typed = ta.value.substring(token.start + 1, pos);
    const filtered = BUILT_INS.filter((s) => s.toLowerCase().startsWith((typed || "").toLowerCase()));
    if (!filtered.length) { setAcVisible(false); tokenRangeRef.current = null; tokenKeyRef.current = null; return; }
    const tokenKey = `${token.start}-${token.end}-${typed}`;
    const changed = tokenKeyRef.current !== tokenKey;
    tokenKeyRef.current = tokenKey;
    tokenRangeRef.current = token;
    setAcItems(filtered);
    if (changed) { setAcIndex(0); setFocusIdx(-1); }
    const caret = getCaretCoordinates(ta, pos);
    const lineH = parseFloat(getComputedStyle(ta).lineHeight) || 16;
    setAcPos({ left: caret.left, top: caret.top + lineH });
    setAcVisible(true);
  }, [BUILT_INS, findTokenAt, getCaretCoordinates]);

  const acceptSuggestion = useCallback((name) => {
    const ta = textareaRef.current;
    if (!ta || !tokenRangeRef.current) return;
    const { start, end } = tokenRangeRef.current;
    const before = ta.value.substring(0, start);
    const after = ta.value.substring(end);
    const inserted = `$${name}`;
    dispatch(updatePanelData({ id: panelId, field, value: before + inserted + after }));
    setTimeout(() => { try { const p = before.length + inserted.length; ta.focus(); ta.setSelectionRange(p, p); } catch { /* ignore */ } }, 0);
    setAcVisible(false); tokenRangeRef.current = null; tokenKeyRef.current = null;
  }, [dispatch, panelId, field]);

  const onTextareaKeyDown = useCallback((e) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart ?? 0;
    if (e.key === "Tab") {
      if (acVisible && acItems.length > 0) { e.preventDefault(); acceptSuggestion(acItems[acIndex] || acItems[0]); return; }
      const token = findTokenAt(ta.value, pos);
      if (!token) return;
      e.preventDefault();
      const typed = ta.value.substring(token.start + 1, pos);
      const filtered = BUILT_INS.filter((s) => s.toLowerCase().startsWith((typed || "").toLowerCase()));
      if (!filtered.length) return;
      tokenRangeRef.current = token; setAcItems(filtered); setAcIndex(0); setFocusIdx(-1);
      const caret = getCaretCoordinates(ta, pos);
      setAcPos({ left: caret.left, top: caret.top + 6 }); setAcVisible(true);
      return;
    }
    if (!acVisible) return;
    if (e.key === "ArrowDown") { e.preventDefault(); navByMouseRef.current = false; setAcIndex((i) => Math.min(i + 1, acItems.length - 1)); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); navByMouseRef.current = false; setAcIndex((i) => Math.max(i - 1, 0)); return; }
    if (e.key === "Enter") { e.preventDefault(); const sel = acItems[acIndex]; if (sel) acceptSuggestion(sel); return; }
    if (e.key === "Escape") { e.preventDefault(); setAcVisible(false); tokenRangeRef.current = null; tokenKeyRef.current = null; }
  }, [acVisible, acItems, acIndex, BUILT_INS, acceptSuggestion, findTokenAt, getCaretCoordinates]);

  // ── Autocomplete: mount animation (only on true open, not repositioning) ──
  useEffect(() => {
    if (!acVisible) return;
    setAcMounted(false);
    const id = requestAnimationFrame(() => setAcMounted(true));
    return () => cancelAnimationFrame(id);
  }, [acVisible, acPos.left, acPos.top]);

  // ── Autocomplete: close on outside click ──
  useEffect(() => {
    const handler = (e) => {
      const path = e.composedPath?.() ?? [];
      if ((menuRef.current && path.includes(menuRef.current)) || (textareaRef.current && path.includes(textareaRef.current))) return;
      setAcVisible(false);
      tokenRangeRef.current = null;
      tokenKeyRef.current = null;
    };
    document.addEventListener("pointerdown", handler, true);
    return () => document.removeEventListener("pointerdown", handler, true);
  }, []);

  // ── Autocomplete: positioning (FIX: no flicker on scroll) ──
  useEffect(() => {
    if (!acVisible) {
      setVisibleLocal(false);
      setFocusIdx(-1);
      wasOpenRef.current = false;
      return;
    }

    const isFirstOpen = !wasOpenRef.current;
    wasOpenRef.current = true;

    setMenuLayout((p) => ({ ...p, left: Math.round(acPos.left), top: Math.round(acPos.top) }));

    // Only hide-then-show on first open; on scroll/resize just reposition silently
    if (isFirstOpen) {
      setVisibleLocal(false);
    }

    const id = requestAnimationFrame(() => {
      const el = menuRef.current;
      if (!el) { setVisibleLocal(true); return; }
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let left = acPos.left;
      let top = acPos.top;
      const desired = Math.min(320, acItems.length * 44 + 36);
      const below = Math.max(8, vh - acPos.top - 12);
      const above = Math.max(8, acPos.top - 12);
      let maxHeight = Math.min(desired, below);
      if (desired > below && above > below) {
        maxHeight = Math.min(desired, above);
        top = Math.max(8, acPos.top - maxHeight - 6);
      } else {
        top = Math.max(8, Math.min(top, vh - maxHeight - 8));
      }
      if (rect.right > vw) left = Math.max(8, vw - rect.width - 8);
      if (left < 8) left = 8;
      setMenuLayout({ left: Math.round(left), top: Math.round(top), maxHeight: Math.round(maxHeight) });
      setVisibleLocal(true);
    });

    const onResize = () => setAcPos((p) => ({ ...p }));
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [acVisible, acPos, acItems.length]);

  // ── Autocomplete: scroll selected item into view ──
  useEffect(() => {
    if (!acVisible) return;
    const el = menuRef.current;
    if (!el) return;
    const node = el.querySelectorAll("[data-menu-item]")[acIndex >= 0 ? acIndex : focusIdx];
    node?.scrollIntoView({ block: "nearest" });
  }, [acIndex, focusIdx, acVisible]);

  // ── Autocomplete: filter items on value change ──
  useEffect(() => {
    if (!acVisible) return;
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart ?? 0;
    const token = findTokenAt(ta.value, pos);
    if (!token) { setAcVisible(false); tokenRangeRef.current = null; return; }
    const typed = ta.value.substring(token.start + 1, pos);
    const filtered = BUILT_INS.filter((s) => s.toLowerCase().startsWith((typed || "").toLowerCase()));
    if (!filtered.length) { setAcVisible(false); tokenRangeRef.current = null; }
    else setAcItems(filtered);
  }, [value, acVisible, BUILT_INS, findTokenAt]);

  // ── Autocomplete: mouse-driven focus ──
  useEffect(() => {
    if (!acVisible || !navByMouseRef.current) return;
    const btns = menuRef.current?.querySelectorAll("[data-menu-item]");
    if (btns?.[focusIdx]) {
      try { btns[focusIdx].focus(); } catch { /* ignore */ }
      setAcIndex(focusIdx);
    }
  }, [acVisible, focusIdx]);

  const hasFiles = filesList.length > 0;
  const showFilesPreview = showPreview && hasFiles;
  const isMultiline = computedHeight > MIN_HEIGHT + 4;
  const placeholderHtml = '<span class="pf-placeholder">' + escapeHtml(placeholder) + '</span>';
  const htmlContent = highlighted || placeholderHtml;

  return (
    <div className="panel-field-wrapper">
      {/* ── Label above ── */}
      {label && (
        <div className="panel-field-label">{label}</div>
      )}

      <div className={`panel-field-editor ${isMultiline ? "panel-field-editor--multi" : ""} ${showPreview && value && isMultiline ? "panel-field-editor--has-stats" : ""}`}>
        {/* Layer 1: backgrounds only */}
        {showPreview && (
          <div
            ref={highlightBgRef}
            className="panel-field-hl panel-field-hl--bg"
            aria-hidden="true"
            style={{ height: computedHeight }}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}

        {/* Layer 2: text colors only */}
        {showPreview && (
          <div
            ref={highlightColorRef}
            className="panel-field-hl panel-field-hl--color"
            aria-hidden="true"
            style={{ height: computedHeight }}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}

        {/* Layer 3: textarea */}
        <textarea
          ref={textareaRef}
          className={`panel-field-input ${showPreview ? "panel-field-input--overlay" : ""}`}
          value={value}
          placeholder={!showPreview ? placeholder : ""}
          rows={1}
          onChange={(e) => {
            dispatch(updatePanelData({ id: panelId, field, value: e.target.value }));
            openAutocompleteIfNeeded(e.target);
          }}
          onKeyDown={onTextareaKeyDown}
          onClick={(e) => openAutocompleteIfNeeded(e.target)}
          onScroll={syncScroll}
          spellCheck={false}
        />

        {showPreview && value && isMultiline && (
          <div className="panel-field-stats">
            <span>{stats.chars}</span><span className="panel-field-stats__sep">·</span><span>{stats.lines} стр</span>
            {stats.vars > 0 && (<><span className="panel-field-stats__sep">·</span><span className="panel-field-stats__vars">${stats.vars}</span></>)}
          </div>
        )}
      </div>

      {/* ── Toolbar BELOW the editor (new class name to avoid old absolute styles) ── */}
      {showImageButtons && (
        <div className="panel-field-toolbar-below">
          <button type="button" className="panel-field-toolbar-btn" title="Изображение" onClick={() => onClickUpload("image/*")} disabled={uploading}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
          </button>
          <button type="button" className="panel-field-toolbar-btn" title="Файл" onClick={() => onClickUpload("*/*")} disabled={uploading}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </button>
          <button type="button" className="panel-field-toolbar-btn" title="По ссылке" onClick={onAddByUrl}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          </button>
          {uploading && <div className="panel-field-toolbar-spinner"/>}
          <input ref={fileInputRef} type="file" accept={fileTypeRef.current} hidden onChange={onFileSelected}/>
        </div>
      )}

      {showFilesPreview && (
        <div className="panel-field-files-wrapper">
          <button type="button" className="panel-field-section-toggle" onClick={() => setFilesOpen((p) => !p)} aria-expanded={filesOpen}>
            <span className={`panel-field-section-chevron ${filesOpen ? "open" : ""}`}><svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><path d="M3 1.5L7 5L3 8.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
            <span className="panel-field-section-label">Файлы</span>
            <span className="panel-field-section-count">{filesList.length}</span>
          </button>
          {filesOpen && (
            <div className="panel-field-files-list">
              {filesList.map((file, idx) => (
                <div key={idx} className="file-row">
                  <div className="file-left">
                    {file.mime?.startsWith("image/") ? <img className="file-thumb" src={file.url} alt={file.name} loading="lazy" onError={(e) => { e.currentTarget.style.display="none"; }}/> : <div className="file-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>}
                    <div className="file-meta"><a href={file.url} target="_blank" rel="noreferrer" className="file-name">{file.name||"file"}</a><div className="file-sub">{file.mime||"—"}</div></div>
                  </div>
                  <div className="file-actions">
                    <button type="button" className="file-action" title="Вставить" onClick={() => insertFileLink(file)}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg></button>
                    <button type="button" className="file-action danger" title="Удалить" onClick={() => removeFile(idx)}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {acVisible && acItems.length > 0 && createPortal(
        <div ref={menuRef} className={`panel-autocomplete notion-pop ${acMounted?"open":""}`} role="menu" style={{ position:"fixed", left:menuLayout.left, top:menuLayout.top, zIndex:20000, minWidth:220, maxWidth:320, maxHeight:menuLayout.maxHeight, paddingBottom:6, opacity:visibleLocal?1:0, pointerEvents:visibleLocal?"auto":"none", transition:"opacity 120ms ease, transform 120ms ease" }}>
          <div className="cm-section-label">Переменные</div>
          <div className="cm-items" style={{padding:"6px"}}>
            {acItems.map((it, idx) => (
              <button key={it} data-menu-item role="menuitem" tabIndex={0} className={`cm-btn ${idx===acIndex||idx===focusIdx?"selected":""}`} onMouseDown={(e)=>{e.preventDefault();acceptSuggestion(it);}} onMouseEnter={()=>{navByMouseRef.current=true;setFocusIdx(idx);setAcIndex(idx);}} onFocus={()=>{navByMouseRef.current=true;setFocusIdx(idx);}} style={{textAlign:"left"}}>
                <span className="cm-icon" aria-hidden style={{fontWeight:700,opacity:0.95}}>$</span>
                <span className="cm-label">{it}</span>
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}