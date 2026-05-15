import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function ArraySetPanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="array_set"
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
      <NodeInput port="name">
        <PanelField panelId={id} field="name" label="Массив" placeholder="$my_list" />
      </NodeInput>
      <NodeInput port="index">
        <PanelField panelId={id} field="index" label="Индекс" placeholder="0" />
      </NodeInput>
      <NodeInput port="value">
        <PanelField panelId={id} field="value" label="Новое значение" placeholder="значение" />
      </NodeInput>
      <NodeOutput port="out-0">Массив</NodeOutput>
      <NodeOutput port="old">Старое значение</NodeOutput>
      <NodeOutput port="length">Длина</NodeOutput>
    </Panel>
  );
}