// A Web Worker that runs races out of sight, on another processor core (see jobs.js)
import { runJob } from './jobs.js';

self.onmessage = event => {
    const { id, job } = event.data;
    self.postMessage({ id, result: runJob(job) });
};
