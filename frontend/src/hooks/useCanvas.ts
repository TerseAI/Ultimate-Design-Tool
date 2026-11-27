import { useEffect, useRef, useState } from "react";
import { openCanvas, type CanvasConnection, type CanvasStatus } from "@/backend";
import type { Canvas, Frame } from "@design-terse/schemas";

const frameGap = 100;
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
    const existing = frames ?? [];
    const frame: Frame = {
      id: crypto.randomUUID(),
      html: blankHtml,
      x: existing.length ? Math.max(...existing.map((f) => f.x + f.width)) + frameGap : 0,
      y: existing.length ? Math.min(...existing.map((f) => f.y)) : 0,
      ...size,
    };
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

  return { canvas, frames, status, reconnect, addFrame, dragFrame, moveFrame };
}
