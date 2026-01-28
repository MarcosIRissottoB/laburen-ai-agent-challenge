type LogLevel = "info" | "warn" | "error";

type LogPayload = {
  timestamp: string;
  level: LogLevel;
  message: string;
  correlationId?: string;
  action?: string;
  extra?: Record<string, unknown>;
};

function log(level: LogLevel, message: string, meta?: { correlationId?: string; action?: string; extra?: Record<string, unknown> }) {
  const payload: LogPayload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta?.correlationId && { correlationId: meta.correlationId }),
    ...(meta?.action && { action: meta.action }),
    ...(meta?.extra && { extra: meta.extra }),
  };
  console.log(JSON.stringify(payload));
}

export function logMessageReceived(correlationId: string, _contentLength: number) {
  log("info", "message_received", { correlationId });
}

export function logPlanGenerated(correlationId: string, action: string) {
  log("info", "plan_generated", { correlationId, action });
}

export function logPlanInvalid(correlationId: string) {
  log("warn", "plan_invalid", { correlationId });
}

export function logMCPExecuted(correlationId: string, action: string) {
  log("info", "mcp_executed", { correlationId, action });
}

export function logError(correlationId: string, message: string, extra?: Record<string, unknown>) {
  log("error", message, { correlationId, extra });
}
