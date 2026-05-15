import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function ArrayJoinPanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="array_join"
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
      <NodeInput port="in-0">
        <PanelField panelId={id} field="array" label="Массив" placeholder="$my_list" />
      </NodeInput>
      <NodeInput port="in-1">
        <PanelField panelId={id} field="delimiter" label="Разделитель" placeholder="," />
      </NodeInput>
      <NodeOutput port="out-0">Строка</NodeOutput>
    </Panel>
  );
}