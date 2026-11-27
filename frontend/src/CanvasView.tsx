import type { ReactNode } from "react";
import {
  Background,
  BackgroundVariant,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useViewport,
  useViewportStore,
  type FitViewOptions,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowLeftIcon, ChevronDownIcon, FileIcon, MinusIcon, PlusIcon, SearchXIcon, WifiOffIcon } from "lucide-react";
import type { CanvasStatus } from "@/backend";
import { Button } from "@/components/ui/button";
import ConnectAgentDialog from "@/ConnectAgentDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { useCanvas } from "@/hooks/useCanvas";
import { useFrameNodes, type FrameNode } from "@/hooks/useFrameNodes";
import { PeerCursors, PresenceAvatars } from "@/Presence";
import type { Frame } from "@design-terse/schemas";

type FrameSize = { width: number; height: number };

const nodeTypes = { frame: FrameNodeView };
const fitViewOptions: FitViewOptions = { padding: "48px", maxZoom: 1 };
const deleteKeys = ["Backspace", "Delete"];
const framePresets = [
  { name: "Desktop", width: 1440, height: 1024 },
  { name: "Tablet", width: 768, height: 1024 },
  { name: "Mobile", width: 390, height: 844 },
];

export default function CanvasView({ id }: { id: string }) {
  return (
    <ReactFlowProvider>
      <CanvasPage id={id} />
    </ReactFlowProvider>
  );
}

function CanvasPage({ id }: { id: string }) {
  const { canvas, frames, peers, status, reconnect, addFrame, dragFrame, moveFrame, deleteFrame, moveCursor } = useCanvas(id);
  const { fitBounds, screenToFlowPosition } = useReactFlow();

  function createFrame(size: FrameSize) {
    fitBounds(addFrame(size), { padding: "48px" });
  }

  const { nodes, onNodesChange, onNodeDragStop, onNodesDelete } = useFrameNodes(frames, {
    drag: dragFrame,
    drop: moveFrame,
    delete: deleteFrame,
  });

  return (
    <div className="flex h-dvh flex-col">
      <title>{`${canvas?.name ?? "Canvas"} · Design Terse`}</title>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3 sm:px-4">
        <Button asChild variant="ghost" size="icon-lg" className="max-sm:size-11">
          <a href="/" aria-label="Back to Canvases">
            <ArrowLeftIcon />
          </a>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{canvas?.name}</h1>
        {status === "closed" && frames !== null && (
          <>
            <span role="status" className="text-sm text-muted-foreground">
              Disconnected
            </span>
            <Button variant="outline" size="lg" onClick={reconnect} className="max-sm:h-11">
              Reconnect
            </Button>
          </>
        )}
        <PresenceAvatars peers={peers} />
        <ConnectAgentDialog canvas={canvas} />
        <NewFrameMenu disabled={status !== "open"} onCreate={createFrame} />
      </header>

      <main className="relative flex-1">
        {nodes && (
          <ReactFlow
            nodes={nodes}
            onNodesChange={onNodesChange}
            onNodeDragStop={onNodeDragStop}
            onNodesDelete={onNodesDelete}
            onPointerMove={(event) => moveCursor(screenToFlowPosition({ x: event.clientX, y: event.clientY }))}
            onPointerLeave={() => moveCursor(null)}
            deleteKeyCode={deleteKeys}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={fitViewOptions}
            minZoom={0.05}
            maxZoom={4}
            panOnScroll
            nodesConnectable={false}
            attributionPosition="bottom-left"
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={2} color="var(--border)" bgColor="var(--background)" />
            <PeerCursors peers={peers} />
            {nodes.length > 0 && (
              <Panel position="bottom-right">
                <ZoomControls />
              </Panel>
            )}
          </ReactFlow>
        )}

        <div className="pointer-events-none absolute inset-0 grid place-items-center p-4">
          <CanvasState status={status} frames={frames} onRetry={reconnect} onCreate={createFrame} />
        </div>
      </main>
    </div>
  );
}

function FrameNodeView({ data, selected }: NodeProps<FrameNode>) {
  const zoom = useViewportStore((state) => state.transform[2]);
  return (
    <iframe
      title={data.title}
      srcDoc={data.html}
      sandbox=""
      className={`pointer-events-none size-full bg-white ${selected ? "outline-solid outline-blue-500" : ""}`}
      // Divided by zoom so the outline stays 2px on screen at any zoom level.
      style={{ outlineWidth: 2 / zoom }}
    />
  );
}

function NewFrameMenu({ disabled, onCreate }: { disabled?: boolean; onCreate: (size: FrameSize) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <Button size="lg" className="max-sm:h-11">
          <PlusIcon />
          New Frame
          <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {framePresets.map(({ name, ...size }) => (
          <DropdownMenuItem key={name} onSelect={() => onCreate(size)}>
            {name}
            <DropdownMenuShortcut className="tabular-nums tracking-normal">
              {size.width} × {size.height}
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ZoomControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  return (
    <div className="flex items-center gap-0.5 rounded-lg border bg-card p-0.5">
      <Button variant="ghost" size="icon" aria-label="Zoom Out" onClick={() => zoomOut()} className="max-sm:size-11">
        <MinusIcon />
      </Button>
      <Button
        variant="ghost"
        aria-label="Zoom to Fit"
        onClick={() => fitView(fitViewOptions)}
        className="w-14 tabular-nums max-sm:h-11"
      >
        {Math.round(zoom * 100)}%
      </Button>
      <Button variant="ghost" size="icon" aria-label="Zoom In" onClick={() => zoomIn()} className="max-sm:size-11">
        <PlusIcon />
      </Button>
    </div>
  );
}

function CanvasState({
  status,
  frames,
  onRetry,
  onCreate,
}: {
  status: CanvasStatus;
  frames: Frame[] | null;
  onRetry: () => void;
  onCreate: (size: FrameSize) => void;
}) {
  if (status === "not-found") {
    return (
      <Message icon={<SearchXIcon />} title="Canvas Not Found" description="It may have been deleted, or you don’t have access.">
        <Button asChild variant="outline" size="lg">
          <a href="/">Back to Canvases</a>
        </Button>
      </Message>
    );
  }
  if (status === "failed" || (status === "closed" && frames === null)) {
    return (
      <Message icon={<WifiOffIcon />} title="Canvas Couldn’t Load" description="Check your connection & try again.">
        <Button variant="outline" size="lg" onClick={onRetry}>
          Try Again
        </Button>
      </Message>
    );
  }
  if (frames === null) {
    return <Spinner aria-label="Loading canvas" className="delayed-appear size-5 text-muted-foreground motion-reduce:animate-none" />;
  }
  if (frames.length === 0) {
    return (
      <Message icon={<FileIcon />} title="This Canvas Is Empty" description="Add a frame to start designing.">
        <NewFrameMenu disabled={status !== "open"} onCreate={onCreate} />
      </Message>
    );
  }
  return null;
}

function Message({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children?: ReactNode }) {
  return (
    <Empty className="pointer-events-auto max-w-sm flex-none border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}
