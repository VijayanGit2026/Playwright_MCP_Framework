export function logger(message) {
  const timestamp = new Date().toISOString();
  const worker = process.env.TEST_WORKER_INDEX;
  const workerLabel = worker === undefined ? "main" : `worker-${worker}`;
  console.log(`${timestamp} [${workerLabel}] ${message}`);
}
