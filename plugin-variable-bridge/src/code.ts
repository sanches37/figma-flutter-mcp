import { extractEnrichmentForNode } from './extractors/variables';
import type { NodeEnrichment } from './types';

figma.showUI(__html__, { visible: true, width: 300, height: 160 });

const BATCH_SIZE = 20;

figma.ui.onmessage = async (msg) => {
  try {
    if (msg.command === 'enrichNodes') {
      const { nodeIds, requestId } = msg.params;
      const results: Record<string, NodeEnrichment | null> = {};

      if (!nodeIds || nodeIds.length === 0) {
        figma.ui.postMessage({ requestId, data: results });
        return;
      }

      for (let i = 0; i < nodeIds.length; i += BATCH_SIZE) {
        const chunk = nodeIds.slice(i, i + BATCH_SIZE);
        await Promise.all(
          chunk.map(async (id: string) => {
            results[id] = await extractEnrichmentForNode(id);
          })
        );
        if (i + BATCH_SIZE < nodeIds.length) {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }

      figma.ui.postMessage({ requestId, data: results });
    }
  } catch (e) {
    figma.ui.postMessage({
      requestId: msg.params?.requestId,
      error: (e as Error).message,
    });
  }
};
