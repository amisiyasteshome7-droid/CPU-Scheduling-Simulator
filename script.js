let processes = [];
let pidCounter = 1;
let currentTime = 0;
let maxTime = 0;
let timerId = null;
let ganttTimeline = [];

// High-contrast gradient palette
const ENTERPRISE_PALETTE = [
    { bg: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)', text: '#00f2fe' },
    { bg: 'linear-gradient(135deg, #7928ca 0%, #ff007a 100%)', text: '#ff007a' },
    { bg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', text: '#34d399' },
    { bg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', text: '#fbbf24' },
    { bg: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', text: '#818cf8' },
    { bg: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)', text: '#f472b6' },
    { bg: 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)', text: '#2dd4bf' },
    { bg: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', text: '#a78bfa' }
];

function getProcessColor(id) {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return ENTERPRISE_PALETTE[Math.abs(hash) % ENTERPRISE_PALETTE.length];
}

// DOM Elements[cite: 2]
const algoSelect = document.getElementById('algoSelect');
const preemptionSelect = document.getElementById('preemptionSelect');
const quantumGroup = document.getElementById('quantumGroup');
const priorityGroup = document.getElementById('priorityGroup');
const timeQuantumInput = document.getElementById('timeQuantum');
const priorityInput = document.getElementById('priorityInput');
const addBtn = document.getElementById('addBtn');
const randomBtn = document.getElementById('randomBtn');
const resetBtn = document.getElementById('resetBtn');
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stepBtn = document.getElementById('stepBtn');
const speedSelect = document.getElementById('speedSelect');
const processIdInput = document.getElementById('processIdInput');
const eventLog = document.getElementById('eventLog');
const ganttTitle = document.getElementById('ganttTitle');

// Initial Setup[cite: 3]
updateProcessIdInput();
handleAlgorithmChange();

// Event Listeners[cite: 3]
algoSelect.addEventListener('change', handleAlgorithmChange);
preemptionSelect.addEventListener('change', recalculate);
timeQuantumInput.addEventListener('change', recalculate);
addBtn.addEventListener('click', addProcess);
randomBtn.addEventListener('click', addRandomProcess);
resetBtn.addEventListener('click', resetAll);
playBtn.addEventListener('click', startSimulation);
pauseBtn.addEventListener('click', pauseSimulation);
stepBtn.addEventListener('click', stepSimulation);

function handleAlgorithmChange() {
    const algo = algoSelect.value;

    if (algo === 'FCFS') {
        preemptionSelect.value = 'non-preemptive';
        preemptionSelect.disabled = true;
        quantumGroup.style.display = 'none';
        priorityGroup.style.display = 'none';
        togglePriorityColumn(false);
    } else if (algo === 'SJF') {
        preemptionSelect.disabled = false;
        quantumGroup.style.display = 'none';
        priorityGroup.style.display = 'none';
        togglePriorityColumn(false);
    } else if (algo === 'PRIORITY') {
        preemptionSelect.disabled = false;
        quantumGroup.style.display = 'none';
        priorityGroup.style.display = 'flex';
        togglePriorityColumn(true);
    } else if (algo === 'RR') {
        preemptionSelect.value = 'preemptive';
        preemptionSelect.disabled = true;
        quantumGroup.style.display = 'flex';
        priorityGroup.style.display = 'none';
        togglePriorityColumn(false);
    }

    updateTitle();
    recalculate();
}

function updateTitle() {
    const modeText = preemptionSelect.value === 'preemptive' ? 'Preemptive' : 'Non-Preemptive';
    ganttTitle.innerText = `GANTT CHART VISUALIZER (${algoSelect.value} - ${modeText})`;
}

function togglePriorityColumn(show) {
    document.querySelectorAll('.priority-col').forEach(el => {
        el.style.display = show ? '' : 'none';
    });
}

function updateProcessIdInput() {
    processIdInput.value = 'P' + pidCounter;
}

function logEvent(msg) {
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerText = msg;
    eventLog.appendChild(entry);
    eventLog.scrollTop = eventLog.scrollHeight;
}

function addProcess() {
    const arrivalTime = parseInt(document.getElementById('arrivalTime').value, 10);
    const burstTime = parseInt(document.getElementById('burstTime').value, 10);
    const priority = parseInt(priorityInput.value, 10);

    if (isNaN(arrivalTime) || isNaN(burstTime) || burstTime <= 0 || arrivalTime < 0) {
        alert('Please enter a valid non-negative Arrival Time and a positive Burst Time.');
        return;
    }

    const newId = 'P' + pidCounter++;
    processes.push({
        id: newId,
        arrivalTime: arrivalTime,
        burstTime: burstTime,
        priority: isNaN(priority) ? 1 : priority
    });

    logEvent(`Enqueued ${newId} [AT: ${arrivalTime}, BT: ${burstTime}${algoSelect.value === 'PRIORITY' ? `, Prio: ${priority}` : ''}]`);
    updateProcessIdInput();
    recalculate();
}

function addRandomProcess() {
    const lastArrival = processes.length > 0 ? Math.max(...processes.map(p => p.arrivalTime)) : 0;
    const arrivalTime = lastArrival + Math.floor(Math.random() * 3);
    const burstTime = Math.floor(Math.random() * 6) + 1;
    const priority = Math.floor(Math.random() * 5) + 1;
    const newId = 'P' + pidCounter++;

    processes.push({
        id: newId,
        arrivalTime: arrivalTime,
        burstTime: burstTime,
        priority: priority
    });

    logEvent(`Auto-generated ${newId}`);
    updateProcessIdInput();
    recalculate();
}

function removeProcess(id) {
    processes = processes.filter(p => p.id !== id);
    logEvent(`Terminated ${id}`);
    recalculate();
}

function loadPreset(type) {
    resetAll();
    if (type === 'convoy') {
        processes = [
            { id: 'P1', arrivalTime: 0, burstTime: 12, priority: 2 },
            { id: 'P2', arrivalTime: 1, burstTime: 2, priority: 1 },
            { id: 'P3', arrivalTime: 2, burstTime: 1, priority: 3 }
        ];
        logEvent('Preset Applied: Convoy Effect');
    } else if (type === 'idle') {
        processes = [
            { id: 'P1', arrivalTime: 0, burstTime: 3, priority: 1 },
            { id: 'P2', arrivalTime: 6, burstTime: 4, priority: 2 },
            { id: 'P3', arrivalTime: 7, burstTime: 2, priority: 1 }
        ];
        logEvent('Preset Applied: CPU Starvation / Idle Intervals');
    }
    pidCounter = processes.length + 1;
    updateProcessIdInput();
    recalculate();
}

function resetAll() {
    pauseSimulation();
    processes = [];
    pidCounter = 1;
    currentTime = 0;
    maxTime = 0;
    ganttTimeline = [];
    document.getElementById('clockDisplay').innerText = '0';
    document.getElementById('cpuStatus').innerText = 'CPU: IDLE';
    document.getElementById('cpuStatus').className = 'status-badge';
    eventLog.innerHTML = '';
    logEvent('Kernel dispatcher reset completed.');
    updateProcessIdInput();
    renderTable();
    renderGantt();
    updateRadialMetrics(0, 0, 0);
}

// ================= ALGORITHM IMPLEMENTATIONS ================= //

function recalculate() {
    pauseSimulation();
    currentTime = 0;
    document.getElementById('clockDisplay').innerText = '0';
    updateTitle();

    if (processes.length === 0) {
        ganttTimeline = [];
        renderTable();
        renderGantt();
        updateRadialMetrics(0, 0, 0);
        return;
    }

    const algo = algoSelect.value;
    const isPreemptive = preemptionSelect.value === 'preemptive';
    const quantum = parseInt(timeQuantumInput.value, 10) || 2;

    if (algo === 'FCFS') computeFCFS();
    else if (algo === 'SJF') isPreemptive ? computeSRTF() : computeSJF();
    else if (algo === 'PRIORITY') isPreemptive ? computePreemptivePriority() : computeNonPreemptivePriority();
    else if (algo === 'RR') computeRoundRobin(quantum);

    calculateMetricsAndRender();
}

function computeFCFS() {
    const list = processes.map(p => ({ ...p })).sort((a, b) => a.arrivalTime - b.arrivalTime);
    let time = 0;
    ganttTimeline = [];

    list.forEach(p => {
        if (time < p.arrivalTime) {
            ganttTimeline.push({ id: 'IDLE', start: time, end: p.arrivalTime, isIdle: true });
            time = p.arrivalTime;
        }
        ganttTimeline.push({ id: p.id, start: time, end: time + p.burstTime, isIdle: false });
        time += p.burstTime;
    });
}

function computeSJF() {
    const proc = processes.map(p => ({ ...p }));
    const n = proc.length;
    const isCompleted = new Array(n).fill(false);
    let completedCount = 0;
    let time = 0;
    ganttTimeline = [];

    while (completedCount < n) {
        let idx = -1;
        let minBurst = Infinity;

        for (let i = 0; i < n; i++) {
            if (proc[i].arrivalTime <= time && !isCompleted[i]) {
                if (proc[i].burstTime < minBurst) {
                    minBurst = proc[i].burstTime;
                    idx = i;
                } else if (proc[i].burstTime === minBurst && proc[i].arrivalTime < proc[idx].arrivalTime) {
                    idx = i;
                }
            }
        }

        if (idx !== -1) {
            ganttTimeline.push({ id: proc[idx].id, start: time, end: time + proc[idx].burstTime, isIdle: false });
            time += proc[idx].burstTime;
            isCompleted[idx] = true;
            completedCount++;
        } else {
            let nextArrival = Infinity;
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i]) nextArrival = Math.min(nextArrival, proc[i].arrivalTime);
            }
            ganttTimeline.push({ id: 'IDLE', start: time, end: nextArrival, isIdle: true });
            time = nextArrival;
        }
    }
}

function computeSRTF() {
    const proc = processes.map(p => ({ ...p, remainingTime: p.burstTime }));
    const n = proc.length;
    let completed = 0;
    let time = 0;
    ganttTimeline = [];

    while (completed < n) {
        let idx = -1;
        let minRemaining = Infinity;

        for (let i = 0; i < n; i++) {
            if (proc[i].arrivalTime <= time && proc[i].remainingTime > 0) {
                if (proc[i].remainingTime < minRemaining) {
                    minRemaining = proc[i].remainingTime;
                    idx = i;
                } else if (proc[i].remainingTime === minRemaining && proc[i].arrivalTime < proc[idx].arrivalTime) {
                    idx = i;
                }
            }
        }

        if (idx !== -1) {
            if (ganttTimeline.length > 0 && ganttTimeline[ganttTimeline.length - 1].id === proc[idx].id && !ganttTimeline[ganttTimeline.length - 1].isIdle) {
                ganttTimeline[ganttTimeline.length - 1].end++;
            } else {
                ganttTimeline.push({ id: proc[idx].id, start: time, end: time + 1, isIdle: false });
            }

            proc[idx].remainingTime--;
            time++;

            if (proc[idx].remainingTime === 0) completed++;
        } else {
            if (ganttTimeline.length > 0 && ganttTimeline[ganttTimeline.length - 1].isIdle) {
                ganttTimeline[ganttTimeline.length - 1].end++;
            } else {
                ganttTimeline.push({ id: 'IDLE', start: time, end: time + 1, isIdle: true });
            }
            time++;
        }
    }
}

function computeRoundRobin(quantum) {
    const proc = processes.map(p => ({ ...p, remainingTime: p.burstTime }))
                          .sort((a, b) => a.arrivalTime - b.arrivalTime);
    const n = proc.length;
    const queue = [];
    const inQueue = new Array(n).fill(false);
    let time = 0;
    let completed = 0;
    let nextArrivalIdx = 0;
    ganttTimeline = [];

    while (nextArrivalIdx < n && proc[nextArrivalIdx].arrivalTime <= time) {
        queue.push(nextArrivalIdx);
        inQueue[nextArrivalIdx] = true;
        nextArrivalIdx++;
    }

    while (completed < n) {
        if (queue.length === 0) {
            const nextTime = proc[nextArrivalIdx].arrivalTime;
            ganttTimeline.push({ id: 'IDLE', start: time, end: nextTime, isIdle: true });
            time = nextTime;
            while (nextArrivalIdx < n && proc[nextArrivalIdx].arrivalTime <= time) {
                if (!inQueue[nextArrivalIdx]) {
                    queue.push(nextArrivalIdx);
                    inQueue[nextArrivalIdx] = true;
                }
                nextArrivalIdx++;
            }
        }

        const curr = queue.shift();
        const execTime = Math.min(quantum, proc[curr].remainingTime);
        
        ganttTimeline.push({ id: proc[curr].id, start: time, end: time + execTime, isIdle: false });
        proc[curr].remainingTime -= execTime;
        time += execTime;

        while (nextArrivalIdx < n && proc[nextArrivalIdx].arrivalTime <= time) {
            if (!inQueue[nextArrivalIdx]) {
                queue.push(nextArrivalIdx);
                inQueue[nextArrivalIdx] = true;
            }
            nextArrivalIdx++;
        }

        if (proc[curr].remainingTime > 0) {
            queue.push(curr);
        } else {
            completed++;
        }
    }
}

function computeNonPreemptivePriority() {
    const proc = processes.map(p => ({ ...p }));
    const n = proc.length;
    const isCompleted = new Array(n).fill(false);
    let completedCount = 0;
    let time = 0;
    ganttTimeline = [];

    while (completedCount < n) {
        let idx = -1;
        let highestPriority = Infinity;

        for (let i = 0; i < n; i++) {
            if (proc[i].arrivalTime <= time && !isCompleted[i]) {
                if (proc[i].priority < highestPriority) {
                    highestPriority = proc[i].priority;
                    idx = i;
                } else if (proc[i].priority === highestPriority && proc[i].arrivalTime < proc[idx].arrivalTime) {
                    idx = i;
                }
            }
        }

        if (idx !== -1) {
            ganttTimeline.push({ id: proc[idx].id, start: time, end: time + proc[idx].burstTime, isIdle: false });
            time += proc[idx].burstTime;
            isCompleted[idx] = true;
            completedCount++;
        } else {
            let nextArrival = Infinity;
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i]) nextArrival = Math.min(nextArrival, proc[i].arrivalTime);
            }
            ganttTimeline.push({ id: 'IDLE', start: time, end: nextArrival, isIdle: true });
            time = nextArrival;
        }
    }
}

function computePreemptivePriority() {
    const proc = processes.map(p => ({ ...p, remainingTime: p.burstTime }));
    const n = proc.length;
    let completed = 0;
    let time = 0;
    ganttTimeline = [];

    while (completed < n) {
        let idx = -1;
        let highestPriority = Infinity;

        for (let i = 0; i < n; i++) {
            if (proc[i].arrivalTime <= time && proc[i].remainingTime > 0) {
                if (proc[i].priority < highestPriority) {
                    highestPriority = proc[i].priority;
                    idx = i;
                } else if (proc[i].priority === highestPriority && proc[i].arrivalTime < proc[idx].arrivalTime) {
                    idx = i;
                }
            }
        }

        if (idx !== -1) {
            if (ganttTimeline.length > 0 && ganttTimeline[ganttTimeline.length - 1].id === proc[idx].id && !ganttTimeline[ganttTimeline.length - 1].isIdle) {
                ganttTimeline[ganttTimeline.length - 1].end++;
            } else {
                ganttTimeline.push({ id: proc[idx].id, start: time, end: time + 1, isIdle: false });
            }

            proc[idx].remainingTime--;
            time++;

            if (proc[idx].remainingTime === 0) completed++;
        } else {
            if (ganttTimeline.length > 0 && ganttTimeline[ganttTimeline.length - 1].isIdle) {
                ganttTimeline[ganttTimeline.length - 1].end++;
            } else {
                ganttTimeline.push({ id: 'IDLE', start: time, end: time + 1, isIdle: true });
            }
            time++;
        }
    }
}

// ================= CONTROLLER & RENDERING ================= //

function calculateMetricsAndRender() {
    let busyTime = 0;
    maxTime = ganttTimeline.length > 0 ? ganttTimeline[ganttTimeline.length - 1].end : 0;

    processes.forEach(p => {
        const pBlocks = ganttTimeline.filter(b => b.id === p.id);
        if (pBlocks.length > 0) {
            p.completionTime = Math.max(...pBlocks.map(b => b.end));
            p.turnaroundTime = p.completionTime - p.arrivalTime;
            p.waitingTime = p.turnaroundTime - p.burstTime;
        } else {
            p.completionTime = 0;
            p.turnaroundTime = 0;
            p.waitingTime = 0;
        }
    });

    ganttTimeline.forEach(b => {
        if (!b.isIdle) busyTime += (b.end - b.start);
    });

    const totalTAT = processes.reduce((acc, p) => acc + (p.turnaroundTime || 0), 0);
    const totalWT = processes.reduce((acc, p) => acc + (p.waitingTime || 0), 0);
    const cpuUtil = maxTime > 0 ? ((busyTime / maxTime) * 100).toFixed(0) : 0;

    renderTable();
    renderGantt();
    updateRadialMetrics(totalWT / processes.length, totalTAT / processes.length, cpuUtil);
}

function startSimulation() {
    if (ganttTimeline.length === 0) return;
    if (currentTime >= maxTime) currentTime = 0;

    playBtn.disabled = true;
    pauseBtn.disabled = false;
    logEvent(`Hardware execution dispatched (${algoSelect.value}).`);

    const speed = parseInt(speedSelect.value, 10);
    timerId = setInterval(() => {
        if (currentTime < maxTime) {
            currentTime++;
            updateSimulationState();
        } else {
            pauseSimulation();
            logEvent('Core thread simulation complete.');
        }
    }, speed);
}

function pauseSimulation() {
    if (timerId) {
        clearInterval(timerId);
        timerId = null;
    }
    playBtn.disabled = false;
    pauseBtn.disabled = true;
}

function stepSimulation() {
    pauseSimulation();
    if (currentTime < maxTime) {
        currentTime++;
        updateSimulationState();
    }
}

function updateSimulationState() {
    document.getElementById('clockDisplay').innerText = currentTime;

    const activeBlock = ganttTimeline.find(b => currentTime > b.start && currentTime <= b.end);
    const cpuStatusEl = document.getElementById('cpuStatus');

    if (activeBlock) {
        if (activeBlock.isIdle) {
            cpuStatusEl.innerText = 'CPU: IDLE';
            cpuStatusEl.className = 'status-badge';
        } else {
            cpuStatusEl.innerText = `CPU: EXECUTING ${activeBlock.id}`;
            cpuStatusEl.className = 'status-badge running';
        }
    } else {
        cpuStatusEl.innerText = 'CPU: IDLE';
        cpuStatusEl.className = 'status-badge';
    }

    renderGantt();
    highlightActiveTableRow(activeBlock ? activeBlock.id : null);
}

function updateRadialMetrics(avgWT, avgTAT, cpuUtil) {
    document.getElementById('avgWT').innerText = Number(avgWT || 0).toFixed(1);
    document.getElementById('avgTAT').innerText = Number(avgTAT || 0).toFixed(1);
    document.getElementById('cpuUtil').innerText = `${cpuUtil}%`;

    const wtPercent = Math.min(((avgWT || 0) / 15) * 100, 100);
    const tatPercent = Math.min(((avgTAT || 0) / 20) * 100, 100);
    
    document.getElementById('avgWaitRing').setAttribute('stroke-dasharray', `${wtPercent}, 100`);
    document.getElementById('avgTatRing').setAttribute('stroke-dasharray', `${tatPercent}, 100`);
    document.getElementById('cpuUtilRing').setAttribute('stroke-dasharray', `${cpuUtil}, 100`);
}

function renderTable() {
    const tbody = document.querySelector('#resultTable tbody');
    tbody.innerHTML = '';

    processes.forEach(p => {
        const pColor = getProcessColor(p.id).text;
        const row = document.createElement('tr');
        row.id = `row-${p.id}`;
        row.innerHTML = `
            <td><strong style="color: ${pColor}; font-weight: 800;">${p.id}</strong></td>
            <td>${p.arrivalTime}</td>
            <td>${p.burstTime}</td>
            ${algoSelect.value === 'PRIORITY' ? `<td class="priority-col">${p.priority}</td>` : ''}
            <td style="color: var(--neon-cyan); font-weight: 700;">${p.completionTime ?? '-'}</td>
            <td style="color: var(--neon-blue); font-weight: 700;">${p.turnaroundTime ?? '-'}</td>
            <td style="color: var(--neon-amber); font-weight: 700;">${p.waitingTime ?? '-'}</td>
            <td><button class="btn btn-outline-danger btn-sm" onclick="removeProcess('${p.id}')">Del</button></td>
        `;
        tbody.appendChild(row);
    });
    togglePriorityColumn(algoSelect.value === 'PRIORITY');
}

function highlightActiveTableRow(activeId) {
    document.querySelectorAll('#resultTable tbody tr').forEach(row => {
        row.classList.remove('active-row');
    });
    if (activeId && activeId !== 'IDLE') {
        const activeRow = document.getElementById(`row-${activeId}`);
        if (activeRow) activeRow.classList.add('active-row');
    }
}

/* ================= MODERN HARDWARE GANTT RENDERER ================= */
function renderGantt() {
    const ganttContainer = document.getElementById('ganttChart');
    ganttContainer.innerHTML = '';

    if (ganttTimeline.length === 0) return;

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'gantt-canvas-wrap';

    const masterTrack = document.createElement('div');
    masterTrack.className = 'gantt-master-track';

    const axisStream = document.createElement('div');
    axisStream.className = 'gantt-axis-stream';

    const totalDuration = maxTime;

    const startMark = document.createElement('span');
    startMark.className = 'gantt-axis-mark';
    startMark.style.left = '0%';
    startMark.textContent = '0';
    axisStream.appendChild(startMark);

    ganttTimeline.forEach(block => {
        const duration = block.end - block.start;
        const widthPct = (duration / totalDuration) * 100;

        const slice = document.createElement('div');
        slice.className = `gantt-slice ${block.isIdle ? 'idle' : ''}`;
        slice.style.width = `${widthPct}%`;

        if (!block.isIdle) {
            const colorObj = getProcessColor(block.id);
            slice.style.background = colorObj.bg;
        }

        if (currentTime > block.start && currentTime <= block.end) {
            slice.classList.add('active-executing');
        }

        slice.innerHTML = `
            <div class="gantt-slice-label">${block.id}</div>
            <div class="gantt-slice-sub">${duration}t</div>
        `;
        masterTrack.appendChild(slice);

        const mark = document.createElement('span');
        mark.className = 'gantt-axis-mark';
        mark.style.left = `${(block.end / totalDuration) * 100}%`;
        mark.textContent = block.end;
        axisStream.appendChild(mark);
    });

    if (currentTime > 0 && currentTime <= maxTime) {
        const playhead = document.createElement('div');
        playhead.className = 'gantt-playhead';
        playhead.style.left = `${(currentTime / totalDuration) * 100}%`;
        masterTrack.appendChild(playhead);
    }

    canvasWrap.appendChild(masterTrack);
    canvasWrap.appendChild(axisStream);
    ganttContainer.appendChild(canvasWrap);
}