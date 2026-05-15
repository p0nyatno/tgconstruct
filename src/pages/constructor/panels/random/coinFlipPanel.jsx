import React from "react";
import Panel from "../../components/panel";
import NodeOutput from "../../components/nodeOutput";
import ExecInput from "../../components/execInput";
import ExecOutput from "../../components/execOutput";

export default function CoinFlipPanel({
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
      panelType="coin_flip"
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
      <NodeOutput port="out-0">Результат</NodeOutput>
    </Panel>
  );
}