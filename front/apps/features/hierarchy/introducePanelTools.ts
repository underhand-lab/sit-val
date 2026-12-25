interface PanelTool {
  type: string;
  name: string;
}

/** 저장된 탭 배치에 새 도구를 한 번만 추가한다. 이후 사용자가 닫은 탭은 다시 추가하지 않는다. */
export function introducePanelTools(storageKey: string, tools: PanelTool[]) {
  const flagKey = `${storageKey}-introduced`;
  const introduced: string[] = JSON.parse(localStorage.getItem(flagKey) ?? '[]');
  const added = tools.filter((tool) => !introduced.includes(tool.type));
  if (!added.length) return;
  localStorage.setItem(flagKey, JSON.stringify([...introduced, ...added.map((tool) => tool.type)]));

  const saved = localStorage.getItem(storageKey);
  if (!saved) return;
  try {
    const layout = JSON.parse(saved);
    const firstRow = layout.groups?.[0]?.[0];
    if (!firstRow?.tabs) return;
    const savedTypes = new Set(layout.groups.flat().flatMap((row: any) => row.tabs ?? []).map((tab: any) => (tab.data ?? tab).type));
    firstRow.tabs.push(...added.filter((tool) => !savedTypes.has(tool.type)).map((tool) => ({ ...tool, id: crypto.randomUUID() })));
    localStorage.setItem(storageKey, JSON.stringify(layout));
  } catch (error) {
    console.error('저장된 탭 배치를 읽지 못했습니다.', error);
  }
}
