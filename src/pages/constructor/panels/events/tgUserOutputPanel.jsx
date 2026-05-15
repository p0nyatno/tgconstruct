import React from "react";
import Panel from "../../components/panel";
import NodeOutput from "../../components/nodeOutput";
import ExecOutput from "../../components/execOutput";

export default function TgUserOutputPanel({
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
      panelType="tg_user_output"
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
      <ExecOutput />
      <NodeOutput port="text">Текст</NodeOutput>
      <NodeOutput port="chat_id">Айди чата</NodeOutput>
      <NodeOutput port="user_id">Айди пользователя</NodeOutput>
      <NodeOutput port="update">update</NodeOutput>
    </Panel>
  );
}