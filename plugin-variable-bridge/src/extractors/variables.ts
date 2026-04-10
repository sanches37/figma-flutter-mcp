import type { ResolvedVariable, NodeEnrichment } from '../types';

async function resolveVariableAlias(
  alias: { type: string; id: string }
): Promise<ResolvedVariable | null> {
  try {
    const variable = await figma.variables.getVariableByIdAsync(alias.id);
    if (!variable) return null;

    const collection = await figma.variables.getVariableCollectionByIdAsync(
      variable.variableCollectionId
    );

    return {
      variableId: variable.id,
      variableName: variable.name,
      collectionName: collection?.name ?? 'unknown',
      resolvedType: variable.resolvedType,
      valuesByMode: variable.valuesByMode,
    };
  } catch {
    return null;
  }
}

export async function extractEnrichmentForNode(
  nodeId: string
): Promise<NodeEnrichment | null> {
  const node = await figma.getNodeByIdAsync(nodeId);
  if (!node) return null;
  const sceneNode = node as SceneNode;

  const fillVariables: Array<ResolvedVariable | null> = [];
  if ('fills' in sceneNode && Array.isArray(sceneNode.fills)) {
    for (const fill of sceneNode.fills as ReadonlyArray<Paint>) {
      if (fill.visible === false) {
        fillVariables.push(null);
        continue;
      }
      const colorAlias = (fill as SolidPaint).boundVariables?.color;
      fillVariables.push(
        colorAlias ? await resolveVariableAlias(colorAlias) : null
      );
    }
  }

  const strokeVariables: Array<ResolvedVariable | null> = [];
  if ('strokes' in sceneNode && Array.isArray(sceneNode.strokes)) {
    for (const stroke of sceneNode.strokes as ReadonlyArray<Paint>) {
      if (stroke.visible === false) {
        strokeVariables.push(null);
        continue;
      }
      const colorAlias = (stroke as SolidPaint).boundVariables?.color;
      strokeVariables.push(
        colorAlias ? await resolveVariableAlias(colorAlias) : null
      );
    }
  }

  return { nodeId, fillVariables, strokeVariables };
}
