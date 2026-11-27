import { useState } from "react";
import type { Node, OnNodeDrag, OnNodesChange, XYPosition } from "@xyflow/react";
import type { Frame } from "@design-terse/schemas";

export type FrameNode = Node<{ html: string; title: string }, "frame">;

type MoveHandler = (id: string, position: XYPosition) => void;

/** Turns frames into React Flow nodes. Follows the frame being dragged, calling onDrag as it moves and onDrop when it's let go. */
export function useFrameNodes(frames: Frame[] | null, on: { drag: MoveHandler; drop: MoveHandler }) {
  const [dragging, setDragging] = useState<{ id: string; position: XYPosition } | null>(null);

  const nodes: FrameNode[] | undefined = frames?.map((frame, index) => ({
    id: frame.id,
    type: "frame",
    position: dragging?.id === frame.id ? dragging.position : { x: frame.x, y: frame.y },
    width: frame.width,
    height: frame.height,
    data: { html: frame.html, title: `Frame ${index + 1}` },
  }));

  const onNodesChange: OnNodesChange<FrameNode> = (changes) => {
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

  return { nodes, onNodesChange, onNodeDragStop };
}
