/** Admin table cells (all Admin*.dc.html tables): the first column in white 500, the rest in body grey. */
export const primaryCell = "text-fg font-medium";
export const bodyCell = "text-body";
/**
 * Status pills in table cells: in the design they are inline spans whose padding does not grow
 * the line, so rows stay 44px. The negative margin takes the pill's 4px padding out of the line
 * box; top alignment keeps its baseline from adding a pixel.
 */
export const cellBadge = "-my-1 align-top";
