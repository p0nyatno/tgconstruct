import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function TgDeleteMessagePanel({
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
      panelType="tg_delete_message"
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
      <NodeInput port="chat_id">
        <PanelField panelId={id} field="chat_id" label="ID чата" placeholder="$chat_id" />
      </NodeInput>
      <NodeInput port="message_id">
        <PanelField panelId={id} field="message_id" label="ID сообщения" placeholder="Авто (последнее)" />
      </NodeInput>
    </Panel>
  );
}