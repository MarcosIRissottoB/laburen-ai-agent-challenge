import type { Planner } from "./llm-planner";
import { llmPlanner } from "./llm-planner";
import { mockPlanner } from "./planner-mock";

function useMock(): boolean {
  return process.env.AGENT_PLANNER_MOCK === "true" || process.env.AGENT_PLANNER_MOCK === "1";
}

function hasLlmConfig(): boolean {
  const url = process.env.LLM_API_URL || process.env.OPENAI_API_URL;
  const key = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
  return Boolean(url && key);
}

export function getPlanner(): Planner {
  if (useMock()) return mockPlanner;
  if (hasLlmConfig()) return llmPlanner;
  return mockPlanner;
}

export type { Planner } from "./llm-planner";
export type { Plan, PlannerContext } from "./planner-types";
