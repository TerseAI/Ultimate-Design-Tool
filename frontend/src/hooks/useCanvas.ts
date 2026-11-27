import { useEffect, useRef, useState } from "react";
import { openCanvas, type CanvasConnection, type CanvasStatus } from "@/backend";
import { nextFramePosition, type Canvas, type Frame } from "@design-terse/schemas";

const blankHtml = "<!doctype html><html><body></body></html>";

/** Connects to a canvas, keeps its frames live, and adds new ones. */
export function useCanvas(id: string) {
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [status, setStatus] = useState<CanvasStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const connection = useRef<CanvasConnection | null>(null);

  useEffect(() => {
    const opened = openCanvas(id, { canvas: setCanvas, frames: setFrames, status: setStatus });
    connection.current = opened;
    return opened.close;
  }, [id, attempt]);

  function reconnect() {
    setStatus("loading");
    setAttempt((a) => a + 1);
  }

  /** Adds a blank frame to the right of the existing ones and returns it. */
  function addFrame(size: { width: number; height: number }): Frame {
    const frame: Frame = { id: crypto.randomUUID(), html: blankHtml, ...nextFramePosition(frames ?? []), ...size };
    connection.current?.saveFrame(frame);
    return frame;
  }

  /** Shows a frame's position to others while it's dragged, without saving it. */
  function dragFrame(id: string, position: { x: number; y: number }) {
    connection.current?.moveFrame(id, position);
  }

  /** Saves a frame's new position, e.g. when it's dropped. */
  function moveFrame(id: string, position: { x: number; y: number }) {
    const frame = frames?.find((f) => f.id === id);
    if (frame && (frame.x !== position.x || frame.y !== position.y)) connection.current?.saveFrame({ ...frame, ...position });
  }

  function deleteFrame(id: string) {
    connection.current?.deleteFrame(id);
  }

  return { canvas, frames, status, reconnect, addFrame, dragFrame, moveFrame, deleteFrame };
}
