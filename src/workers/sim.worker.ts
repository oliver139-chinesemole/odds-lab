/// <reference lib="webworker" />
import { tasks, type TaskId } from './tasks';

interface Request {
  id: number;
  task: TaskId;
  params: unknown;
}

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<Request>) => {
  const { id, task, params } = e.data;
  try {
    const fn = tasks[task] as (p: unknown, progress: (done: number, total: number) => void) => unknown;
    const result = fn(params, (done, total) => ctx.postMessage({ id, type: 'progress', done, total }));
    ctx.postMessage({ id, type: 'done', result });
  } catch (err) {
    ctx.postMessage({ id, type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
