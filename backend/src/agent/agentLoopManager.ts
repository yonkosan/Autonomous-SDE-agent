import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { SYSTEM_PROMPT } from './systemPrompt.js';
import { openai } from '../services/openaiClient.js';
import { config } from '../config.js';
import { getOpenAITools, getToolExecutor } from '../tools/toolRegistry.js';
import { AgentResult, Citation } from '../types.js';
import { addJobStep } from '../services/jobStore.js';

interface RunAgentInput {
  task: string;
  maxSteps?: number;
  jobId?: string;
}

function collectCitations(toolOutputs: Array<{ toolName: string; output: unknown }>): Citation[] {
  const citations: Citation[] = [];

  for (const item of toolOutputs) {
    const output = item.output as any;

    if (item.toolName === 'web_search' && Array.isArray(output?.results)) {
      output.results.slice(0, 3).forEach((result: any) => {
        citations.push({
          sourceType: 'web_search',
          title: result.title ?? 'Web result',
          url: result.link ?? '',
          snippet: result.snippet ?? ''
        });
      });
    }

    if (item.toolName === 'web_scrape' && output?.url) {
      citations.push({
        sourceType: 'web_scrape',
        title: output.title ?? output.url,
        url: output.url,
        snippet: output.excerpt ?? ''
      });
    }

    if (item.toolName === 'vector_search' && Array.isArray(output?.results)) {
      output.results.slice(0, 3).forEach((result: any) => {
        citations.push({
          sourceType: 'google_drive',
          title: result.fileName ?? 'Drive document',
          url: result.url ?? '',
          snippet: result.snippet ?? ''
        });
      });
    }

    if (item.toolName === 'drive_metadata_search' && Array.isArray(output?.matches)) {
      output.matches.slice(0, 5).forEach((result: any) => {
        citations.push({
          sourceType: 'google_drive',
          title: result.fileName ?? 'Drive document',
          url: result.url ?? '',
          snippet: result.modifiedTime ? `Modified: ${result.modifiedTime}` : 'Drive file metadata'
        });
      });
    }
  }

  return citations;
}

function logStep(jobId: string | undefined, message: string, toolName?: string): void {
  if (!jobId) return;
  addJobStep(jobId, message, toolName);
}

export async function runAgentLoop(input: RunAgentInput): Promise<AgentResult> {
  const maxSteps = input.maxSteps ?? 10;

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: input.task }
  ];

  const toolOutputs: Array<{ toolName: string; output: unknown }> = [];

  for (let stepCount = 1; stepCount <= maxSteps; stepCount += 1) {
    logStep(input.jobId, `Reasoning step ${stepCount}...`);

    const response = await openai.chat.completions.create({
      model: config.chatModel,
      messages,
      tools: getOpenAITools(),
      tool_choice: 'auto',
      temperature: 0.2
    });

    const message = response.choices[0]?.message;
    if (!message) {
      return {
        status: 'error',
        finalAnswer: 'Model returned no message.',
        citations: [],
        stepsTaken: stepCount
      };
    }

    if (message.tool_calls && message.tool_calls.length > 0) {
      messages.push(message);

      for (const call of message.tool_calls) {
        const executor = getToolExecutor(call.function.name);
        if (!executor) {
          const errorOutput = { error: `Unknown tool: ${call.function.name}` };

          messages.push({
            role: 'tool',
            tool_call_id: call.id,
            content: JSON.stringify(errorOutput)
          });
          continue;
        }

        logStep(input.jobId, `Executing tool: ${call.function.name}`, call.function.name);

        let parsedArgs: unknown = {};
        try {
          parsedArgs = JSON.parse(call.function.arguments || '{}');
        } catch {
          parsedArgs = {};
        }

        const output = await executor(parsedArgs);
        toolOutputs.push({ toolName: call.function.name, output });

        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(output)
        });
      }

      continue;
    }

    const finalAnswer = message.content ?? 'No final answer generated.';
    const citations = collectCitations(toolOutputs);
    logStep(input.jobId, 'Final answer generated.');

    return {
      status: 'success',
      finalAnswer,
      citations,
      stepsTaken: stepCount
    };
  }

  const citations = collectCitations(toolOutputs);

  return {
    status: 'step_limit_reached',
    finalAnswer: 'Reached step limit before finalizing an answer. Returning gathered information only.',
    citations,
    stepsTaken: maxSteps
  };
}
