import type { ReactNode } from "react";
import { BotIcon, CheckIcon, CopyIcon, ExternalLinkIcon, InfoIcon } from "lucide-react";
import { backendUrl } from "@/backend";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCopy } from "@/hooks/useCopy";
import type { Canvas } from "@design-terse/schemas";

const serverName = "design-terse";
const mcpUrl = `${backendUrl}/mcp`;
const isLocal = ["localhost", "127.0.0.1"].includes(new URL(mcpUrl).hostname);

const cursorInstallUrl = `cursor://anysphere.cursor-deeplink/mcp/install?name=${serverName}&config=${btoa(JSON.stringify({ url: mcpUrl }))}`;
const vscodeInstallUrl = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: serverName, type: "http", url: mcpUrl }))}`;

type Step = { text: ReactNode; copy?: string; install?: { href: string; label: string } };

const agents: { id: string; name: string; steps: Step[]; note?: ReactNode }[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    steps: [
      { text: "Run this in your terminal:", copy: `claude mcp add --transport http ${serverName} ${mcpUrl}` },
      { text: <>Start Claude Code, run <Code>/mcp</Code>, choose {serverName}, and sign in.</> },
    ],
  },
  {
    id: "cursor",
    name: "Cursor",
    steps: [
      { text: "Add the server, then confirm the install in Cursor:", install: { href: cursorInstallUrl, label: "Add to Cursor" } },
      { text: <>In Cursor Settings → MCP, sign in to {serverName} when it asks.</> },
    ],
  },
  {
    id: "codex",
    name: "Codex",
    steps: [
      { text: "Run this in your terminal:", copy: `codex mcp add ${serverName} --url ${mcpUrl}` },
      { text: "Then sign in:", copy: `codex mcp login ${serverName}` },
    ],
  },
  {
    id: "claude",
    name: "Claude",
    steps: [
      { text: <>In Claude, go to Customize → Connectors, click + Add, then Add custom connector.</> },
      { text: "Name it Design Terse and paste this URL:", copy: mcpUrl },
      { text: "Click Connect and sign in." },
    ],
    note: isLocal && (
      <>Claude connects from Anthropic’s cloud, so this works once Design Terse is on a public HTTPS address. Until then, use Claude Code.</>
    ),
  },
  {
    id: "vscode",
    name: "VS Code",
    steps: [
      { text: "Add the server, then confirm the install in VS Code:", install: { href: vscodeInstallUrl, label: "Add to VS Code" } },
      { text: <>Sign in to {serverName} when VS Code asks.</> },
    ],
  },
  {
    id: "other",
    name: "Other",
    steps: [
      { text: "Add a remote (Streamable HTTP) MCP server with this URL:", copy: mcpUrl },
      { text: "Sign in with your Design Terse account when your agent asks. No API key needed." },
    ],
  },
];

/** Shows how to connect an AI agent to Design Terse's MCP server, with the quickest path for each one. */
export default function ConnectAgentDialog({ canvas }: { canvas: Canvas | null }) {
  const prompt = canvas
    ? `Using ${serverName}, design a landing page hero in a new frame on the "${canvas.name}" canvas (ID ${canvas.id}).`
    : `Using ${serverName}, list my canvases.`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="lg" className="max-sm:h-11">
          <BotIcon />
          Connect Agent
        </Button>
      </DialogTrigger>
      <DialogContent className="grid-cols-1 gap-5 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Connect an Agent</DialogTitle>
          <DialogDescription>
            Let your AI agent read & design frames on your team’s canvases. It signs in with your Design Terse account.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue={agents[0].id} className="gap-4">
          <TabsList className="w-full">
            {agents.map((agent) => (
              <TabsTrigger key={agent.id} value={agent.id}>
                {agent.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {agents.map((agent) => (
            <TabsContent key={agent.id} value={agent.id} className="flex flex-col gap-4">
              <ol className="flex flex-col gap-4">
                {agent.steps.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span
                      aria-hidden
                      className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium tabular-nums"
                    >
                      {i + 1}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-2 pt-px">
                      <p>{step.text}</p>
                      {step.copy && <CopyField value={step.copy} />}
                      {step.install && (
                        <Button asChild size="lg" className="w-fit">
                          <a href={step.install.href}>
                            {step.install.label}
                            <ExternalLinkIcon />
                          </a>
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              {agent.note && (
                <p className="flex gap-2 rounded-lg border bg-muted/50 p-3 text-muted-foreground">
                  <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span>{agent.note}</span>
                </p>
              )}
            </TabsContent>
          ))}
        </Tabs>

        <div className="flex flex-col gap-2 border-t pt-4">
          <p className="font-medium">Then try asking:</p>
          <CopyField value={prompt} wrap />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CopyField({ value, wrap }: { value: string; wrap?: boolean }) {
  const { copied, copy } = useCopy();
  return (
    <div className="flex items-start gap-1 rounded-lg border bg-muted/50 py-1 pr-1 pl-3">
      <code className={`min-w-0 flex-1 py-1 font-mono text-xs ${wrap ? "break-words" : "overflow-x-auto whitespace-nowrap"}`}>{value}</code>
      <Button variant="ghost" size="icon-sm" aria-label={copied ? "Copied" : "Copy"} onClick={() => copy(value)}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{children}</code>;
}
