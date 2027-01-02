// One Export measurement at a time, app-wide. "Under N KB"'s search and
// Compare qualities both hold a full capture and encode it several times; a
// reopened dialog's work queues behind the aborted tail of the last one
// instead of encoding beside it. A job checks its own abort signal first.
let chain: Promise<unknown> = Promise.resolve();

export function queueExportEncode(job: () => Promise<void>): void {
  chain = chain.catch(() => {}).then(job);
}
