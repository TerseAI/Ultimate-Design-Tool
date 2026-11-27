import { useState } from "react";
import type { Node, OnNodeDrag, OnNodesChange, OnNodesDelete, XYPosition } from "@xyflow/react";
import type { Frame } from "@design-terse/schemas";

export type FrameNode = Node<{ html: string; title: string }, "frame">;

type MoveHandler = (id: string, position: XYPosition) => void;

/**
 * Turns frames into React Flow nodes and tracks which are selected.
 * Follows the frame being dragged, calling drag as it moves and drop when it's let go, and delete for selected frames removed with the keyboard.
 */
export function useFrameNodes(frames: Frame[] | null, on: { drag: MoveHandler; drop: MoveHandler; delete: (id: string) => void }) {
  const [dragging, setDragging] = useState<{ id: string; position: XYPosition } | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const nodes: FrameNode[] | undefined = frames?.map((frame, index) => ({
    id: frame.id,
    type: "frame",
    position: dragging?.id === frame.id ? dragging.position : { x: frame.x, y: frame.y },
    width: frame.width,
    height: frame.height,
    selected: selected.has(frame.id),
    data: { html: frame.html, title: `Frame ${index + 1}` },
  }));

  const onNodesChange: OnNodesChange<FrameNode> = (changes) => {
    const selections = changes.getByType("select");
    if (selections.length) {
      setSelected((previous) => {
        const next = new Set(previous);
        for (const { id, selected } of selections) {
          if (selected) next.add(id);
          else next.delete(id);
        }
        return next;
      });
    }
    for (const change of changes) {
      if (change.type !== "position" || !change.position) continue;
      setDragging({ id: change.id, position: change.position });
      on.drag(change.id, change.position);
    }
  };

  const onNodeDragStop: OnNodeDrag<FrameNode> = (_event, node) => {
    on.drop(node.id, node.position);
    setDragging(null);
  };

  const onNodesDelete: OnNodesDelete<FrameNode> = (deleted) => {
    for (const node of deleted) on.delete(node.id);
  };

  return { nodes, onNodesChange, onNodeDragStop, onNodesDelete };
}
