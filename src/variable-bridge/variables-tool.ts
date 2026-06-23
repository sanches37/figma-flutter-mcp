import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getVariableBridge } from './ws-server.js';
import type { NodeEnrichment } from './types.js';

export function registerVariableBridgeTools(server: McpServer) {
  const bridge = getVariableBridge();

  server.registerTool(
    'get_plugin_status',
    {
      title: 'Variable Bridge Plugin Status',
      description:
        'Check Figma Plugin (Variable Bridge) connection status. Use to verify the Plugin is available before calling get_variable_enrichment.',
      inputSchema: {},
    },
    async () => {
      const connected = bridge.isPluginConnected();
      const port = bridge.getPort();

      let report = `## Variable Bridge Status\n\n`;
      report += `| Item | Value |\n|------|-------|\n`;
      report += `| Plugin Connection | ${connected ? 'Connected' : 'Disconnected'} |\n`;
      report += `| WebSocket Port | ${port} |\n`;

      if (!connected) {
        report += `\n### How to activate\n`;
        report += `1. Open target file in Figma Desktop\n`;
        report += `2. Plugins > Development > Import plugin from manifest\n`;
        report += `3. Select \`plugin-variable-bridge/manifest.json\`\n`;
        report += `4. Run Plugin and confirm "Connected to port ${port}"\n`;
      }

      return { content: [{ type: 'text' as const, text: report }] };
    }
  );

  server.registerTool(
    'get_variable_enrichment',
    {
      title: 'Get Variable Enrichment for Nodes',
      description:
        'Resolve Color Variable bindings (fill/stroke) for given Figma node IDs via the Variable Bridge Plugin. Returns variable names and valuesByMode (Light/Dark). Requires Plugin to be connected — check with get_plugin_status first.',
      inputSchema: {
        nodeIds: z
          .array(z.string())
          .min(1)
          .describe('Array of Figma node IDs (format "1234:5678")'),
      },
    },
    async ({ nodeIds }) => {
      if (!bridge.isPluginConnected()) {
        return {
          content: [
            {
              type: 'text' as const,
              text:
                'Error: Variable Bridge Plugin not connected. Run get_plugin_status for activation steps.',
            },
          ],
        };
      }

      try {
        // loadAllPagesAsync가 최초 호출 시 수십 초 걸릴 수 있음 (대형 파일)
        // 이후 호출은 cached → 빠름. timeout을 넉넉히 60초로
        const data = (await bridge.request('enrichNodes', { nodeIds }, 60000)) as Record<
          string,
          NodeEnrichment | null
        >;
        return {
          content: [
            { type: 'text' as const, text: JSON.stringify(data, null, 2) },
          ],
        };
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error calling Plugin: ${(e as Error).message}`,
            },
          ],
        };
      }
    }
  );
}
