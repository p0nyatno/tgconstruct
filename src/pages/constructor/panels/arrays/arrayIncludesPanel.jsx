import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function ArrayIncludesPanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="array_includes"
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
      <ExecOutput label="Условие" />
      <NodeInput port="in-0">
        <PanelField panelId={id} field="array" label="Массив" placeholder="имя переменной или JSON" />
      </NodeInput>
      <NodeInput port="in-1">
        <PanelField panelId={id} field="value" label="Искать" placeholder="значение" />
      </NodeInput>
      <NodeOutput port="index">Индекс</NodeOutput>
    </Panel>
  );
}