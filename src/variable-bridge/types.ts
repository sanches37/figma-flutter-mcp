export interface ResolvedVariable {
  variableId: string;
  variableName: string;
  collectionName: string;
  resolvedType: string;
  valuesByMode: Record<string, any>;
}

export interface NodeEnrichment {
  nodeId: string;
  fillVariables: Array<ResolvedVariable | null>;
  strokeVariables: Array<ResolvedVariable | null>;
}
