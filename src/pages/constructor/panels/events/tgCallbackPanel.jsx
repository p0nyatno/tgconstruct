import React from "react";
import Panel from "../../components/panel";
import NodeOutput from "../../components/nodeOutput";
import NodeInput from "../../components/nodeInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function TgCallbackInputPanel({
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
      panelType="tg_callback_input"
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
      <NodeInput port="filter">
        <PanelField panelId={id} field="callback_filter" label="Callback data" placeholder="Пусто = любой callback" />
      </NodeInput>
      <NodeOutput port="callback_data">Callback data</NodeOutput>
      <NodeOutput port="chat_id">Айди чата</NodeOutput>
      <NodeOutput port="user_id">Айди пользователя</NodeOutput>
      <NodeOutput port="update">update</NodeOutput>
      <NodeOutput port="message_text">Текст сообщения</NodeOutput>
    </Panel>
  );
}