import React from "react";
import Panel from "../../components/panel";
import NodeOutput from "../../components/nodeOutput";
import PanelField from "../../components/panelField";

export default function TextStaticPanel({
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
      panelType="text_static"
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
      <PanelField panelId={id} field="text" placeholder="Введите текст" showImageButtons={true} showPreview={true} />
      <NodeOutput port="out-0">Результат</NodeOutput>
    </Panel>
  );
}