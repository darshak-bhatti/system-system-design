"use strict";

globalThis.systemsLabs = {
  "low-overhead-linux-host-telemetry": {
    prompt: "The producer emits 8 scheduler events between collector reads. The buffer holds 4. What should the collector see, and how can it tell the trace is incomplete?",
    variants: [
      { name: "Raw events, drop newest", steps: [
        ["Choose signals", "User space polls aggregate pressure and I/O counters; scheduler tracepoints supply the event-level timing those counters cannot."],
        ["Capture", "The producer writes events 1–4 into the four-slot buffer. The collector has not run yet."],
        ["Overload", "Events 5–8 do not fit. They are dropped without blocking the producer; a separate loss counter increases by four."],
        ["Drain", "The collector reads four events and a loss delta of four. It marks the interval incomplete instead of inferring that nothing else ran."]
      ] },
      { name: "Aggregate before transport", steps: [
        ["Choose signals", "Keep the same pressure and I/O counters. For scheduler events, assume we need a delay distribution, not individual task timelines."],
        ["Capture", "All eight measured delays increment one of four fixed latency buckets at the source. A bucket can represent multiple events."],
        ["Overload", "The burst does not require eight transport records. Work still happens at event rate, so aggregation alone does not guarantee the CPU budget."],
        ["Drain", "The collector reads bucket deltas covering eight measurements. It can estimate a percentile but cannot reconstruct an individual task's execution history."]
      ] }
    ],
    walkthrough: [
      "Start on one host. Define the questions first: are runnable tasks waiting, are workloads stalled on memory or I/O, and which workload is affected? Use Linux PSI from /proc/pressure (or per-cgroup PSI where available) for aggregate stall time; collect a compatible subset on kernels without optional facilities. Do not treat PSI as a per-request latency measurement.",
      "Use scheduler wakeup and switch events for a runnable-to-running latency distribution. Bound any correlation state and account for evictions or unmatched events. Use monotonic timestamps for intervals; record host or boot identity if persisting across restarts. Minimize event fields and grant the collector only the privileges needed by the chosen attachment mechanism.",
      "Batch bounded per-CPU drains or aggregate into fixed buckets before transport. For overload, choose an explicit retention policy, expose separate counters for deliberate sampling and lost events, and preserve a cheap aggregate health signal. Labeled gaps and the sampling policy matter more than pretending the raw timeline is complete.",
      "Measure observer cost with repeatable baseline, polling-only, and tracing-enabled runs under normal traffic and bursts. Include kernel instrumentation time, collector CPU, resident memory, loss rate, and application tail latency. If the target is missed, reduce rate or detail and check whether the remaining signal can still answer the diagnostic question."
    ],
    references: [["Linux pressure stall information", "https://docs.kernel.org/accounting/psi.html"], ["Linux perf ring buffer", "https://docs.kernel.org/userspace-api/perf_ring_buffer.html"]]
  },
  "bounded-worker-pool": {
    prompt: "The queue is full and a producer is blocked. Predict what it should observe if another thread closes the pool before any work is taken.",
    variants: [
      { name: "Drain accepted work", steps: [
        ["Fill", "The only queue slot contains an accepted job. A second producer waits for space or closure."],
        ["Close", "Shutdown sets closed under the mutex and wakes waiters. The blocked producer reacquires the mutex and rejects its not-yet-accepted job."],
        ["Drain", "A worker can still take the accepted job, then exits when it sees both closed and empty."],
        ["Join", "Shutdown waits for workers without holding the queue mutex. The accepted job ran; the rejected job never entered the queue."]
      ] },
      { name: "Cancel queued work", steps: [
        ["Fill", "The only slot contains a job that has not started. A second producer waits."],
        ["Close", "Shutdown marks the queue closed, detaches the queued job and wakes waiters. The waiting producer observes closure and is rejected."],
        ["Cancel", "The detached job is reported cancelled outside the lock. A job already running cannot safely be forced to stop; its cancellation is cooperative."],
        ["Join", "Workers exit once active work ends. Report the distinction between rejected, cancelled, and completed jobs."]
      ] }
    ],
    walkthrough: [
      "Define admission as enqueue under the mutex, not as a producer arriving or being notified. The producer waits for closed or space; the consumer waits for closed or available work. Check those predicates with the lock held every time.",
      "Choose blocking, timeout, or rejection based on the caller's latency and loss budget. Queue capacity bounds waiting work, not the total memory if submissions or active jobs can hold arbitrarily large payloads.",
      "Publish closure before notifying all producer and consumer waiters. Specify what happens to accepted work and never join workers under a mutex they still need. Force tests for full queue at shutdown, empty queue at shutdown, and completion racing with closure."
    ]
  },
  "page-fault-and-page-table-sizing": {
    prompt: "An address translation is missing from the TLB. Predict which outcome requires the OS fault handler and whether either outcome necessarily reads disk.",
    variants: [
      { name: "Present page-table entry", steps: [
        ["Load", "The CPU checks the TLB and misses."],
        ["Walk", "In this hardware-walk model, the MMU finds a valid present entry with read permission."],
        ["Resume", "The translation can be cached and the load proceeds. There was no page fault."]
      ] },
      { name: "Demand-zero mapping", steps: [
        ["Load", "The CPU misses the TLB and the walk finds no present mapping for this address."],
        ["Fault", "The kernel checks the virtual mapping. This address is covered by a valid anonymous region."],
        ["Resolve", "The kernel makes a zero-filled mapping available and retries the instruction. This fault did not require reading a page from disk."]
      ] }
    ],
    walkthrough: [
      "Separate the translation cache from the page tables and from the kernel's mapping metadata. A translation can miss the TLB and still be resident. A fault can reflect demand paging, a protection condition such as copy-on-write, or an invalid access.",
      "For address-space growth, an added level gives sparse mappings room to grow but allows more dependent lookups on a cold walk. Larger pages improve TLB reach and reduce table entries where used, but may increase fragmentation and require more contiguous physical memory.",
      "State the target architecture and address-width constraints. Larger pages alone do not expand the supported virtual address space unless the architecture or translation format permits it. Compare working-set samples, page sizes, TLB misses, and fault counts rather than assuming every miss or fault is equally expensive."
    ]
  },
  "crash-safe-local-filesystem": {
    prompt: "An atomic rename changes two directory entries. Predict what recovery should show if the power fails before or after a durable commit.",
    variants: [
      { name: "Crash before durable commit", steps: [
        ["Prepare", "Write the journal records for the rename. This model does not overwrite home blocks before a durable commit."],
        ["Crash", "Power fails before a complete commit is durable. Some journal records may still exist."],
        ["Recover", "Recovery ignores the uncommitted transaction. The pre-rename namespace remains visible."]
      ] },
      { name: "Crash after durable commit", steps: [
        ["Prepare", "Persist complete journal records before making the commit record durable."],
        ["Crash", "Power fails after commit but before all recorded changes reach their home blocks."],
        ["Recover", "Replay the complete transaction idempotently. The rename is visible even if only some home blocks had been updated."]
      ] }
    ],
    walkthrough: [
      "Separate the in-memory namespace contract from crash durability. Define name lookup, lock ordering for directory moves, and the durable boundary for both metadata and file contents.",
      "In this redo-journal model, persist transaction records before the marker; persist the marker before publishing a durability acknowledgment. Prevent home-block writes before commit. Make record validation and replay robust to incomplete writes and repeated recovery.",
      "Document the storage model: this walkthrough assumes the device honors flush and ordering guarantees. Test all write boundaries, including a crash during replay. The example describes filesystem internals, not a guarantee that every application's rename alone reaches disk."
    ]
  }
};
