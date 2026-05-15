import React from "react";
import Panel from "../../components/panel";
import NodeInput from "../../components/nodeInput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";
import PanelField from "../../components/panelField";

export default function StringRegexPanel({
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
      panelType="string_regex"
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
      <NodeInput port="in-0">Строка</NodeInput>
      <NodeInput port="in-1">
        <PanelField panelId={id} field="pattern" label="Regex" placeholder="^hello.*" />
      </NodeInput>
    </Panel>
  );
}