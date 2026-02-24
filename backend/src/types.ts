import { ChatCompletionTool } from 'openai/resources/chat/completions';

export interface Citation {
  sourceType: 'web_search' | 'web_scrape' | 'google_drive';
  title: string;
  url: string;
  snippet: string;
}

export interface AgentResult {
  status: 'success' | 'step_limit_reached' | 'error';
  finalAnswer: string;
  citations: Citation[];
  stepsTaken: number;
}

export type AgentToolDefinition = ChatCompletionTool;

export interface AgentTool {
  definition: AgentToolDefinition;
  execute: (args: unknown) => Promise<unknown>;
}

export interface DriveChunk {
  id: string;
  fileId: string;
  fileName: string;
  chunkIndex: number;
  text: string;
  url: string;
  embedding: number[];
}

export interface AgentStepLog {
  step: number;
  message: string;
  toolName?: string;
}

export interface AgentTraceItem {
  title: string;
  url?: string;
  snippet?: string;
}

export interface AgentTrace {
  toolName: string;
  step: number;
  summary: string;
  items: AgentTraceItem[];
}

export interface AgentJob {
  id: string;
  status: 'running' | 'completed' | 'error';
  steps: AgentStepLog[];
  traces: AgentTrace[];
  result?: AgentResult;
  error?: string;
}
