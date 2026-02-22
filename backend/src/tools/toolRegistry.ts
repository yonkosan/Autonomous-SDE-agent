import { AgentTool } from '../types.js';
import { webSearchTool } from './webSearchTool.js';
import { webScrapeTool } from './webScrapeTool.js';
import { vectorSearchTool } from './vectorSearchTool.js';
import { driveMetadataSearchTool } from './driveMetadataSearchTool.js';

const tools: AgentTool[] = [
  {
    definition: {
      type: 'function',
      function: {
        name: 'web_search',
        description: 'Search the web and return top results with snippets.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' }
          },
          required: ['query']
        }
      }
    },
    execute: webSearchTool
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'web_scrape',
        description: 'Fetch and extract readable content from a URL.',
        parameters: {
          type: 'object',
          properties: {
            url: { type: 'string' }
          },
          required: ['url']
        }
      }
    },
    execute: webScrapeTool
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'vector_search',
        description: 'Search indexed Google Drive chunks using embeddings.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' }
          },
          required: ['query']
        }
      }
    },
    execute: vectorSearchTool
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'drive_metadata_search',
        description: 'Search indexed Google Drive file names and metadata.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' }
          },
          required: ['query']
        }
      }
    },
    execute: driveMetadataSearchTool
  }
];

const toolMap = new Map(tools.map((tool) => [tool.definition.function.name, tool.execute]));

export function getOpenAITools() {
  return tools.map((tool) => tool.definition);
}

export function getToolExecutor(toolName: string) {
  return toolMap.get(toolName);
}
