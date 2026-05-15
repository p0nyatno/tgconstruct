import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function MathPanel({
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
      panelType="math_operation"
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
        <PanelField panelId={id} field="a" label="Число A" placeholder="0" />
      </NodeInput>
      <NodeInput port="in-1">
        <PanelSelectField panelId={id} field="operation" label="Операция" placeholder="+" options={[{ value: "add", label: "Сложение" }, { value: "subtract", label: "Вычитание" }, { value: "multiply", label: "Умножение" }, { value: "divide", label: "Деление" }]} />
      </NodeInput>
      <NodeInput port="in-2">
        <PanelField panelId={id} field="b" label="Число B" placeholder="0" />
      </NodeInput>
      <NodeOutput port="out-0">Результат</NodeOutput>
    </Panel>
  );
}