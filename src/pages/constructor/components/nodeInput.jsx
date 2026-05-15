// FILE: src/pages/constructor/components/nodeInput.jsx
import React from "react";
import "../styles/nodeInput.scss";
import { PanelContext } from "./panel";
import { GraphContext } from "./graphcontext";
import { useDispatch, useSelector } from "react-redux";
import { addConnection, removeConnection } from "../slices/panelsSlice";

function NodeInput({ children, portId: propPortId }) {
  const panelCtx = React.useContext(PanelContext);
  const { dragLink, setDragLink } = React.useContext(GraphContext);
  const dispatch = useDispatch();
  const connections = useSelector((state) => state.panels.connections || []);

  const portId =
    propPortId ||
    `in-fallback-${panelCtx.id}-${Math.random().toString(36).slice(2, 6)}`;

  const handleMouseUp = (e) => {
	if (e.button !== 0) return;
    if (!dragLink) return;
    if (dragLink.portType !== "output") return;
    if (dragLink.panelId === panelCtx.id) return;

    dispatch(
      addConnection({
        from: { panelId: dragLink.panelId, portId: dragLink.portId },
        to: { panelId: panelCtx.id, portId },
      })
    );
    setDragLink(null);
  };

  const handleRightClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    connections
      .filter((c) => c.to.panelId === panelCtx.id && c.to.portId === portId)
      .forEach((c) => dispatch(removeConnection({ from: c.from, to: c.to })));
  };

  return (
    <div className="node-port node-port--input">
      <div
        id={`input-${panelCtx.id}-${portId}`}
        className="node-port__dot"
        onMouseUp={handleMouseUp}
        onContextMenu={handleRightClick}
      />
      <div className="node-port__content">{children}</div>
    </div>
  );
}

NodeInput.displayName = "NodeInput";
export default NodeInput;