// Editorial decisions are terminal for automatic delivery; original evidence stays in the queue.
export function isEditoriallyExcluded(review?: { status?: string; publicUpdateApplied?: boolean }): boolean {
  if (!review) return false;
  if (review.publicUpdateApplied) return true;
  return /(?:^|_)(?:excluded|blocked|published|duplicate)(?:_|$)|no_resend|no_automatic_email|already_notified/.test(review.status ?? "");
}
