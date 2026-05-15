import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function SubstringPanel({
  id,
  parentRef,
  scale,
  offset,
  openContextMenu,
  name,
  ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="substring"
      parentRef={parentRef}
      scale={scale}
      offset={offset}
      openContextMenu={openContextMenu}
      isSelected={rest.isSelected}
      selectedCount={rest.selectedCount}
      onToggleSelect={rest.onToggleSelect}
      onSetSelected={rest.onSetSelected}
      onGroupDragStart={rest.onGroupDragStart}
    >
      <ExecInput />
      <ExecOutput />
      <NodeInput port="in-0">Строка</NodeInput>
      <NodeInput port="in-1">
        <PanelField panelId={id} field="start" label="Начало" placeholder="0" />
      </NodeInput>
      <NodeInput port="in-2">
        <PanelField panelId={id} field="length" label="Длина" placeholder="Всё" />
      </NodeInput>
      <NodeOutput port="out-0">Результат</NodeOutput>
    </Panel>
  );
}