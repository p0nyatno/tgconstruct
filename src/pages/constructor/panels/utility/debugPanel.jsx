import React from "react";
import Panel from "../../components/panel";
import { useSelector } from "react-redux";

export default function DebugPanel({ id, parentRef, scale, offset, openContextMenu }) {
  const panelsById = useSelector((s) => s.panels.byId);
  const allIds = useSelector((s) => s.panels.allIds);
  const connections = useSelector((s) => s.panels.connections) || [];

  const exportJSON = () => {
    const payload = {
      panels: allIds.map(pid => ({ id: pid, ...panelsById[pid] })),
      connections
    };
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2))
      .then(() => console.info("Debug JSON copied to clipboard"))
      .catch(() => console.log("Clipboard unavailable", payload));
  };

  const renderValue = (value) => {
    // если value объект {value, label}, преобразуем в строку
    if (value && typeof value === 'object') {
      if ('label' in value && 'value' in value) return `${value.label} (${value.value})`;
      return JSON.stringify(value);
    }
    return String(value);
  };

  return (
    <Panel id={id} name="Debug" parentRef={parentRef} scale={scale} offset={offset} openContextMenu={openContextMenu}>
      <div style={{ width: 380, maxHeight: 360, overflow: "auto", padding: 8, fontSize: 13, boxSizing: "border-box" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <button onClick={exportJSON}>Копировать JSON</button>
        </div>

        <section style={{ marginBottom: 8 }}>
          <strong>Панели ({allIds.length})</strong>
          <ul style={{ margin: 6, paddingLeft: 18 }}>
            {allIds.map(pid => {
              const p = panelsById[pid] || {};
              const panelFields = p.data || {};

              return (
                <li key={pid} style={{ marginBottom: 4 }}>
                  <code style={{ fontSize: 12 }}>{pid}</code>
                  {" — "}
                  <small>{p.type || "?"} {p.name ? `(${p.name})` : ""}</small>

                  <div style={{ fontSize: 12, color: "#666" }}>
                    pos: {Math.round(p.x ?? 0)}, {Math.round(p.y ?? 0)}
                  </div>

                  {Object.keys(panelFields).length > 0 && (
                    <div style={{ fontSize: 12, color: "#444", marginLeft: 12 }}>
                      {Object.entries(panelFields).map(([field, value]) => (
                        <div key={field}>
                          <strong>{field}:</strong> {renderValue(value) ?? "<пусто>"}
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
            {allIds.length === 0 && <li style={{ color: "#666" }}>Панелей нет</li>}
          </ul>
        </section>

        <section>
          <strong>Соединения ({connections.length})</strong>
          <ul style={{ margin: 6, paddingLeft: 18 }}>
            {connections.map((c, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                <code style={{ fontSize: 12 }}>
                  {c.from.panelId}:{c.from.portId} → {c.to.panelId}:{c.to.portId}
                </code>
              </li>
            ))}
            {connections.length === 0 && <li style={{ color: "#666" }}>Соединений нет</li>}
          </ul>
        </section>
      </div>
    </Panel>
  );
}