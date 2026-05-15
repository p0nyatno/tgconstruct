import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function StringTemplatePanel({
  id, parentRef, scale, offset, openContextMenu, name, ...rest
}) {
  return (
    <Panel
      id={id}
      name={name}
      panelType="string_template"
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
	  <NodeInput port="template">
		<PanelField panelId={id} field="template" label="Шаблон" placeholder="Удалено: {0}. Осталось: {1}" />
	  </NodeInput>
      <NodeInput port="in-0">
        <PanelField panelId={id} field="in-0" label="Данные" placeholder="массив или объект" />
      </NodeInput>
      <NodeOutput port="out-0">Результат</NodeOutput>
    </Panel>
  );
}