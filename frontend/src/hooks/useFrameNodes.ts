import { useState } from "react";
import type { Node, OnNodeDrag, OnNodesChange, XYPosition } from "@xyflow/react";
import type { Frame } from "@design-terse/schemas";

export type FrameNode = Node<{ html: string; title: string }, "frame">;

/** Turns frames into React Flow nodes. Follows the frame being dragged and calls onMove when it's dropped. */
export function useFrameNodes(frames: Frame[] | null, onMove: (id: string, position: XYPosition) => void) {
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
      if (change.type === "position" && change.position) setDragging({ id: change.id, position: change.position });
    }
  };

  const onNodeDragStop: OnNodeDrag<FrameNode> = (_event, node) => {
    onMove(node.id, node.position);
    setDragging(null);
  };

  return { nodes, onNodesChange, onNodeDragStop };
}
