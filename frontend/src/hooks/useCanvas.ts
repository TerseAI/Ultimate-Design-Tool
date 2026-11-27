import { useEffect, useRef, useState } from "react";
import { openCanvas, type CanvasConnection, type CanvasPeer, type CanvasStatus } from "@/backend";
import { nextFramePosition, type Canvas, type Frame, type Point } from "@design-terse/schemas";

const blankHtml = "<!doctype html><html><body></body></html>";

/** Connects to a canvas, keeps its frames and the people on it live, and adds new frames. */
export function useCanvas(id: string) {
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [peers, setPeers] = useState<CanvasPeer[]>([]);
  const [status, setStatus] = useState<CanvasStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const connection = useRef<CanvasConnection | null>(null);

  useEffect(() => {
    const opened = openCanvas(id, { canvas: setCanvas, frames: setFrames, peers: setPeers, status: setStatus });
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

  /** Shows this pointer to everyone else, in canvas coordinates; null when it leaves the canvas. */
  function moveCursor(position: Point | null) {
    connection.current?.moveCursor(position);
  }

  return { canvas, frames, peers, status, reconnect, addFrame, dragFrame, moveFrame, deleteFrame, moveCursor };
}
