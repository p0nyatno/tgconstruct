// FILE: src/pages/constructor/components/execOutput.jsx
import React from "react";
import { PanelContext } from "./panel";
import { GraphContext } from "./graphcontext";
import "../styles/exec.scss";

export default function ExecOutput({ portId = "exec" }) {
  const panelCtx = React.useContext(PanelContext);
  const { setDragLink, removeConnectionByPort } = React.useContext(GraphContext);

const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setDragLink({
      panelId: panelCtx.id,
      portId,
      portType: "exec",
      direction: "out",
    });
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    removeConnectionByPort(panelCtx.id, portId);
  };

  return (
    <div
      id={`exec-output-${panelCtx.id}-${portId}`}
      className="exec-port exec-port--out"
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
      title="Exec Out"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
        <polygon points="0,0 10,5 0,10" />
      </svg>
    </div>
  );
}

ExecOutput.displayName = "ExecOutput";