import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function StringReplacePanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="string_replace"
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
      <NodeInput port="in-0">
        <PanelField panelId={id} field="text" label="Исходная строка" placeholder="Привет мир" />
      </NodeInput>
      <NodeInput port="in-1">
        <PanelField panelId={id} field="search" label="Найти" placeholder="мир" />
      </NodeInput>
      <NodeInput port="in-2">
        <PanelField panelId={id} field="replace" label="Заменить на" placeholder="друг" />
      </NodeInput>
      <NodeInput port="in-3">
        <PanelSelectField
          panelId={id} field="replace_all" label="Заменить все"
          options={[
            { value: "true", label: "Все вхождения" },
            { value: "false", label: "Только первое" },
          ]}
        />
      </NodeInput>
      <NodeOutput port="out-0">Результат</NodeOutput>
    </Panel>
  );
}