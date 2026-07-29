// The tool rack (UX_SPEC §6, ADR-0008): the mastery artifact made visible.
// Status is derived from Progress on every render — this component holds no
// state of its own, so it cannot drift from what was actually mastered.

import { TOOLS, toolStatus, type ToolId, type ToolStatus } from '../engine/tools';
import type { Progress } from '../engine/mastery';
import { ToolIcon } from './ToolIcon';
import { selectTool } from './toolSelection';

const TOOL_ORDER: ToolId[] = ['crate-grid', 'skip-drum', 'mirror', 'splitter', 'back-spyglass'];

function pegLabel(name: string, status: ToolStatus, active: boolean): string {
  if (status === 'unearned') return `${name} — not yet earned`;
  const suffix = active ? ', selected' : '';
  return status === 'worn' ? `${name}, worn${suffix}` : `${name}${suffix}`;
}

interface Props {
  progress: Progress;
  activeTool: ToolId | null;
  onChangeActiveTool: (id: ToolId | null) => void;
  className?: string;
}

export function ToolRack({ progress, activeTool, onChangeActiveTool, className = '' }: Props) {
  return (
    <div className={`tool-rack ${className}`} role="group" aria-label="Tool rack">
      {TOOL_ORDER.map((id) => {
        const def = TOOLS[id];
        const status = toolStatus(progress, id);
        const active = activeTool === id;
        const label = pegLabel(def.name, status, active);
        return (
          <button
            key={id}
            type="button"
            className={`tool-peg tool-peg--${id} tool-peg--${status} ${active ? 'tool-peg--active' : ''}`}
            disabled={status === 'unearned'}
            onClick={() => onChangeActiveTool(selectTool(activeTool, id, status))}
            aria-label={label}
            aria-pressed={status === 'unearned' ? undefined : active}
            title={status === 'unearned' ? undefined : def.name}
          >
            <ToolIcon id={id} />
          </button>
        );
      })}
    </div>
  );
}
