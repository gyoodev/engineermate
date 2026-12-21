import { solvers } from '../engineering/tools';
import { pageTools, requiredPlan, type Plans, type Tool } from './tool-catalog';
import { isToolPlan, type ToolPlan } from './tool-access';

export const managedTools: Tool[] = [
  ...pageTools,
  ...solvers.map(({ id, title, group }) => ({
    id: `workbench-${id}`, title, href: `/workbench#${id}`,
    category: 'workbench' as const, detail: group,
  })),
];

export type Change = { id: string; enabled?: boolean; requiredPlan?: ToolPlan };
export function changesFor(tools: Tool[], disabled: ReadonlySet<string>, enabled: boolean): Change[] {
  return tools.filter(tool => disabled.has(tool.id) === enabled).map(({ id }) => ({ id, enabled }));
}

export function planChanges(tools: Tool[], plans: Plans, next: ToolPlan): Change[] {
  return tools.filter(({ id }) => requiredPlan(id, plans.get(id)) !== next)
    .map(({ id }) => ({ id, requiredPlan: next }));
}

export function hasConflict(change: Change, data?: { enabled?: boolean; requiredPlan?: unknown }) {
  return (change.enabled !== undefined && (data?.enabled !== false) === change.enabled) ||
    (change.requiredPlan !== undefined && requiredPlan(change.id, data?.requiredPlan) === change.requiredPlan);
}

const version = 'engineermate.calculators.v2';
export function exportSettings(disabled: ReadonlySet<string>, plans: Plans = new Map()) {
  return JSON.stringify({
    version,
    settings: Object.fromEntries(managedTools.map(({ id }) => [id, {
      enabled: !disabled.has(id), requiredPlan: requiredPlan(id, plans.get(id)),
    }])),
  }, null, 2);
}

export function restoreChanges(text: string, disabled: ReadonlySet<string>, plans: Plans = new Map()): Change[] {
  const data = JSON.parse(text);
  const settings = data?.settings;
  const legacy = data?.version === 'engineermate.calculators.v1';
  if ((!legacy && data?.version !== version) || !settings || Array.isArray(settings) ||
      typeof settings !== 'object' || Object.keys(settings).length !== managedTools.length) {
    throw new Error('Invalid or incompatible calculator backup');
  }
  const changes: Change[] = [];
  for (const { id } of managedTools) {
    const row = settings[id];
    const enabled = legacy ? row : row?.enabled;
    if (typeof enabled !== 'boolean' || (!legacy && !isToolPlan(row.requiredPlan))) {
      throw new Error('Invalid calculator setting');
    }
    const change: Change = { id };
    if (disabled.has(id) === enabled) change.enabled = enabled;
    if (!legacy && row.requiredPlan !== requiredPlan(id, plans.get(id))) change.requiredPlan = row.requiredPlan;
    if (change.enabled !== undefined || change.requiredPlan !== undefined) changes.push(change);
  }
  return changes;
}
