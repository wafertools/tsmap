// Analyses a lot in wmap's worker, so the page stays usable meanwhile (the bar moves, the log and the menus work). The
// worker sends back the analysis only: the page builds the maps itself, which takes less time than receiving every die.
// One worker, kept between lots; a lot that is no longer wanted ends it.

import type { WaferMapInput } from '@wafertools/wafermap';
import type { AnalyzeWaferMapOptions, LotStatsSummary } from '@wafertools/wafermap/stats';
import { createWafermapWorker, type WafermapWorker } from '@wafertools/wafermap/worker';
import workerUrl from '@wafertools/wafermap/worker-script?worker&url';

export type LotProgress = (done: number, total: number, phase: 'building' | 'analysing') => void;

let worker: WafermapWorker | null = null;
let busy = false;

/** Ends the worker, and with it any lot it is still working on. The next lot starts a new one. */
function stopLotWorker(): void {
  worker?.terminate();
  worker = null;
  busy = false;
}

/**
 * The analysis of the lot these inputs build; `null` when `isCurrent` says it is no longer wanted. Rejects when the worker
 * cannot be used or the build fails: the caller then analyses on the page, which gives the same result or the same error.
 */
export async function analyseLotInWorker(
  inputs: WaferMapInput[], options: AnalyzeWaferMapOptions, onProgress: LotProgress | undefined, isCurrent: () => boolean,
): Promise<LotStatsSummary | null> {
  // One lot at a time: a lot asked for while another is in hand replaces it.
  if (busy) stopLotWorker();
  busy = true;
  worker ??= createWafermapWorker(new Worker(workerUrl, { type: 'module' }));
  const mine = worker;
  try {
    const { lotSummary } = await mine.analyzeInputs(inputs, options, true, p => {
      // The page builds the maps too, and reports that itself.
      if (isCurrent()) { if (p.phase === 'analysing') onProgress?.(p.done, p.total, p.phase); }
      else if (worker === mine) stopLotWorker();
    });
    if (worker === mine) busy = false;
    return isCurrent() ? lotSummary : null;
  } catch (err) {
    if (!isCurrent()) return null;
    // A worker that failed is not reused.
    if (worker === mine) stopLotWorker();
    throw err;
  }
}
