import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";
import TgButtonBuilder from "../../components/TgButtonBuilder";

export default function TgEditMessagePanel({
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
      panelType="tg_edit_message"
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
      <NodeInput port="text">
        <PanelField panelId={id} field="text" label="Новый текст" placeholder="Текст сообщения" showImageButtons={true} showPreview={true} />
      </NodeInput>
      <NodeInput port="chat_id">
        <PanelField panelId={id} field="chat_id" label="ID чата" placeholder="$chat_id" />
      </NodeInput>
      <NodeInput port="message_id">
        <PanelField panelId={id} field="message_id" label="ID сообщения" placeholder="Авто (последнее)" />
      </NodeInput>
      <NodeInput port="parse_mode">
        <PanelSelectField panelId={id} field="parse_mode" label="Стилизатор" placeholder="Выбрать" options={[{ value: "", label: "Без" }, { value: "HTML", label: "HTML" }, { value: "MarkdownV2", label: "MarkdownV2" }]} />
      </NodeInput>
	    <NodeInput port="reply_markup">
        <TgButtonBuilder panelId={id} field="buttons" />
      </NodeInput>
    </Panel>
  );
}