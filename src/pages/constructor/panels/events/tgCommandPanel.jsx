import React from "react";
import Panel from "../../components/panel";
import NodeOutput from "../../components/nodeOutput";
import NodeInput from "../../components/nodeInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function TgCommandPanel({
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
      panelType="tg_command"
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
      <NodeInput port="command">
        <PanelField panelId={id} field="command" label="Команда" placeholder="start" />
      </NodeInput>
      <NodeOutput port="args">Аргументы</NodeOutput>
      <NodeOutput port="command">Команда</NodeOutput>
      <NodeOutput port="chat_id">Айди чата</NodeOutput>
      <NodeOutput port="user_id">Айди пользователя</NodeOutput>
      <NodeOutput port="update">update</NodeOutput>
    </Panel>
  );
}