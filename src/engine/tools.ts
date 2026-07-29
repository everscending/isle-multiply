// Tool ids — pure, no React import (the §3 one-way rule applies).
// The id union is pinned in ADR-0008 and consumed by MechanicProps.
// The rest of the pinned surface (ToolDef, TOOLS, toolStatus, toolApplies)
// lands with the tool-rack ticket.

export type ToolId = 'crate-grid' | 'skip-drum' | 'mirror' | 'splitter' | 'back-spyglass';
