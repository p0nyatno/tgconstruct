import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function SetVariablePanel({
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
      panelType="set_variable"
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
        <NodeInput port="value">
        <PanelField panelId={id} field="value" label="Значение" placeholder="123" />
      </NodeInput>
      <NodeInput port="name">
        <PanelField panelId={id} field="name" label="Имя переменной" placeholder="my_var" />
      </NodeInput>
      <NodeInput port="scope">
        <PanelSelectField panelId={id} field="scope" label="Область" placeholder="Локальная" options={[{ value: "local", label: "Локальная (чат)" }, { value: "global", label: "Глобальная" }]} />
      </NodeInput>
    </Panel>
  );
}