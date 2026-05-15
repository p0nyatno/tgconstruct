// FILE: src/pages/constructor/components/nodeOutput.jsx
import React from "react";
import "../styles/nodeOutput.scss";
import { PanelContext } from "./panel";
import { GraphContext } from "./graphcontext";

function NodeOutput({ children, portId: propPortId }) {
  const panelCtx = React.useContext(PanelContext);
  const { setDragLink } = React.useContext(GraphContext);

  const portId =
    propPortId ||
    `out-fallback-${panelCtx.id}-${Math.random().toString(36).slice(2, 6)}`;

const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setDragLink({
      panelId: panelCtx.id,
      portId,
      portType: "output",
    });
  };

  return (
    <div className="node-port node-port--output">
      <div className="node-port__content">{children}</div>
      <div
        id={`output-${panelCtx.id}-${portId}`}
        className="node-port__dot"
        onMouseDown={handleMouseDown}
      />
    </div>
  );
}

NodeOutput.displayName = "NodeOutput";
export default NodeOutput;