import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function WsListenerPanel({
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
      panelType="ws_listener"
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
      <NodeInput port="url">
        <PanelField panelId={id} field="url" label="WSS URL" placeholder="wss://example.com/stream" />
      </NodeInput>
      <NodeInput port="action">
        <PanelSelectField panelId={id} field="action" label="Действие" placeholder="Connect" options={[{ value: "connect", label: "Connect" }, { value: "disconnect", label: "Disconnect" }, { value: "send", label: "Send" }, { value: "status", label: "Status" }]} />
      </NodeInput>
      <NodeInput port="payload">
        <PanelField panelId={id} field="send_payload" label="Payload" placeholder="Данные для отправки" showPreview={true} />
      </NodeInput>
      <NodeInput port="per_chat">
        <PanelSelectField panelId={id} field="per_chat" label="Область" options={[{ value: "false", label: "Глобальный" }, { value: "true", label: "По чатам" }]} />
      </NodeInput>
      <NodeInput port="auto_reconnect">
        <PanelSelectField panelId={id} field="auto_reconnect" label="Авто-реконнект" options={[{ value: "true", label: "Вкл" }, { value: "false", label: "Выкл" }]} />
      </NodeInput>
      <NodeOutput port="status">Статус</NodeOutput>
      <NodeOutput port="message">Сообщение</NodeOutput>
    </Panel>
  );
}