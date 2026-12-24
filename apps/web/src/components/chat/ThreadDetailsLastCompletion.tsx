import type { ScopedThreadRef } from "@t3tools/contracts";
import type { EnvironmentThreadStructure } from "@t3tools/client-runtime/state/models";
import * as DateTime from "effect/DateTime";
import { useGT } from "gt-react";

import { useRelativeTimeState } from "../../hooks/useRelativeTimeState";
import { useQuietThreadProjection } from "../../state/entities";
import { ThreadDetailsSection } from "./ThreadDetailsSection";

type ProjectionRun = EnvironmentThreadStructure["projection"]["runs"][number];

/**
 * When the newest ended run finished, so a run in flight still counts from the one before it.
 * A rolled back run dropped its context, so it says nothing about the conversation's cache.
 */
function latestCompletionIso(runs: ReadonlyArray<ProjectionRun>): string | null {
  let latestOrdinal = -1;
  let latestIso: string | null = null;
  for (const run of runs) {
    if (run.completedAt === null || run.status === "rolled_back") continue;
    if (run.ordinal <= latestOrdinal) continue;
    latestOrdinal = run.ordinal;
    latestIso = DateTime.formatIso(run.completedAt);
  }
  return latestIso;
}

/** How long ago the thread's last run finished, as a hint for how warm its prompt cache still is. */
export function ThreadDetailsLastCompletion({
  threadRef,
}: {
  readonly threadRef: ScopedThreadRef;
}) {
  const gt = useGT();
  const structure = useQuietThreadProjection(threadRef);
  const completedAt = structure === null ? null : latestCompletionIso(structure.projection.runs);
  const relative = useRelativeTimeState(completedAt);
  if (relative.status !== "relative") return null;
  return (
    <ThreadDetailsSection
      headingId="thread-details-last-completion-heading"
      title={gt`Last completion`}
      showHeading={false}
      data-thread-details-compact-rows
    >
      <div className="flex h-6 min-w-0 items-center justify-between gap-3 px-2.5 text-xs">
        <span className="min-w-0 truncate text-muted-foreground">{gt`Last completion`}</span>
        <span className="shrink-0 tabular-nums">{relative.label}</span>
      </div>
    </ThreadDetailsSection>
  );
}
