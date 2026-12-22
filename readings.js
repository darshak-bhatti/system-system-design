"use strict";

const systemsReadings = new Map();

(() => {
  function reading(title, url, ...ids) {
    for (const id of ids) systemsReadings.set(id, [title, url]);
  }
  function ostep(chapter, title, ...ids) {
    reading(`OSTEP: ${title} (PDF)`, `https://pages.cs.wisc.edu/~remzi/OSTEP/${chapter}.pdf`, ...ids);
  }
  function linux(path, title, ...ids) {
    reading(`Linux: ${title}`, `https://docs.kernel.org/${path}.html`, ...ids);
  }
  function manual(page, ...ids) {
    const [name, section] = page.split(".");
    reading(`Linux manual: ${name}(${section})`, `https://man7.org/linux/man-pages/man${section}/${page}.html`, ...ids);
  }

  manual("read.2", "blocking-read");
  linux("networking/scaling", "Scaling network processing", "multicore-interrupt-routing", "nic-receive-to-user-space");
  linux("trace/ftrace", "Function and latency tracing", "syscall-latency-spike", "real-time-cpu-execution-tracer", "instrumentation-changes-the-symptom");
  linux("filesystems/ramfs-rootfs-initramfs", "Rootfs and initramfs", "boot-to-first-process");
  ostep("cpu-mechanisms", "Limited direct execution", "trap-interrupt-or-syscall");
  linux("process/adding-syscalls", "Designing a system call", "stable-syscall-abi");
  linux("core-api/kref", "Reference counting with kref", "kernel-object-lifetime", "reference-counted-handle");
  linux("timers/no_hz", "Reducing scheduling-clock ticks", "tickless-idle");
  manual("capabilities.7", "privilege-flag-decoder");
  linux("timers/timekeeping", "Clock sources and counter wraparound", "cycle-counter-deltas", "wrap-safe-tick-deadlines");
  reading("Linux: arithmetic overflow checking", "https://docs.kernel.org/core-api/kernel-api.html#arithmetic-overflow-checking", "range-validation");
  linux("admin-guide/kernel-parameters", "Boot parameters: earlycon", "boot-hangs-before-console");
  linux("kernel-hacking/false-sharing", "False sharing", "cross-core-cache-contention", "sharded-counter");

  ostep("cpu-sched-mlfq", "Multi-level feedback queues", "interactive-and-batch-scheduler");
  ostep("cpu-api", "The process API", "shell-pipeline-lifecycle", "process-supervisor");
  manual("sched.7", "runnable-but-not-running");
  manual("unix.7", "reliable-local-ipc");
  linux("admin-guide/cgroup-v2", "Control groups v2", "per-tenant-cpu-sharing", "container-cpu-throttling", "hierarchical-resource-accounting", "container-resource-policy", "memory-limit-kills-a-healthy-process");
  manual("signal.7", "signal-delivery");
  linux("locking/rt-mutex-design", "Priority inheritance", "priority-inversion", "rtos-deadline-miss");
  ostep("cpu-sched", "Scheduling and round robin", "round-robin-simulator");
  manual("pipe.7", "pipe-never-returns-eof");
  manual("timerfd_create.2", "tokenized-timer-queue", "per-connection-deadline-handling");
  reading("systemd: service types and restart policy", "https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html",
    "restart-loop-after-child-exit", "service-readiness-and-restart", "healthy-process-unhealthy-node");

  ostep("threads-cv", "Condition variables and bounded buffers", "bounded-worker-pool", "wait-notify-and-reacquire", "cancellable-bounded-enqueue", "one-shot-latch");
  ostep("threads-bugs", "Common concurrency bugs", "workers-freeze-under-shutdown");
  ostep("threads-locks", "Locks and contention", "lock-convoy-after-a-refactor");
  ostep("threads-sema", "Semaphores and reader-writer locks", "readers-meet-a-waiting-writer");
  reading("C++: release-acquire ordering", "https://en.cppreference.com/w/cpp/atomic/memory_order.html#Release-Acquire_ordering",
    "release-and-acquire-publication", "rare-stale-payload");
  reading("Lock-free structures: the ABA problem", "https://www.boost.org/doc/libs/latest/doc/html/lockfree/rationale.html", "aba-on-a-free-list");
  linux("core-api/circular-buffers", "Circular buffers and memory barriers", "single-producer-ring-buffer", "interrupt-event-fifo");
  linux("RCU/whatisRCU", "Read-copy update", "read-mostly-configuration");

  ostep("vm-smalltables", "Smaller page tables", "page-fault-and-page-table-sizing");
  ostep("vm-freespace", "Free-space management", "multithreaded-allocator", "fixed-arena-with-reusable-blocks", "aligned-arena-allocation", "rss-grows-after-frees");
  manual("fork.2", "copy-on-write-after-fork");
  ostep("vm-beyondphys", "Swapping and page faults", "reclaim-under-pressure", "major-faults-after-deployment");
  linux("admin-guide/mm/numa_memory_policy", "NUMA memory policy", "first-touch-on-a-numa-host");
  ostep("vm-beyondphys-policy", "Page replacement and LRU", "page-cache-eviction-policy", "bounded-lru-index");
  reading("Go GC guide: memory limit", "https://go.dev/doc/gc-guide#Memory_limit", "memory-budgeted-runtime");

  ostep("file-journaling", "Crash consistency and journaling", "crash-safe-local-filesystem", "write-ahead-log-replay");
  manual("fsync.2", "from-write-to-stable-storage", "missing-write-after-power-loss");
  reading("RocksDB: compaction strategies", "https://github.com/facebook/rocksdb/wiki/Compaction", "single-host-durable-key-value-store", "latency-climbs-during-compaction");
  reading("Btrfs: subvolumes and snapshots", "https://btrfs.readthedocs.io/en/latest/btrfs-subvolume.html", "consistent-filesystem-snapshot");
  linux("block/blk-mq", "Multi-queue block I/O", "disk-io-scheduler");
  manual("unlink.2", "open-file-survives-unlink", "full-disk-with-no-large-files", "log-rotation-on-a-busy-host");
  manual("open.2", "direct-versus-buffered-io");
  manual("rename.2", "in-memory-namespace");
  ostep("file-integrity", "Data integrity and checksums", "append-log-record-reader", "sensor-frame-decoder");

  ostep("threads-events", "Event-based concurrency", "single-host-tcp-server", "async-runtime-loses-throughput");
  manual("epoll.7", "socket-readiness-versus-completion", "event-loop-at-full-cpu");
  manual("packet.7", "packet-capture-pipeline");
  manual("listen.2", "connection-admission-control", "connection-failures-under-steady-throughput");
  manual("tcp.7", "tcp-backpressure");
  manual("shutdown.2", "half-close-and-eof");
  manual("send.2", "partial-write-output-queue");
  reading("Beej's Guide: framing partial messages", "https://beej.us/guide/bgnet/html/split/slightly-advanced-techniques.html#sonofdataencap", "length-prefixed-decoder");
  reading("RFC 1982: serial number arithmetic", "https://www.rfc-editor.org/rfc/rfc1982#section-3", "sequence-gap-tracker", "handle-generation-table");

  linux("scheduler/sched-deadline", "Runtime, period and deadline", "deadline-bound-sensor-pipeline");
  linux("core-api/dma-api-howto", "DMA mapping and synchronization", "dma-buffer-ownership", "dma-returns-stale-samples");
  reading("MCUboot: image swapping and rollback", "https://docs.mcuboot.com/design.html", "power-loss-safe-firmware-update");
  linux("core-api/workqueue", "Workqueues", "interrupt-to-worker-handoff");
  linux("i2c/i2c-protocol", "I2C protocol", "i2c-bus-transaction", "rare-bus-stalls");
  linux("watchdog/watchdog-api", "Watchdog API", "watchdog-resets-while-idle");

  reading("Tokio: task cancellation", "https://tokio.rs/tokio/topics/shutdown", "cancellable-task-runtime", "future-cancellation");
  manual("ld.so.8", "executable-loading-and-relocation", "library-upgrade-fails-at-load");
  manual("dlopen.3", "versioned-plugin-interface");
  reading("Go GC guide: latency", "https://go.dev/doc/gc-guide#Latency", "low-pause-memory-manager", "gc-pauses-after-traffic-mix-change");
  reading("Go GC guide: tracing", "https://go.dev/doc/gc-guide#Tracing_Garbage_Collection", "tracing-a-garbage-collection-cycle");
  reading("Python: scheduling a dependency graph", "https://docs.python.org/3/library/graphlib.html#graphlib.TopologicalSorter", "dependency-aware-job-executor");
  manual("dladdr.3", "stack-trace-symbol-lookup", "symbolize-a-sampled-stack");

  ostep("vmm-intro", "Virtual machine monitors", "isolated-job-runner", "vm-exit-and-resume");
  linux("virt/kvm/x86/mmu", "KVM address translation", "guest-address-translation", "guest-memory-range-mapper");
  linux("driver-api/virtio/virtio", "Virtqueues", "virtual-device-queue", "slow-virtual-device");
  manual("namespaces.7", "container-startup", "resource-leak-after-job-exit");
  linux("trace/events", "Scheduler trace events", "low-overhead-linux-host-telemetry", "per-cpu-trace-merge");
  reading("Brendan Gregg: off-CPU analysis", "https://www.brendangregg.com/offcpuanalysis.html", "tail-latency-with-flat-cpu", "on-cpu-versus-off-cpu-sampling");
  reading("Google Benchmark: running benchmarks", "https://google.github.io/benchmark/user_guide.html", "reproducible-performance-benchmark");
  linux("userspace-api/perf_ring_buffer", "Perf ring buffers", "lost-trace-events");
  reading("Prometheus: histograms and quantiles", "https://prometheus.io/docs/practices/histograms/", "bounded-latency-histogram");
  reading("Prometheus: rate and counter resets", "https://prometheus.io/docs/prometheus/latest/querying/functions/#rate", "counter-rate-estimator");
  reading("Brendan Gregg: Linux load averages", "https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html", "load-average-is-high-but-cpu-is-quiet");

  reading("Kubernetes: reconciliation loops", "https://kubernetes.io/docs/concepts/architecture/controller/", "offline-capable-host-agent", "reconcile-desired-and-observed-state");
  reading("Google SRE: canarying releases", "https://sre.google/workbook/canarying-releases/", "safe-fleet-rollout", "rollout-hides-node-failures");
  reading("Kubernetes: safely drain a node", "https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/", "node-admission-and-draining");
  manual("clock_gettime.2", "monotonic-and-wall-clocks");
  reading("AWS: timeouts, retries, backoff and jitter", "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/",
    "backoff-with-bounded-jitter", "fleet-wide-restart-storm", "retry-amplification", "retry-deadline-accounting");
  reading("OpenTelemetry: queues and persistent storage", "https://opentelemetry.io/docs/collector/resiliency/", "bounded-local-spool", "durable-telemetry-ingestion");
  reading("Raft: log replication and safety, sections 5.3–5.4 (PDF)", "https://raft.github.io/raft.pdf#page=7", "replicated-durable-log", "missing-writes-after-failover");
  reading("AWS: idempotent APIs and retries", "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/", "lost-acknowledgement-and-retry", "sliding-idempotency-window");
  reading("Redis: rate limiting algorithms", "https://redis.io/learn/howtos/ratelimiting/", "distributed-rate-limit-from-a-local-token-bucket");
  reading("Martin Kleppmann: fencing tokens", "https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html#making-the-lock-safe-with-fencing", "lease-expires-during-a-pause");
  reading("PostgreSQL: synchronous replication and remote apply", "https://www.postgresql.org/docs/current/warm-standby.html#SYNCHRONOUS-REPLICATION", "replica-lag-and-read-visibility");
  reading("Redis Streams: reading from an offset", "https://redis.io/docs/latest/commands/xread/", "reliable-local-event-stream", "replay-checkpoint-tracker");
  reading("Lamport: time, clocks and ordering (PDF)", "https://lamport.azurewebsites.net/pubs/time-clocks.pdf", "out-of-order-fleet-events");
})();
