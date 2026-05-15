// panels/ifPanel.jsx
import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";

export default function IfPanel({ id, parentRef, scale, offset, openContextMenu, name, ...rest}) {
  return (
    <Panel
      id={id}
      name={name}
      parentRef={parentRef}
      scale={scale}
      offset={offset}
      openContextMenu={openContextMenu}
    >
      <ExecInput />

      <NodeInput>condition</NodeInput>

      <ExecOutput portId="true">true</ExecOutput>
      <ExecOutput portId="false">false</ExecOutput>
    </Panel>
  );
}
