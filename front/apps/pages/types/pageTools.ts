import React from 'react';

export type PageToolComponent = React.ComponentType<any>;

export interface PageToolOption {
  id?: string;
  type: string;
  name: string;
  Component: PageToolComponent;
  liveProps?: Record<string, unknown>;
  props?: Record<string, unknown>;
}

export function identifyInitialTools(tools: PageToolOption[]): PageToolOption[] {
  return tools.map((tool, index) => ({ ...tool, id: tool.id ?? `initial-${tool.type}-${index}` }));
}

export function createPageTool(option: PageToolOption): PageToolOption {
  return { ...option, id: crypto.randomUUID() };
}
