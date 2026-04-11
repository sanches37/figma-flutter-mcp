import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  getVariableBridge,
  registerVariableBridgeTools,
} from './variable-bridge/index.js';

async function main(): Promise<void> {
  const bridgePort = Number(process.env.VARIABLE_BRIDGE_PORT) || 3056;
  await getVariableBridge().start(bridgePort);

  const server = new McpServer({
    name: 'variable-bridge',
    version: '0.1.0',
  });

  registerVariableBridgeTools(server);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Variable Bridge MCP Server connected via stdio');
}

main().catch((error) => {
  console.error('Failed to start Variable Bridge server:', error);
  process.exit(1);
});
