// A few Web Workers sharing the hidden races: each job goes to the first free worker.
export class WorkerPool {
    constructor(size) {
        this.size = size;
        this.start();
    }

    // Workers for as many cores as the machine has, minus one for the page (at most `max`);
    // null if the browser cannot run module workers
    static create(max = 9) {
        try {
            const cores = navigator.hardwareConcurrency || 4;
            return new WorkerPool(Math.max(1, Math.min(max, cores - 1)));
        } catch {
            return null;
        }
    }

    start() {
        this.queue = [];
        this.pending = new Map();
        this.nextId = 1;
        this.idle = [];
        this.workers = Array.from({ length: this.size }, () => {
            const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
            worker.onmessage = event => {
                const { id, result } = event.data;
                const resolve = this.pending.get(id);
                this.pending.delete(id);
                this.idle.push(worker);
                this.dispatch();
                if (resolve) resolve(result);
            };
            this.idle.push(worker);
            return worker;
        });
    }

    // Promise of the job's result
    run(job) {
        return new Promise(resolve => {
            const id = this.nextId++;
            this.pending.set(id, resolve);
            this.queue.push({ id, job });
            this.dispatch();
        });
    }

    dispatch() {
        while (this.idle.length && this.queue.length) {
            this.idle.pop().postMessage(this.queue.shift());
        }
    }

    // New training: drop every job still queued or running (their results would be stale)
    reset() {
        this.workers.forEach(worker => worker.terminate());
        this.start();
    }
}
