import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";
import PanelSelectField from "../../components/panelSelectField";

export default function NumberComparePanel({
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
      panelType="number_compare"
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
      <NodeInput port="a">Число</NodeInput>
      <NodeInput port="operator">
        <PanelSelectField panelId={id} field="operator" label="Оператор" placeholder="=" options={[{ value: "==", label: "=" }, { value: "!=", label: "≠" }, { value: ">", label: ">" }, { value: "<", label: "<" }, { value: ">=", label: "≥" }, { value: "<=", label: "≤" }]} />
      </NodeInput>
      <NodeInput port="b">
        <PanelField panelId={id} field="b" label="Сравнить с" placeholder="0" />
      </NodeInput>
    </Panel>
  );
}