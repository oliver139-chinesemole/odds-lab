/**
 * Main-thread client for the compute worker. Each call gets its own worker, so
 * cancelling is just `worker.terminate()`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import SimWorker from './sim.worker?worker';
import type { TaskId, TaskParams, TaskResult } from './tasks';

export interface TaskHandle<R> {
  promise: Promise<R>;
  cancel: () => void;
}

export class TaskCancelled extends Error {
  constructor() {
    super('cancelled');
  }
}

let nextId = 1;

export function runTask<T extends TaskId>(
  task: T,
  params: TaskParams<T>,
  onProgress?: (fraction: number) => void,
): TaskHandle<TaskResult<T>> {
  const worker = new SimWorker();
  const id = nextId++;
  let rejectFn: (e: unknown) => void = () => {};
  const promise = new Promise<TaskResult<T>>((resolve, reject) => {
    rejectFn = reject;
    worker.onmessage = (e: MessageEvent) => {
      const msg = e.data as {
        id: number;
        type: string;
        done?: number;
        total?: number;
        result?: unknown;
        message?: string;
      };
      if (msg.id !== id) return;
      if (msg.type === 'progress' && msg.total) onProgress?.(msg.done! / msg.total);
      else if (msg.type === 'done') {
        worker.terminate();
        resolve(msg.result as TaskResult<T>);
      } else if (msg.type === 'error') {
        worker.terminate();
        reject(new Error(msg.message));
      }
    };
    worker.onerror = (e) => {
      worker.terminate();
      reject(new Error(e.message));
    };
    worker.postMessage({ id, task, params });
  });
  return {
    promise,
    cancel: () => {
      worker.terminate();
      rejectFn(new TaskCancelled());
    },
  };
}

export type TaskStatus = 'idle' | 'running' | 'done' | 'error' | 'cancelled';

/** React hook wrapper: run a task, track progress, cancel on unmount. */
export function useTask<T extends TaskId>(task: T) {
  const [status, setStatus] = useState<TaskStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<TaskResult<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handle = useRef<TaskHandle<TaskResult<T>> | null>(null);

  useEffect(() => () => handle.current?.cancel(), []);

  const run = useCallback(
    (params: TaskParams<T>) => {
      handle.current?.cancel();
      setStatus('running');
      setProgress(0);
      setError(null);
      const h = runTask(task, params, setProgress);
      handle.current = h;
      h.promise.then(
        (r) => {
          if (handle.current !== h) return;
          setResult(r);
          setStatus('done');
          setProgress(1);
        },
        (e) => {
          if (handle.current !== h) return;
          if (e instanceof TaskCancelled) setStatus('cancelled');
          else {
            setError(e instanceof Error ? e.message : String(e));
            setStatus('error');
          }
        },
      );
      return h.promise;
    },
    [task],
  );

  const cancel = useCallback(() => handle.current?.cancel(), []);
  return { run, cancel, status, progress, result, error };
}
