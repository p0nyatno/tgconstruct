import React from "react";
import Panel from "../../components/panel";
import NodeOutput from "../../components/nodeOutput";
import PanelField from "../../components/panelField";

export default function NumberStaticPanel({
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
      panelType="number_static"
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
      <PanelField panelId={id} field="value" label="Число" placeholder="42" />
      <NodeOutput port="out-0">Значение</NodeOutput>
    </Panel>
  );
}