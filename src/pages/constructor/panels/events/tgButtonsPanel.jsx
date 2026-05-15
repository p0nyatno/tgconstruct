import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function TgButtonsPanel({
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
      panelType="tg_buttons"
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
        <PanelField panelId={id} field="text" label="Текст кнопки" placeholder="Нажми" />
      </NodeInput>
      <NodeInput port="callback">
        <PanelField panelId={id} field="callback" label="Callback data" placeholder="btn_action" />
      </NodeInput>
      <NodeInput port="type">
        <PanelSelectField panelId={id} field="type" label="Тип кнопки" placeholder="Inline" options={[{ value: "inline", label: "Inline" }, { value: "reply", label: "Keyboard" }]} />
      </NodeInput>
      <NodeOutput port="markup">Кнопка</NodeOutput>
    </Panel>
  );
}