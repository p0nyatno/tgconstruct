import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function ArrayPopPanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="array_pop"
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
      <NodeOutput port="out-0">Элемент</NodeOutput>
      <NodeOutput port="length">Длина</NodeOutput>
    </Panel>
  );
}