import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function ForeachPanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="foreach"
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
      {/* exec-in */}
      <ExecInput />

      {/* in-0 */}
      <NodeInput port="in-0">
        <PanelField
          panelId={id}
          field="in-0"
          label="Массив"
          placeholder="[1,2,3] / $my_list"
        />
      </NodeInput>

      {/* exec-out (N раз) */}
      <ExecOutput port="exec-out" />

      {/* item */}
      <NodeOutput port="item">Элемент</NodeOutput>

      {/* index */}
      <NodeOutput port="index">Индекс</NodeOutput>

      {/* length */}
      <NodeOutput port="length">Длина</NodeOutput>
    </Panel>
  );
}