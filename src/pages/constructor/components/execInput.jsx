// FILE: src/pages/constructor/components/execInput.jsx
import React from "react";
import { PanelContext } from "./panel";
import { GraphContext } from "./graphcontext";
import "../styles/exec.scss";

export default function ExecInput({ portId = "exec" }) {
  const panelCtx = React.useContext(PanelContext);
  const { dragLink, setDragLink, addConnection, removeConnectionByPort } = React.useContext(GraphContext);

  const handleMouseUp = () => {
	if (e.button !== 0) return;
    if (!dragLink || dragLink.portType !== "exec") return;
    addConnection({
      from: { panelId: dragLink.panelId, portId: dragLink.portId, portType: "exec" },
      to:   { panelId: panelCtx.id, portId, portType: "exec" },
    });
    setDragLink(null);
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    removeConnectionByPort(panelCtx.id, portId);
  };

  return (
    <div
      id={`exec-input-${panelCtx.id}-${portId}`}
      className="exec-port exec-port--in"
      onMouseUp={handleMouseUp}
      onContextMenu={handleContextMenu}
      title="Exec In"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
        <polygon points="0,0 10,5 0,10" />
      </svg>
    </div>
  );
}

ExecInput.displayName = "ExecInput";