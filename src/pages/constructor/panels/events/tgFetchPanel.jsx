import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function TgFetchPanel({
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
      panelType="fetch_panel"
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
        <PanelField panelId={id} field="url" label="URL" placeholder="https://api.example.com/data" />
      </NodeInput>
      <NodeInput port="method">
        <PanelSelectField
          panelId={id}
          field="method"
          label="Метод"
          placeholder="GET"
          options={[
            { value: "GET",    label: "GET" },
            { value: "POST",   label: "POST" },
            { value: "PUT",    label: "PUT" },
            { value: "PATCH",  label: "PATCH" },
            { value: "DELETE", label: "DELETE" },
            { value: "HEAD",   label: "HEAD" },
          ]}
        />
      </NodeInput>
      <NodeInput port="body">
        <PanelField
          panelId={id}
          field="body"
          label="Тело запроса"
          placeholder='{"key": "value"} или $variable'
          showPreview
        />
      </NodeInput>
      <NodeInput port="headers">
        <PanelField panelId={id} field="headers" label="Заголовки" placeholder='{"Authorization": "Bearer ..."}'  showPreview />
      </NodeInput>
      <NodeInput port="timeout">
        <PanelField panelId={id} field="timeout" label="Таймаут (мс)" placeholder="5000" />
      </NodeInput>
      <NodeOutput port="body">Ответ</NodeOutput>
      <NodeOutput port="status">Статус</NodeOutput>
      <NodeOutput port="headers">Заголовки</NodeOutput>
    </Panel>
  );
}