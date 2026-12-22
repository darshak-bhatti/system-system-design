"use strict";

// Each worked answer contains an approach, an example, the changed constraint,
// and optionally a diagram (nested arrays are alternatives) and pseudocode.
globalThis.systemsAnswers = {
  "blocking-read": [
    "In a blocking Linux read, the driver checks whether data is ready and sleeps the caller on a wait queue if not. The readiness check and sleep must be coordinated so a completion between them cannot be lost. The driver rechecks the condition after waking instead of treating a wakeup as permission to read.",
    "A device completion makes bytes available and wakes the task. The task is now runnable, not necessarily running. When the scheduler dispatches it, the read consumes the ready bytes, copies them to the user buffer, and returns a byte count.",
    "An interruptible wait can wake because of a signal. If no bytes were transferred, user space may see EINTR or the syscall may restart, depending on the syscall and signal settings. If bytes were already transferred, a short successful read can report progress.",
    ["Caller enters read", "Driver checks readiness", "Caller sleeps", "Completion wakes caller", "Scheduler dispatches", "Read returns bytes"]
  ],
  "multicore-interrupt-routing": [
    "For a device with eight independent MSI-X receive queues, start with one queue per core and route each queue's interrupt to the same core that polls and drains it. Keep queue metadata, packet buffers, and the consuming worker close to that core where possible.",
    "Hash flows into receive queues so packets from one flow normally keep their order. Measure packets, interrupt and polling time, queue drops, and latency per queue. Eight evenly distributed interrupts don't prove balanced work if a single queue handles much larger bursts.",
    "For a hot queue, move some of its flows to other queues using the device's indirection table, rather than migrating every interrupt blindly. A single dominant flow may remain serial; avoid reordering it unless the protocol or application can tolerate that.",
    ["Device hashes flow", "Receive queue", "MSI-X vector", "Assigned CPU polls", "Local worker consumes"]
  ],
  "syscall-latency-spike": [
    "Time the same call before and after the release on the same workload. Record userspace start and end, kernel entry and exit, and scheduling events for the measured thread. Break wall time into time running, time blocked, and time runnable but not scheduled.",
    "If a 90-microsecond sample spends 4 microseconds on CPU and 86 waiting to run, investigate run queues, affinity, interrupts, and throttling rather than optimizing the syscall body. If it spends nearly all 90 on CPU, compare kernel stacks and contention on that path.",
    "With an unchanged median, collect enough samples for the tail and inspect slow samples next to normal ones. Use bounded tracing, then verify with an uninstrumented A/B run so the tracing overhead isn't mistaken for the regression."
  ],
  "range-validation": [
    "Model the legal range as offsets in [0, size). In an unsigned representation, first reject start > size, then compare length to size - start. Never compute start + length before you know it fits.",
    "For size 16, start 12 and length 4 are valid; length 5 is not. A zero-length request at offset 16 is valid in this contract, but an offset of 17 is not even for an empty request.",
    "The same check works when size is the largest representable unsigned value: subtraction is safe after the first comparison, and no addition can wrap. Validate negative values before converting from a signed input.",
    null,
    "if start > size: return false\nreturn length <= size - start"
  ],
  "interactive-and-batch-scheduler": [
    "Use per-CPU run queues with weighted fair sharing. Track each runnable task's normalized CPU time, and prefer the task that has received the least service relative to its weight. Give latency-sensitive tasks a bounded wakeup preference, not permanent strict priority.",
    "Charge each task for elapsed CPU time divided by its weight. With weights 2 and 1, two continuously runnable tasks should receive roughly 20 ms and 10 ms per 30 ms of CPU time. When a UI task wakes, cap its credit relative to the queue minimum so it can respond quickly without banking unlimited priority while asleep.",
    "Across two NUMA nodes, balance within a node first. Migrate a task when persistent queueing outweighs lost cache and memory locality. Compare wake-to-run percentiles, batch throughput, and remote memory access under pinned and migrating workloads.",
    ["Task wakes", "Local run queue", "Choose by service and latency", "Run and charge CPU time", "Rebalance sustained load"]
  ],
  "shell-pipeline-lifecycle": [
    "For producer | consumer, the shell opens a pipe before forking. The producer maps the write end to stdout and the consumer maps the read end to stdin. Each child closes the original pipe descriptors before exec; the parent closes both copies and reaps both children.",
    "The consumer reads buffered bytes after the producer exits. It sees EOF only once those bytes are drained and the kernel sees no remaining references to the write end.",
    "An unrelated child holding the write end makes an empty pipe look temporarily empty rather than finished. Close unused descriptors explicitly in all children and mark originals close-on-exec; close-on-exec alone won't help a child that never calls exec.",
    ["Shell creates pipe", "Producer binds stdout", "Consumer binds stdin", "Unused ends close", "Last writer closes", "Consumer reads EOF"]
  ],
  "priority-inversion": [
    "A low-priority thread L holds a mutex needed by high-priority H. H blocks, so medium-priority M can repeatedly preempt L. H is indirectly waiting for M even though H has a higher base priority.",
    "With priority inheritance, the scheduler temporarily raises L to H's priority while H waits. L can finish its critical section without M preempting it, then releases the mutex and loses the inherited priority once no remaining waiter requires it.",
    "If L blocks on a second mutex held by X, the boost must propagate to X as well. This shortens priority-induced delay but doesn't fix a deadlock or bound an arbitrarily long critical section."
  ],
  "round-robin-simulator": [
    "Keep arrivals sorted by time and a FIFO of ready jobs. Run the head for min(remaining, quantum), admit arrivals through the end of that slice, and append the current job only if it still has work. Jump directly to the next arrival when idle.",
    "With quantum 2, A arriving at 0 with 3 ticks and B arriving at 2 with 1 tick run A [0,2), B [2,3), A [3,4). A's first response delay is 0, B's is 0, and their completion times are 4 and 3. Count two task-to-task switches, excluding idle transitions.",
    "Define the exact-time tie as arrivals before the expired job is requeued. Enqueuing the expired job first is another valid policy, but in this example it would delay B until time 3. Test the exact boundary with multiple simultaneous arrivals.",
    null,
    "require quantum > 0 and positive job durations\nwhile arrivals remain or ready is not empty:\n  if ready is empty: jump to next arrival\n  admit arrivals through now\n  job = ready.pop_front()\n  if first run: record response = now - job.arrival\n  if previous job differs and no idle gap: count a switch\n  run job for min(quantum, job.remaining)\n  remember job as previous\n  admit arrivals through now\n  if job.remaining > 0: ready.push_back(job)\n  else: record completion"
  ],
  "bounded-worker-pool": [
    "Use a fixed set of workers and a bounded FIFO protected by a mutex. Admit a job only when enqueue succeeds under that mutex. Producers wait for space or closure; workers wait for work or closure, always in predicate loops.",
    "With one slot, A is accepted and B is waiting for space. Close sets the closed flag under the mutex and wakes both sides. A worker still runs A under a drain policy, then exits when it sees closed and empty. Join outside the mutex.",
    "B wakes and rejects the submission even if the worker freed the slot in the meantime. A cancellation policy would remove queued A instead of draining it, but already-running work would still need cooperative cancellation.",
    ["Close under lock", "Wake all waiters", "Reject new work and drain accepted jobs", "Join workers outside lock"]
  ],
  "wait-notify-and-reacquire": [
    "Protect the queue predicate with a mutex. A consumer waits by atomically releasing the mutex and enrolling on the condition variable. On return from wait it holds the mutex again, and must recheck the predicate.",
    "Two consumers wait on an empty queue. The producer adds one job while holding the mutex and notifies. If both wake, only the first to reacquire the lock can remove the job.",
    "If the notified consumer reacquires the lock after another consumer took the job, it finds an empty queue and waits again. A notification is not a reservation; the same loop also handles spurious wakeups.",
    ["Queue empty under lock", "Wait releases lock", "Producer adds job", "Notify", "Consumer reacquires lock", "Recheck or wait again"]
  ],
  "release-and-acquire-publication": [
    "In C++, for a single publication, initialize the ordinary payload first and then store true to an atomic ready flag with release ordering. A consumer must load that flag with acquire ordering and observe the released value before touching the payload.",
    "If the producer writes value 42 and the consumer's acquire reads the producer's release, those operations synchronize. The payload write happens before the consumer reads it. The producer must not overwrite the shared payload concurrently afterward.",
    "Using relaxed ordering for the publication removes that synchronizes-with edge. The flag can be atomic while the payload access still constitutes a data race. Use release/acquire or guard both pieces of state with the same mutex.",
    ["Initialize payload", "Release-store ready", "Acquire-load observes release", "Read published payload"]
  ],
  "single-producer-ring-buffer": [
    "Use a fixed array and two cursor counters, each with one writer. The producer writes a slot before publishing a new write cursor with release ordering. The consumer acquires that cursor before reading, then releases its updated read cursor so the producer can safely reuse the slot.",
    "In a four-slot ring with four unconsumed entries, the next push returns full and increments a drop counter. Once the consumer publishes a read, the producer can reuse that slot without overwriting unread data.",
    "The producer never waits or allocates; dropping newest preserves queued order at the expense of missing recent data. For a power-of-two capacity use unsigned wrapping distances and mask the slot index. Keep capacity small enough to distinguish all allowed distances.",
    ["Producer checks space", "Write slot", "Release write cursor", "Acquire and read slot", "Release read cursor"]
  ],
  "rare-stale-payload": [
    "First verify that the ready flag actually publishes a specific payload generation. Inspect the producer's stores and consumer's loads, plus any slot-reuse path. A relaxed flag or an early slot reuse can both explain a ready flag paired with stale data.",
    "Run the two paths separately: in one case publish a single immutable payload with release/acquire; in the other repeatedly reuse a slot and require a consumer acknowledgment before overwriting it. A failure confined to reuse points toward ownership rather than a missing initial publication edge.",
    "An x86 run that happens to pass is not evidence of correctness. Verify language-level happens-before and lifetime, use a race detector for unsynchronized ordinary accesses, and stress the fixed protocol on the affected ARM system."
  ],
  "page-fault-and-page-table-sizing": [
    "A TLB miss says only that a cached translation was unavailable. On a hardware-walk platform the MMU follows the page tables. A present entry with suitable permissions can fill the TLB without involving the OS; a missing or protected entry can raise a fault.",
    "First touch of a valid anonymous mapping can fault and be satisfied with zero-filled memory, with no disk I/O. A file-backed page missing from memory might require storage I/O; an invalid address might instead produce a signal.",
    "An additional level can address a larger sparse space if the architecture permits it, but adds a possible dependent read on cold walks. Larger pages cover more bytes per TLB entry and can shorten walks; they trade that for fragmentation and contiguous-memory requirements.",
    ["Load virtual address", "TLB miss", "MMU walks page tables", ["Present and allowed: fill TLB", "Demand-zero fault: map and retry", "Invalid address: report fault"]]
  ],
  "multithreaded-allocator": [
    "Use size classes and slab pages for small allocations, with small per-thread caches backed by shared class pools. Serve large requests separately from page-aligned mappings and cap the bytes that any cache can retain.",
    "A 48-byte request can pop from a 64-byte size class without locking the shared pool. When a cache runs out, refill a batch. Return surplus free blocks to a shared pool so an idle thread doesn't hoard the only supply.",
    "For a block freed by another thread, publish it to a remote-free queue for the owning slab. Drain in batches and let the shared pool take over orphaned slabs on thread exit. Measure allocator throughput, remote-free backlog, and RSS together.",
    ["Small request", "Choose size class", ["Cache hit: pop block", "Cache miss: refill from slab pool"], "Return block to caller"]
  ],
  "copy-on-write-after-fork": [
    "After fork, parent and child can initially map the same physical page with read-only copy-on-write entries. The kernel keeps each mapping alive through reference accounting and handles a write fault as a request to establish a private writable mapping.",
    "The child's first write faults, allocates a page, copies the original bytes, and installs a writable mapping before retrying. The parent still observes the old bytes. On a later write the parent may reuse the original page if it is now exclusively owned and otherwise safe to modify.",
    "Another CPU may have a stale writable translation from before fork or a stale mapping after replacement. Follow the architecture's page-table synchronization and TLB invalidation protocol before relying on protection or recycling the old page.",
    ["Share read-only mappings", "Child writes and faults", "Copy page", "Install writable child mapping", "Invalidate stale translations", "Retry write"]
  ],
  "first-touch-on-a-numa-host": [
    "Under a typical Linux local-allocation policy, reserving virtual addresses does not determine the physical placement of untouched anonymous pages. The thread that first writes each page faults it in; its current NUMA node influences where the kernel allocates memory.",
    "If a single initializer on node 0 touches an entire array, workers on node 1 may read it remotely. Initialize each worker's partition on the node that will use it and compare node-local allocation and bandwidth against a single-thread initialization.",
    "Moving the thread later doesn't immediately move its pages. For long-lived workloads, weigh keeping the worker pinned, migrating the pages, or deliberately interleaving shared pages. Measure remote-access cost and the time spent moving memory."
  ],
  "bounded-lru-index": [
    "Store key to list-node pointers in a hash table and keep a doubly linked list from most to least recent. A hit moves its node to the front. A put updates a present key or inserts a new node and removes the tail if capacity is exceeded.",
    "At capacity 2, put A then B; get A moves A ahead of B. Putting C evicts B from both structures. Lookup and recency updates are expected constant time, and there is exactly one list node per key.",
    "For capacity zero, put does nothing and every get misses. Check capacity before insertion so the empty-list case never attempts to evict a sentinel or retain a node.",
    null,
    "put(key, value):\n  if capacity == 0: return\n  if key exists: update value and move node to front\n  else: insert at front and add to map\n  if map.size > capacity: remove tail from list and map"
  ],
  "crash-safe-local-filesystem": [
    "Use a redo journal for namespace mutations. Take the relevant directory locks in a stable order and describe both removal of the old entry and creation or replacement of the new entry in a single transaction. Make the transaction durable before overwriting home metadata.",
    "Write the redo records, flush them, write a commit marker with a transaction ID and validation data, and flush again. Acknowledge durability only at that boundary. Recovery skips incomplete transactions and replays complete ones idempotently.",
    "If power fails after journal commit but before home metadata is updated, recovery finishes the rename from the journal. File data durability is a separate contract; the rename protocol alone doesn't promise that newly written file bytes made it to storage.",
    ["Lock directories", "Write and flush redo records", "Write and flush commit", ["Normal operation: apply metadata", "Crash: replay committed records"]]
  ],
  "from-write-to-stable-storage": [
    "A successful buffered write usually means the kernel accepted the bytes into page cache, not that the device persisted them. Writeback later sends dirty data to storage. Use fsync on the file when the caller needs a durability boundary and check its result.",
    "On a Linux filesystem that supports directory fsync, write the file, fsync its descriptor, then fsync the parent directory to make the new name durable. A cached write or close by itself is not a substitute for either guarantee.",
    "For a newly created filename, a crash after file fsync but before directory fsync can leave the path missing. For atomic replacement, write and sync a temporary file, rename it, then sync the affected directory or directories as required by the filesystem.",
    ["Dirty page cache", "write returns", "fsync file", "Wait for durable file data", "fsync parent directory"]
  ],
  "single-host-durable-key-value-store": [
    "For frequent buffered updates and range scans, start with a write-ahead log (WAL), an ordered in-memory table, and immutable sorted runs. Sync the WAL before acknowledging a durable write. If an old run contains A=1 and B=2, but the memory table contains A=3 and a deletion marker for B, a range scan must return only A=3. Merge by key and keep the newest visible version, including deletion markers.",
    "After a crash, load the last durable manifest and replay valid WAL records newer than the flushed state. Retire a WAL segment only after the new run and its manifest reference are durable. Batch WAL syncs when latency allows.",
    "Compaction rewrites bytes and can wear the drive. Set a write-amplification budget, measure physical bytes per logical byte, and compare leveled with tiered compaction or a page-oriented B-tree. Less frequent compaction often increases read or space amplification.",
    ["Append and sync WAL", "Update ordered memtable", "Flush sorted run", "Publish durable manifest", "Compact and reclaim"]
  ],
  "write-ahead-log-replay": [
    "Write framed redo records with transaction IDs, lengths, and checksums. Persist the log before updating the index. On startup, scan valid records and replay committed changes in order; track sequence numbers or use an idempotent replacement operation.",
    "If records 1 and 2 were committed and the index contains only record 1, replay skips or harmlessly reapplies 1 and applies 2. A second crash midway through replay produces the same final index after the next restart.",
    "An incomplete trailing record is not a commit. Stop at the last valid committed boundary. If validation fails in a region that should already be durable, report corruption rather than silently truncating it as if it were an interrupted tail."
  ],
  "append-log-record-reader": [
    "Read the fixed header first, then reject lengths above a configured maximum before allocating or reading the payload. Read exactly the declared bytes and verify the checksum before returning a record or advancing the logical offset.",
    "For an eight-byte body delivered as reads of 3 and 5 bytes, accumulate both chunks and validate one full record. An invalid length or a complete frame with a bad checksum is corruption, not a successful short record.",
    "EOF at a record boundary is clean. EOF after a partial header or body is an incomplete tail; return that distinct result without exposing partial bytes as a record. The caller decides whether truncation is safe.",
    null,
    "header = read_exactly(HEADER_SIZE)\nif EOF before any header byte: return END\nif short(header): return INCOMPLETE_TAIL\nif header.length > MAX_RECORD: return CORRUPT\nbody = read_exactly(header.length)\nif short(body): return INCOMPLETE_TAIL\nif checksum(body) != header.checksum: return CORRUPT\nreturn RECORD(body)"
  ],
  "single-host-tcp-server": [
    "Use nonblocking sockets and one or more event loops. Keep parsing and writes bounded per connection; hand expensive requests to a bounded worker queue. Set per-connection and global budgets for pending input, output, and worker jobs.",
    "At 10,000 connections, reserving 32 KiB of output per connection alone costs about 313 MiB. Instead, allocate chunks on demand from a shared output pool. When the pool hits its high watermark, stop dispatching requests that would produce more replies. Budget separately for socket buffers, input and in-flight work.",
    "If a peer stops reading, writes become partial or return EAGAIN. Keep the send offset, register writable interest only while bytes are pending, and stop accepting more requests from that peer when its budget is full. Close it at a defined slow-client deadline.",
    ["Accept socket", "Parse bounded input", "Dispatch bounded work", "Queue bounded output", "Drain or expire slow peer"]
  ],
  "socket-readiness-versus-completion": [
    "A readiness event says an operation is likely to make progress now. It does not carry the bytes or guarantee that the subsequent operation will succeed. A completion interface instead reports the result of a particular submitted operation.",
    "After a Linux epoll read event, call nonblocking read repeatedly, consume each positive byte count, handle zero as EOF, and stop on EAGAIN. A competing thread can consume the data first, so even the first read may return EAGAIN.",
    "With edge-triggered readiness, reading once can leave unread data without a new event. Drain to EAGAIN; if a fairness budget stops you earlier, put the connection on a local ready queue so it gets serviced again.",
    ["Receive readiness", "Try nonblocking read", "Process partial bytes", "Repeat", "Stop at EAGAIN or EOF"]
  ],
  "tcp-backpressure": [
    "When the receiver stops draining its socket, the receive buffer fills and its advertised window shrinks. The sender can initially copy bytes into its local send buffer, but eventually that buffer fills too. A successful send means acceptance by the local stack, not remote consumption.",
    "A blocking send can sleep until progress is possible. If the receiver drains some bytes and advertises a larger window, more queued data travels across the connection and space eventually returns to the sender.",
    "On a nonblocking socket, record any short write and retry from that offset after writable readiness. If send returns EAGAIN, yield instead of spinning. Bound unsent bytes and expire a peer that stops making progress.",
    ["Peer stops reading", "Receive window shrinks", "Local send buffer fills", "Send stalls or returns EAGAIN", "Peer drains and window reopens"]
  ],
  "event-loop-at-full-cpu": [
    "Profile the idle loop and count wakeups by readiness type. A common failure is registering level-triggered writable interest on all sockets even when their output queues are empty. Most idle sockets can accept bytes, so the poller returns immediately.",
    "Confirm by grouping wakeups with queued output size. If writable events arrive continuously for sockets with zero bytes pending, remove writable interest on empty queues and rearm it when an attempted send leaves pending bytes.",
    "The timing of the registration change is a clue, not proof. Compare idle CPU and event counts before and after the fix, then cover a real short write and assert queued output still resumes when the socket becomes writable."
  ],
  "deadline-bound-sensor-pipeline": [
    "Capture data into a preallocated DMA or interrupt-safe buffer, timestamp it, and let a high-priority worker process it. Budget worst-case interrupt delay, queueing, processing, and publication against the deadline. Size buffers for the allowed burst, not the average rate.",
    "For a 5 ms deadline, budget 0.5 ms for capture, 1 ms for dispatch and queueing, and 2 ms for processing and publication, leaving 1.5 ms for interference. Validate that budget under worst-case interrupt and bus contention.",
    "At 2 ms per sample, three simultaneous arrivals need 6 ms of processing on one worker. A larger queue cannot make all three meet a 5 ms deadline. If only the newest value matters, replace a pending sample without touching one in use and count the loss. Otherwise throttle upstream, add capacity or enter a fault state.",
    ["Sensor or DMA", "Bounded capture buffer", "High-priority worker", "Publish by deadline", "Report overload"]
  ],
  "dma-buffer-ownership": [
    "Allocate and map a receive buffer through the platform DMA API, then give the device ownership when a valid descriptor is published. The CPU must not consume the bytes until the device reports completion and the driver synchronizes ownership back to the CPU.",
    "A driver programs the DMA address, orders descriptor publication before ringing the doorbell, and waits for completion. It then synchronizes the mapping for CPU access, consumes the bytes, and synchronizes for the device before recycling the buffer.",
    "On a noncoherent platform, a completion interrupt alone does not invalidate stale CPU cache lines. Use the operating system's DMA synchronization APIs for the chosen mapping and direction. Memory ordering and cache visibility are related but not interchangeable.",
    ["Map receive buffer", "Publish descriptor", "Device owns and writes", "Completion", "Sync for CPU", "Consume and recycle"]
  ],
  "power-loss-safe-firmware-update": [
    "Keep two bootable slots. Write and verify the image in the inactive slot without touching the confirmed slot. After validation, persist a redundant, checksummed boot record that marks the candidate for a trial boot.",
    "On boot, decrement or record the trial attempt durably, then run the candidate. Confirm it only after health checks pass. If the image can't boot or the trial budget runs out, select the last confirmed slot.",
    "If power fails immediately before the first trial, the bootloader finds either the previous valid boot record or a complete pending record. A torn metadata write must never make an unverified slot the only boot target.",
    ["Keep confirmed slot A", "Write and verify slot B", "Mark B pending", "Trial boot", "Confirm B or fall back to A"]
  ],
  "interrupt-event-fifo": [
    "For a single interrupt producer and single worker consumer, use a preallocated ring with one writer per cursor. Publish a slot only after its contents are ready, using the target's ISR-safe ordering primitives. Publish a read advance only after the consumer copies the event.",
    "With capacity 4 and all slots occupied, a new interrupt increments a loss counter and returns without allocation or blocking. The worker can still drain the four queued events and detect the additional loss using that counter.",
    "Use a power-of-two capacity and unsigned wrapping cursors, with capacity well below the counter range. An ISR and consumer must use atomics that are actually lock-free or the platform's interrupt-safe critical sections.",
    null,
    "interrupt(event):\n  w = relaxed_load(write_index)\n  if unsigned_distance(w, acquire(read_index)) == CAPACITY:\n    increment_drop_count()\n    return\n  slots[w % CAPACITY] = event\n  release_store(write_index, w + 1)\n\ntry_pop():\n  r = relaxed_load(read_index)\n  if r == acquire(write_index): return EMPTY\n  event = copy(slots[r % CAPACITY])\n  release_store(read_index, r + 1)\n  return event"
  ],
  "cancellable-task-runtime": [
    "Run nonblocking tasks on a scheduler pool and send blocking work to a separate bounded pool. Give each task a cancellation token and an explicit terminal state. Use a single atomic completion decision so cancellation and success cannot both publish a result.",
    "If a queued call is cancelled, mark it cancelled and let the executor skip it. If a running async task is waiting for I/O, request cancellation and have its cleanup close or release the resources it still owns.",
    "An uncooperative task does not stop just because its caller gives up. Bound how many such calls can occupy blocking workers, retain resources until actual exit, and run work that needs hard termination in a separate process.",
    ["Submit", "Choose async or blocking pool", "Run with token", "Decide one outcome", "Release resources on exit"]
  ],
  "executable-loading-and-relocation": [
    "For a dynamically linked ELF program on Linux, exec replaces the process image and maps loadable segments. The kernel also loads the named interpreter and hands control to it. The dynamic loader finds dependencies, maps them, and applies relocations before transferring control to program startup.",
    "A reference to a global in a shared library resolves to an actual runtime address after mapping and relocation. A call through a procedure linkage table can be resolved at startup or on first call, depending on binding configuration.",
    "A library moved between releases may still have the same SONAME but be outside the loader's search path. Check recorded dependencies and RUNPATH, applicable loader configuration, and symbol versions. Changing the linker's build-time search path alone doesn't fix runtime lookup.",
    ["exec", "Kernel maps executable", "Start ELF interpreter", "Map dependencies", "Apply relocations", "Enter program"]
  ],
  "low-pause-memory-manager": [
    "Use a generational collector with a small moving nursery and a concurrent old-generation mark phase. Keep remembered sets for old-to-young references and a suitable write barrier for concurrent marking. Bound stop-the-world work and measure root scanning, remembered-set scanning, and evacuation separately.",
    "Most new objects die in the nursery. A minor collection copies surviving ones and updates references, so cost follows survivors more closely than allocation count. Concurrent old-generation work spreads cost across time but consumes CPU and needs headroom.",
    "Objects that survive enough cycles are promoted. A small indefinite live set is usually cheap if the nursery no longer copies it every cycle. A growing old live set still increases marking work; tune pacing from allocation rate, live bytes, and measured pauses."
  ],
  "dependency-aware-job-executor": [
    "Build a graph from prerequisite to dependent, count unresolved prerequisites, and put zero-count jobs in a ready queue. Check for cycles with a topological pass before executing. When a job succeeds, decrement each direct dependent's count and enqueue it when that count reaches zero.",
    "For A feeding B and C, both become ready after A succeeds and can run in parallel. If D depends on B and C, D runs only after both report success. Graph setup and dependency bookkeeping take linear time in jobs plus edges.",
    "If B fails, mark D and its dependents blocked once instead of releasing them when their counts fall to zero. C and unrelated work can continue under an independent-continuation policy. Record the originating failure so blocked jobs are diagnosable.",
    null,
    "ready = jobs with zero prerequisites\n# One coordinator serializes worker completion events.\non_success(job):\n  for next in dependents[job]:\n    pending[next] -= 1\n    if pending[next] == 0 and not blocked[next]: enqueue(next)\non_failure(job):\n  mark reachable dependents blocked, skipping already blocked jobs"
  ],
  "isolated-job-runner": [
    "Run untrusted jobs in ephemeral VMs when the host needs a stronger boundary than a shared kernel. Apply host-side CPU and memory budgets to each VM and give it a read-only base image with a quota-limited disposable overlay.",
    "Create a VM from a known image, start the job under a deadline, and copy out only declared artifacts. Tear down the VM and its overlay when the job exits or times out. A lightweight container is cheaper when the code is trusted and resource isolation is the main goal.",
    "Expose a narrow brokered or virtual interface rather than giving guests broad device access. Validate requests at the host boundary. If passthrough is unavoidable, account for DMA isolation, reset behavior, and how device ownership is reclaimed.",
    ["Job request", "Create limited VM", "Run with isolated storage", "Export declared artifacts", "Tear down VM"]
  ],
  "guest-address-translation": [
    "With hardware nested paging, a guest virtual address translates through the guest's page tables to a guest physical address. The second stage translates guest physical addresses to host physical addresses, including addresses used to read guest page-table entries.",
    "For example, guest virtual page 4 may map to guest physical page 9, which the hypervisor maps to host page 120. A translation cache can remember the combined result so later access does not repeat both walks.",
    "A missing guest mapping is a guest page fault handled by the guest OS. A missing second-stage mapping instead causes a virtualization exit or equivalent fault handled by the hypervisor, which may install backing or emulate a device access.",
    ["Guest virtual address", "Guest page-table walk", "Guest physical address", "Second-stage translation", "Host physical address"]
  ],
  "container-cpu-throttling": [
    "Compare cgroup throttling counters and throttled duration against application stalls. On Linux, inspect cpu.max and cpu.stat, then check CPU affinity and host run-queue pressure so quota exhaustion is not confused with ordinary CPU contention.",
    "A cgroup budget of 50 ms per 100 ms can be spent in roughly 25 ms by two continuously running cores. The group can then wait for replenishment while other host cores remain idle. That produces periodic stalls without host-wide CPU saturation.",
    "Match the observed stall period to the quota and compare an explicit quota or concurrency change on one workload replica. Confirm that throttled time and tail latency fall together; watch for interference with other workloads."
  ],
  "low-overhead-linux-host-telemetry": [
    "Use two paths. Poll Linux pressure stall information (PSI) and I/O counters for overall health. To measure how long a task waits after waking, record its wakeup time in a bounded table keyed by task identity. When the scheduler switches to it, subtract that time and remove the entry. Use one monotonic clock across CPUs and count unmatched events rather than guessing a delay.",
    "A task wakes at 12 ms on CPU 0 and runs at 15 ms on CPU 2. A shared lookup finds the wakeup despite migration, so CPU 2 adds one 3 ms sample to its histogram. With 8 CPUs and 64 eight-byte counters each, the histograms use 4 KiB, separate from the wakeup table. Compare baseline, polling-only and tracing runs under the same load. The collector and instrumentation together must use less than 10 ms of CPU time per second to stay below 1% of one core.",
    "During a burst, preserve pressure counters and aggregate scheduler delays into fixed buckets if only a distribution is needed. If a raw timeline is required, retain bounded events and report gaps. With four slots and eight arrivals before a drain, drop-newest returns four events and a loss count of four.",
    ["Pressure counters and scheduler events", "Poll counters; bound event capture", "Drain events or histogram deltas", "Report pressure, latency, and loss"]
  ],
  "tail-latency-with-flat-cpu": [
    "Break the slow requests into queueing, execution, and waiting. Compare request spans against per-core CPU, runnable delay, lock contention, storage latency, and downstream time. A flat host average can hide saturation of the only core servicing a hot queue.",
    "If p99 requests queue before entering a worker while that worker's core is at 100%, inspect CPU affinity and queue sharding. If workers start promptly and spend most of the request blocked, follow their off-CPU stacks and I/O timings instead.",
    "With isolated per-core spikes, correlate their timestamps with slow requests and try moving one hot shard in a controlled run. Look for a drop in that shard's queue delay and request p99, not just a flatter CPU graph."
  ],
  "real-time-cpu-execution-tracer": [
    "Record context switches into bounded per-CPU rings: CPU ID, timestamp, local sequence number, previous task, and next task. Start with a known per-CPU running state or mark it unknown until the first switch. Pair task identifiers with lifetime information if PID reuse matters.",
    "A transition to task B at time 10 followed by a transition away at 14 gives an observed B interval on that core. Reconstruct each core separately, then merge with a cross-core clock whose synchronization and resolution are stated.",
    "Never block the scheduler when the ring fills. Drop events with a loss counter or detect overwritten sequences, and mark the affected interval unknown rather than stretching a task's last known interval across the gap.",
    ["Scheduler switch", "Per-CPU record", "Bounded ring", "Drain and check sequence", "Reconstruct intervals", "Mark gaps"]
  ],
  "lost-trace-events": [
    "Assign each attempted event a per-CPU sequence number before deciding whether to drop it. Publish a record only after all fields are written. When the ring is full, drop the incoming event and increment a separate counter. The counter reveals even a final burst of drops with no later record to expose the sequence gap.",
    "If CPU 0 delivers sequences 10 and 13, mark 11 and 12 missing. CPU 1 may have no loss over the same wall-clock interval; don't propagate CPU 0's gaps to other streams unless the conclusion depends on both streams.",
    "When the reader falls behind, report per-stream loss and show unknown intervals in the merge. Back off sampling or aggregate cheap counts, but don't treat a missing switch as evidence the previously running task stayed on CPU."
  ],
  "bounded-latency-histogram": [
    "Choose a fixed array of counters with wider buckets for larger values. Map each sample to one bucket and keep per-core arrays with identical boundaries to avoid shared updates. Include explicit underflow and overflow buckets.",
    "For buckets up to 1, 2, 4, and 8 ms, samples 1, 2, 3, and 7 ms add one count to each bucket. The 75th percentile lands in the third bucket, so report that it lies above 2 and at most 4 ms rather than inventing an exact value.",
    "For samples spanning many orders of magnitude, use logarithmic boundaries and sum matching counters across cores. Finer buckets improve resolution but cost memory. Preserve overflow counts so outliers beyond the largest bucket remain visible.",
    null,
    "record(value): counts[bucket_for(value)] += 1\nmerge(shard): add corresponding bucket counts from its snapshot\nquantile(p):\n  require 0 < p <= 1\n  total = sum(counts)\n  if total == 0: return NO_SAMPLES\n  return first bucket whose cumulative count reaches ceil(p * total)"
  ],
  "offline-capable-host-agent": [
    "Separate the local worker from the control connection. Persist the last known good desired state, reconcile it with observed state, and keep a bounded disk spool for telemetry. Actions carry stable IDs and are safe to repeat.",
    "While disconnected, the agent continues authorized local work from valid configuration. It expires commands with a bounded lifetime and sheds low-priority spool data before exhausting disk. When it reconnects, it reports its applied revision and uploads retained batches.",
    "If the agent rejoins after days, fetch the current desired revision before running queued state-changing commands. Reject stale commands by revision and expiry. Roll back to known-good configuration when validation fails rather than applying an older message by arrival order.",
    ["Persist desired state", "Reconcile locally", "Spool while offline", "Reconnect and compare revisions", "Upload retained batches"]
  ],
  "service-readiness-and-restart": [
    "Track starting, ready, unhealthy, and stopped separately. A service is ready when it can accept work, not merely when its process exists. The supervisor watches both process exit and a bounded health signal and uses capped restart backoff.",
    "At startup, keep the service out of traffic until initialization succeeds. If it later exits, withdraw readiness, record the reason, and restart according to the budget. Reset the backoff only after a sustained healthy period.",
    "If the process is alive but unresponsive, use a watchdog or progress probe with a deadline. Remove readiness first, then attempt graceful termination before escalating. Avoid restarting every instance because a common downstream dependency is temporarily unavailable.",
    ["Start process", "Wait for readiness", "Serve and monitor progress", "Withdraw traffic on failure", "Restart with backoff"]
  ],
  "safe-fleet-rollout": [
    "Keep a known-good artifact and roll out by failure domain: canary, small cohort, then progressively larger groups. Pause after each step and check liveness, success rate, and recovery against a control group and expected inventory.",
    "If 10 of 100 canaries stop reporting, count 10 missing out of 100 rather than a 100% success rate among the 90 that still emit. Have an independent service manager or external probe confirm the process really came back.",
    "If the new daemon cannot report its own failure, an independent watchdog or controller stops the rollout and restores the prior artifact. Rehearse this path and keep rollback viable across configuration and state changes.",
    ["Canary cohort", "Independent health check", "Compare expected inventory", "Expand or pause", "Rollback if unhealthy"]
  ],
  "replicated-durable-log": [
    "Use three nodes running Raft. The leader appends a command with its current term and an increasing index. Once two nodes, including the leader, have persisted it, the leader can commit it and the preceding log prefix. Apply committed commands in order before returning their results. Replicate request IDs and outcomes so a retry cannot apply a command twice.",
    "If the leader and one follower durably store and commit an entry, loss of one node leaves a quorum able to elect a leader with the committed prefix. An isolated single node cannot acknowledge a new write, even if it has some newer entries.",
    "If the leader dies after writing only locally, that entry is not committed and may be overwritten or later replicated, depending on the election. A retry must not assume either outcome; reuse the request ID and return the stored result if it was already applied.",
    ["Client sends request ID", "Leader appends locally", "Followers persist", "Commit at quorum", "Apply and acknowledge"]
  ],
  "lost-acknowledgement-and-retry": [
    "Treat a timeout as an unknown outcome. The client generates one idempotency key for the logical operation and reuses it on retry. The server stores the key and result durably together with the state change, or applies both from the same replicated log entry.",
    "A request increments a counter and commits, but the reply drops. When the client retries with the same key, the server reads the stored result and returns it without incrementing again. A repeated key with different input should be rejected explicitly.",
    "After failover, the new leader must read the replicated result, not rely on a former leader's memory cache. Define how long keys are retained; clients retrying after expiry need a way to reconcile rather than assuming duplicates are impossible.",
    ["Request with stable key", "Commit effect and key together", "Reply lost", "Retry on new leader", "Return stored result"]
  ],
  "lease-expires-during-a-pause": [
    "A time-limited lease alone cannot stop a paused worker from acting after it resumes. Assign a monotonically increasing fencing token on each acquisition and have the resource accept only a token at least as new as the highest one it has persisted.",
    "A owns token 41, pauses, and loses its lease. B gets 42 and writes to the resource, which durably records 42. A resumes and submits a request with 41; the resource rejects it even if A's local state still says it owns the lease.",
    "Have the new owner establish its fence at the resource before assuming exclusive authority. If the resource cannot check tokens on writes, use a transactional lock at that resource or redesign the operation; a lease check in the worker is insufficient.",
    ["A receives token 41", "A pauses", "B receives token 42", "Resource records 42", "Resource rejects stale 41"]
  ],
  "replica-lag-and-read-visibility": [
    "An asynchronous follower can serve an older value after the leader acknowledges a write. Return a committed log position with the write and carry it as a session token on later reads. A follower may serve the read only after applying at least that position in the same log history.",
    "If a write commits at index 120 and the selected follower has applied 118, wait briefly for it to catch up or route to a leader that can prove it includes the committed write. Never silently serve 118 for that session.",
    "Read-your-writes applies to this session, not necessarily all clients. Define what happens if neither a caught-up follower nor an authoritative leader is available before the deadline: fail or return an explicitly weaker result only if the API allows it.",
    ["Write commits at 120", "Client carries position", "Follower checks applied index", "Wait, route, or fail", "Read at 120 or later"]
  ]
};
