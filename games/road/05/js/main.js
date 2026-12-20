// Neural Lab: settings, fixed-step loop, display, history of trainings, export/import
import { Trainer, HEATS_FROM, VALIDATION_TRACKS } from './trainer.js';
import { WorkerPool } from './pool.js';
import { Network } from './network.js';
import { PHYSICS_VERSION, RAY_SHAPE, PX_PER_METRE, MAX_SPEED, OUTPUTS, CUT_IN_INPUTS, CONTROL_INPUTS, FEEL_INPUTS, RACE_INPUTS, SEES_CAR_TYPE, STEPS_PER_SECOND, DEFAULT_DRIVING, rayLayout, closingRays, inputCount, networkShape } from './car.js';
import { drawTrack, drawNetwork, drawChart, zoomRange, RUN_COLORS } from './render.js';
import { GrandPrix } from './grandprix.js';

const $ = id => document.getElementById(id);
const FRAME_BUDGET_MS = 12;    // Simulation time allowed per displayed frame
const FRAME_BUDGET_MAX_MS = 40; // At "Max": the display only needs a few frames per second
const RUNS_KEY = "neuralLab05.runs2"; // runs2: concentrated rays and validation
const MAX_RUNS = 8;

let trainer = null;
const pool = WorkerPool.create(); // Hidden tracks on the other cores (null: run in the page)
let currentRun = null;
let runs = loadRuns();
let speed = 1;                 // Steps ×1, ×10, ×100, or Infinity for "Max"
let paused = false;
let skipTo = 0;                // "+": run at full speed up to this generation
let zoom = 1;                  // Track view: 1 = normal, smaller = zoomed out
let grandPrix = null;          // Race between AIs, while it is shown (the training waits)
let raceCount = 0;             // Races run since the page opened: each one on a new road
let raceBrains = [];           // Brains added for the races (files), kept until the page closes
let followedRacer = null;      // Car of the race chosen in the ranking (null: the leader)

// ---------- Settings ----------
function parseHidden(text) {
    const parts = text.split(/[\s,;]+/).filter(Boolean);
    if (parts.length > 4) throw new Error("At most 4 hidden layers.");
    const sizes = parts.map(Number);
    if (sizes.some(n => !Number.isInteger(n) || n < 1 || n > 64)) {
        throw new Error("Hidden layers: whole numbers between 1 and 64, separated by commas.");
    }
    return sizes;
}

function intField(id, min, max) {
    const value = Number($(id).value);
    if (!Number.isFinite(value) || value < min || value > max) {
        throw new Error(`${$(id).closest("label").firstChild.textContent.trim()}: between ${min} and ${max}.`);
    }
    return value;
}

function readConfig() {
    const populationSize = Math.round(intField("population", 10, 300));
    return {
        hidden: parseHidden($("hidden").value),
        rays: Number($("rays").value),
        memory: Math.round(intField("memory", 0, 32)),
        populationSize,
        elites: Math.min(Math.round(intField("elites", 0, 20)), populationSize),
        changesPerChild: intField("changesPerChild", 0.5, 100),
        sigmaStart: intField("sigmaStart", 0.05, 3),
        sigmaDecay: intField("sigmaDecay", 0, 50) / 100,
        sigmaMin: intField("sigmaMin", 0, 3),
        tracksPerGeneration: Math.round(intField("tracks", 1, 100)),
        heatSize: Math.round(intField("heatSize", 1, 10)),
        sameTracks: $("sameTracks").checked,
        episodeSteps: Math.round(intField("episodeSeconds", 10, 300) * STEPS_PER_SECOND),
        seed: Math.round(intField("seed", 1, 2 ** 31)),
        difficulty: $("difficulty").value,
        method: $("method").value,
        esSigma: intField("esSigma", 0.005, 1),
        esLearningRate: intField("esLearningRate", 0.001, 1),
        driving: {
            ...DEFAULT_DRIVING,
            steeringTime: intField("steeringTime", 0, 5),
            handTime: intField("handTime", 0, 2),
            decisionTime: intField("decisionMs", 0, 1000) / 1000,
            responseTime: intField("responseTime", 0, 2),
            grip: intField("grip", 0, 5),
            gripSpeedLoss: intField("gripSpeedLoss", 0, 90) / 100,
            gripSlideLoss: intField("gripSlideLoss", 0, 90) / 100,
        },
    };
}

function updatePreview() {
    try {
        const shape = networkShape(Number($("rays").value), parseHidden($("hidden").value), Math.round(intField("memory", 0, 32)));
        const params = Network.paramCount(shape);
        $("shapePreview").textContent = shape.join("→");
        $("paramPreview").textContent = params;
        const rate = Math.min(1, Number($("changesPerChild").value) / params);
        $("ratePreview").textContent = Number.isFinite(rate) ? rate.toPrecision(2) : "?";
        $("sigmaPreview").textContent = sigmaSummary();
        $("error").textContent = "";
    } catch (e) {
        $("shapePreview").textContent = "?";
        $("paramPreview").textContent = "?";
        $("ratePreview").textContent = "?";
        $("error").textContent = e.message;
    }
}

// "0.5 → 0.25 at gen 24 → minimum 0.05 from gen 76"
function sigmaSummary() {
    const start = Number($("sigmaStart").value), decay = Number($("sigmaDecay").value) / 100, min = Number($("sigmaMin").value);
    if (!(start > 0) || !(decay >= 0) || !(min >= 0)) return "";
    if (decay === 0 || min >= start) return `Constant: ${Math.max(start, min)}`;
    const genAt = size => 1 + Math.ceil(Math.log(size / start) / Math.log(1 - decay));
    const half = `${+(start / 2).toPrecision(2)} at gen ${genAt(start / 2)}`;
    return min > 0 ? `${start} → ${half} → minimum ${min} from gen ${genAt(min)}` : `${start} → ${half}`;
}

function runLabel(config, shape) {
    const hidden = config.hidden.length ? `[${config.hidden.join(",")}]` : "[none]";
    const method = config.method === "es"
        ? `ES σ ${config.esSigma} lr ${config.esLearningRate}`
        : `GA ${config.changesPerChild} chg σ ${config.sigmaStart}→${config.sigmaMin}`;
    const { steeringTime, decisionTime, responseTime, grip, gripSpeedLoss, gripSlideLoss } = config.driving;
    const lost = `−${Math.round(gripSpeedLoss * 100)}% fast, −${Math.round(gripSlideLoss * 100)}% sliding`;
    const car = `wheel ${steeringTime}s · ${Math.round(decisionTime * 1000)}ms · response ${responseTime}s · grip ${grip ? `${grip}g (${lost})` : "∞"}`;
    const heats = config.heatSize > 1 ? ` · heats of ${config.heatSize}` : "";
    return `${hidden} ${config.rays}+8 rays · mem ${config.memory} · ${Network.paramCount(shape)} params · pop ${config.populationSize} · ${method} · ${car}${heats}`;
}

// Settings of the chosen learning method only
function showMethodFields() {
    const es = $("method").value === "es";
    $("gaFields").hidden = es;
    $("esFields").hidden = !es;
}

const difficultyName = value => $("difficulty").querySelector(`option[value="${value}"]`).textContent;

// The label ends with the track difficulties used, in order: "· Medium → Hard"
function updateRunLabel() {
    currentRun.label = `${currentRun.baseLabel} · ${currentRun.difficulties.map(difficultyName).join(" → ")}`;
}

// ---------- Training ----------
function startTraining(importedGenome = null) {
    let config;
    try {
        config = readConfig();
    } catch (e) {
        $("error").textContent = e.message;
        return;
    }
    $("error").textContent = "";

    if (trainer) trainer.stop();
    if (pool) pool.reset();   // Hidden races of the previous training are dropped
    trainer = new Trainer(config, importedGenome, pool);
    const usedColors = runs.map(r => r.color);
    skipTo = 0;
    currentRun = {
        baseLabel: runLabel(config, trainer.shape) + (importedGenome ? " · imported" : ""),
        difficulties: [config.difficulty],
        color: RUN_COLORS.find(c => !usedColors.includes(c)) || RUN_COLORS[runs.length % RUN_COLORS.length],
        history: trainer.history,
    };
    runs.push(currentRun);
    updateRunLabel();
    while (runs.length > MAX_RUNS) runs.shift();

    trainer.onUpdate(() => {
        keepChampion();
        saveRuns();
        refreshChart();
    });
    refreshChart();
}

// The champion of the current training, kept with its run: it can race the others later
function keepChampion() {
    const champion = trainer.champion, kept = currentRun.champion;
    if (!champion || (kept && kept.generation === champion.generation && kept.difficulty === champion.difficulty)) return;
    currentRun.champion = {
        physics: PHYSICS_VERSION, shape: trainer.shape, rays: trainer.config.rays, driving: trainer.config.driving,
        fitness: Math.round(champion.fitness), generation: champion.generation, difficulty: champion.difficulty,
        genome: Array.from(champion.genome),
    };
}

// ---------- Main loop: fixed steps, as many as the speed asks and the frame budget allows ----------
let lastFrame = performance.now();
let pendingSteps = 0;
let stepsCounted = 0;
let stepsPerSecond = 0;
let rateTimer = performance.now();

function frame(now) {
    const elapsed = Math.min(100, now - lastFrame);
    lastFrame = now;

    const sim = grandPrix || trainer;   // A race between AIs replaces the training while it is shown
    if (!grandPrix && trainer && trainer.generation < skipTo) {
        // "+": as fast as possible up to the next generation, even while paused
        const deadline = performance.now() + FRAME_BUDGET_MAX_MS;
        do {
            trainer.tick();
            stepsCounted++;
        } while (trainer.generation < skipTo && !trainer.waiting && performance.now() < deadline);
        pendingSteps = 0;
    } else if (sim && !paused) {
        const deadline = performance.now() + (speed === Infinity ? FRAME_BUDGET_MAX_MS : FRAME_BUDGET_MS);
        if (speed === Infinity) {
            do {
                sim.tick();
                stepsCounted++;
            } while (!sim.waiting && !sim.done && performance.now() < deadline);
        } else {
            pendingSteps += elapsed / 1000 * STEPS_PER_SECOND * speed;
            while (pendingSteps >= 1) {
                sim.tick();
                stepsCounted++;
                pendingSteps--;
                if (performance.now() > deadline) {
                    pendingSteps = 0; // Too slow for this speed: drop the backlog
                    break;
                }
            }
        }
    }

    if (now - rateTimer >= 1000) {
        stepsPerSecond = stepsCounted * 1000 / (now - rateTimer);
        stepsCounted = 0;
        rateTimer = now;
    }

    render();
    requestAnimationFrame(frame);
}

function render() {
    if (grandPrix) return renderRace();
    if (!trainer) return;
    const leader = trainer.leader();
    const drawIt = $("draw").checked;
    $("hiddenTrack").hidden = drawIt;
    if (drawIt) {
        const limit = raceLimit();
        zoom = clampZoom(zoom, limit);
        drawTrack($("track"), trainer, leader, zoom, limit);
    }

    const { rays, memory } = trainer.config;
    const memoryLabels = Array.from({ length: memory }, (_, m) => `mem ${m + 1}`);
    drawNetwork($("network"), leader && leader.network, networkLabels(rays, memory), OUTPUTS.concat(memoryLabels));
    renderStats(leader);
}

function networkLabels(rays, memory) {
    const memoryLabels = Array.from({ length: memory }, (_, m) => `mem ${m + 1}`);
    // A curved ray is named by its bend: L or R and the radius ("L450"); a straight one by its angle
    const layout = rayLayout(rays);
    const angles = Array.from(layout.angles, (a, k) => layout.curvatures[k]
        ? `${layout.curvatures[k] < 0 ? "L" : "R"}${Math.round(1 / Math.abs(layout.curvatures[k]))}`
        : `${Math.round(a * 180 / Math.PI)}°`);
    const carLabels = SEES_CAR_TYPE ? angles.map(a => `car ${a}`) : [];
    return angles.concat("speed", closingRays(rays).map(k => `Δ ${angles[k]}`), ["cut-in L", "cut-in R"],
        carLabels, ["wheel", "hands", "throttle", "brake"], ["side g", "fwd g", "slip"], ["position"], memoryLabels);
}

const STAT_NAMES = ["Generation", "Tracks", "Training", "Difficulty", "Race time", "Alive", "Leader", "Champion, this race",
    "Champion (validation)",
    "Mutation", "Network", "Parameters", "Speed (shown race)", "Zoom"];

// Built once: the values change, the "+" button next to the generation stays
function buildStats() {
    $("stats").innerHTML = STAT_NAMES.map((name, i) => i === 0
        ? `<div><dt>${name}</dt><dd><button id="nextGen" class="next-gen" type="button" title="Skip to the next generation"
            aria-label="Skip to the next generation">+</button><span data-stat="0"></span></dd></div>`
        : `<div><dt>${name}</dt><dd data-stat="${i}"></dd></div>`).join("");
    $("nextGen").addEventListener("click", () => {
        if (trainer) skipTo = Math.max(skipTo, trainer.generation) + 1;
    });
}

function renderStats(leader) {
    const c = trainer.config;
    const champion = trainer.champion;
    const values = [
        skipTo > trainer.generation ? `${trainer.generation} → ${skipTo}` : trainer.generation,
        tracksStat(),
        trainingStat(),
        difficultyName(trainer.road.difficulty),                // Of the current race
        trainer.waiting ? "waiting for the hidden tracks"
            : `${(trainer.step / STEPS_PER_SECOND).toFixed(1)}/${c.episodeSteps / STEPS_PER_SECOND}s`,
        `${trainer.aliveCount()}/${c.populationSize}`,
        `${Math.round(leader ? leader.distance : 0)}px`,
        ghostStat(),
        champion ? `${Math.round(champion.fitness)}px · gen ${champion.generation}` : "–",
        c.method === "es" ? `σ ${c.esSigma} · lr ${c.esLearningRate}`
            : `σ ${trainer.mutationSigma.toFixed(3)} · rate ${trainer.mutationRate.toPrecision(2)}`,
        `${trainer.shape.join("→")}`,
        trainer.paramCount,
        `${Math.round(stepsPerSecond)}/s (×${(stepsPerSecond / STEPS_PER_SECOND).toFixed(1)})`,
        `×${zoom < 0.1 ? zoom.toFixed(3) : zoom.toFixed(2)}`,
    ];
    $("stats").querySelectorAll("[data-stat]").forEach(el => {
        const text = String(values[el.dataset.stat]);
        if (el.textContent !== text) el.textContent = text;
    });
}

// Track 1 is shown, the others run out of sight (and every track again in heats, in race
// training): "1 + 6/19 hidden"
function tracksStat() {
    const hidden = trainer.racesPerGeneration - 1;
    if (hidden === 0) return "1/1";
    const done = trainer.tracksDone - (trainer.race.done ? 1 : 0);
    return `1 + ${done}/${hidden} hidden`;
}

// Alone, or alone and in heats: the heats start once the last validation finished enough tracks
function trainingStat() {
    if (!trainer.racesInHeats) return "alone";
    const finished = `${Math.round(trainer.finished * VALIDATION_TRACKS)}/${VALIDATION_TRACKS} finished`;
    return trainer.heatsNow ? `alone + heats of ${trainer.config.heatSize} · ${finished}`
        : `alone · ${finished} (heats from ${Math.ceil(HEATS_FROM * VALIDATION_TRACKS)})`;
}

// The champion racing with the generation: its distance, or where it went out
function ghostStat() {
    const ghost = trainer.ghost;
    if (!ghost) return "– (none yet)";
    const d = `${Math.round(ghost.distance)}px`;
    return ghost.alive ? `${d} · gen ${trainer.ghostGeneration}` : `out at ${d}`;
}

// ---------- Zoom: mouse wheel, pinch, double-click to reset ----------
function raceLimit() {
    if (grandPrix) return grandPrix.finish + 200;
    return MAX_SPEED * (trainer ? trainer.config.episodeSteps : 3600);
}

function clampZoom(value, limit = raceLimit()) {
    const [min, max] = zoomRange($("track").clientHeight || 1, limit);
    return Math.max(min, Math.min(max, value));
}

function setupZoom(canvas) {
    canvas.addEventListener("wheel", event => {
        event.preventDefault();
        const lines = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
        // Trackpad pinch arrives as a wheel event with ctrlKey and small deltas
        const sensitivity = event.ctrlKey ? 0.01 : 0.0015;
        zoom = clampZoom(zoom * Math.exp(-event.deltaY * lines * sensitivity));
    }, { passive: false });
    canvas.addEventListener("dblclick", () => { zoom = 1; });
    canvas.addEventListener("mousedown", event => { if (event.detail > 1) event.preventDefault(); }); // No text selection

    // Two fingers zoom; one finger still scrolls the page
    let pinch = null;
    const spread = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    canvas.addEventListener("touchstart", event => {
        if (event.touches.length === 2) {
            event.preventDefault();
            pinch = { spread: spread(event.touches) || 1, zoom };
        }
    }, { passive: false });
    canvas.addEventListener("touchmove", event => {
        if (!pinch || event.touches.length !== 2) return;
        event.preventDefault();
        zoom = clampZoom(pinch.zoom * spread(event.touches) / pinch.spread);
    }, { passive: false });
    const endPinch = event => { if (event.touches.length < 2) pinch = null; };
    canvas.addEventListener("touchend", endPinch);
    canvas.addEventListener("touchcancel", endPinch);
}

// ---------- Chart and history of trainings ----------
function refreshChart() {
    const raceLimit = trainer ? MAX_SPEED * trainer.config.episodeSteps : 0;
    drawChart($("chart"), runs, runs.indexOf(currentRun), raceLimit);
    $("runs").innerHTML = runs.slice().reverse().map(run => {
        const best = run.history.reduce((m, h) => Math.max(m, h.validation || 0), 0);
        const current = run === currentRun;
        const color = current ? "#4ade80" : run.color;
        return `<li class="${current ? "current" : ""}">
            <span class="swatch" style="border-color:${color}"></span>
            <span class="label">${run.label}${current ? " (current)" : ""}</span>
            <span class="score">val ${Math.round(best)}px · ${run.history.length} gen</span>
        </li>`;
    }).join("");
}

function loadRuns() {
    try {
        const saved = JSON.parse(localStorage.getItem(RUNS_KEY));
        return Array.isArray(saved) ? saved.filter(r => r && Array.isArray(r.history)) : [];
    } catch {
        return [];
    }
}

function saveRuns() {
    try {
        localStorage.setItem(RUNS_KEY, JSON.stringify(runs.filter(r => r.history.length > 0)));
    } catch {
        // Storage full or disabled: the history simply won't survive a reload
    }
}

// ---------- Export / import of the champion ----------
function exportChampion() {
    const champion = trainer && trainer.champion;
    if (!champion) {
        $("error").textContent = "No champion for this difficulty yet: wait for the next validation (it ends during the next generation).";
        return;
    }
    const layout = rayLayout(trainer.config.rays);
    const data = {
        format: "neural-race-brain",
        version: 1,
        physics: PHYSICS_VERSION,
        inputs: {
            rays: trainer.config.rays,                                  // Rays in the front fan
            sideRays: layout.angles.length - trainer.config.rays,       // Short rays on the sides and towards the back
            rayShape: RAY_SHAPE,                                        // See RAY_SHAPES in car.js
            rayAngles: Array.from(layout.angles, a => +a.toFixed(4)),   // Radians, from left to right
            rayLengths: Array.from(layout.lengths, l => Math.round(l)), // Pixels
            rayCurvatures: Array.from(layout.curvatures, k => +k.toPrecision(4)), // 1 / radius (px), > 0 to the right
            speed: true,
            closingRays: closingRays(trainer.config.rays).map(k => +layout.angles[k].toFixed(4)), // Closing speed seen by these rays (radians)
            cutIns: CUT_IN_INPUTS,                                      // Traffic about to come into the lane, from the left, from the right
            carType: SEES_CAR_TYPE,                                     // Then, for each ray, 1 if it hits a car, 0 for the border or nothing
            controls: CONTROL_INPUTS,                                   // Where the wheel is (-1…1), how fast the hands turn it (-1…1), where the pedals are (0…1)
            feel: FEEL_INPUTS,                                          // Sideways and forward g (-2…2), slip (0…1)
            race: RACE_INPUTS,                                          // Place in the race: 1 in the lead … -1 last (1 alone)
            memory: trainer.config.memory,                              // Memory values fed back from the previous step
        },
        driving: trainer.config.driving,                // Wheel and pedal times (s), time between decisions (s), grip (g)
        outputs: OUTPUTS.concat(Array.from({ length: trainer.config.memory }, (_, m) => `memory${m + 1}`)),
        activation: "tanh",
        shape: trainer.shape,
        fitness: Math.round(champion.fitness),          // Average distance on the validation tracks…
        validationDifficulty: champion.difficulty,      // …of this difficulty
        generation: champion.generation,
        genome: Array.from(champion.genome),
    };
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `neural-race-${trainer.shape.join("-")}-gen${champion.generation}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
}

// An exported brain, checked: it must have been trained in this simulation
function readBrain(data) {
    if (data.format !== "neural-race-brain" || !Array.isArray(data.shape) || !Array.isArray(data.genome)) {
        throw new Error("This file is not an exported Neural Lab brain.");
    }
    if (data.physics !== PHYSICS_VERSION) {
        throw new Error(`This brain was trained with another simulation (${data.physics}), it would not drive here.`);
    }
    const memory = data.inputs ? data.inputs.memory || 0 : 0;
    if (!data.inputs || inputCount(data.inputs.rays, memory) !== data.shape[0] ||
        data.shape[data.shape.length - 1] !== OUTPUTS.length + memory ||
        data.genome.length !== Network.paramCount(data.shape)) {
        throw new Error("The parameters do not match the network shape.");
    }
    return memory;
}

async function importChampion(file) {
    try {
        const data = JSON.parse(await file.text());
        const memory = readBrain(data);
        // Settings follow the imported network
        $("rays").value = String(data.inputs.rays);
        $("memory").value = String(memory);
        $("hidden").value = data.shape.slice(1, -1).join(", ");
        // …and so does the car it learnt to drive
        const driving = { ...DEFAULT_DRIVING, ...data.driving };
        $("steeringTime").value = String(driving.steeringTime);
        $("handTime").value = String(driving.handTime);
        $("decisionMs").value = String(Math.round(driving.decisionTime * 1000));
        $("responseTime").value = String(driving.responseTime);
        $("grip").value = String(driving.grip);
        $("gripSpeedLoss").value = String(Math.round(driving.gripSpeedLoss * 100));
        $("gripSlideLoss").value = String(Math.round(driving.gripSlideLoss * 100));
        updatePreview();
        startTraining(Float64Array.from(data.genome));
    } catch (e) {
        $("error").textContent = e.message;
    }
}

// ---------- Race between AIs ----------
const RACE_COLORS = ["#60a5fa", "#e879f9", "#fdba74", "#a3e635", "#67e8f9", "#fca5a5", "#c4b5fd", "#fde68a", "#5eead4", "#f9a8d4"];
const OUT_CAUSES = { road: "off the road", traffic: "hit the traffic", car: "crash between AIs", stall: "stopped", slow: "too slow" };

// The grid: the champions of the trainings (best validation on pole), the added brains, then
// cars of the current generation to fill it
function raceEntrants(count) {
    const brains = [];
    runs.forEach((run, i) => {
        const c = run.champion;
        if (!c || c.physics !== PHYSICS_VERSION) return;
        brains.push({ ...c, name: `${run === currentRun ? "Current training" : `Training ${i + 1}`} · val ${c.fitness}px · gen ${c.generation}`,
            color: run === currentRun ? "#4ade80" : run.color });
    });
    brains.push(...raceBrains);
    brains.sort((a, b) => (b.fitness || 0) - (a.fitness || 0));
    if (trainer && brains.length < count) {
        const genomes = trainer.genomes;
        for (let i = 0; brains.length < count && i < genomes.length; i++) {
            brains.push({ name: `Generation ${trainer.generation}, car ${i + 1}`, shape: trainer.shape, genome: genomes[i],
                rays: trainer.config.rays, driving: trainer.config.driving });
        }
    }
    const used = new Set(brains.map(b => b.color));
    const free = RACE_COLORS.filter(c => !used.has(c));
    return brains.slice(0, count).map((b, i) => ({ ...b, color: b.color || free[i % free.length] }));
}

function newRace() {
    let count, finish;
    try {
        count = Math.round(intField("raceCars", 2, 10));
        finish = Math.round(intField("raceFinish", 1000, 30000));
    } catch (e) {
        $("raceMessage").textContent = e.message;
        return;
    }
    const entrants = raceEntrants(count);
    if (entrants.length < 2) {
        $("raceMessage").textContent = "At least 2 brains are needed: start a training, or add exported brains.";
        return;
    }
    raceCount++;
    const seed = Number($("seed").value || 1) * 1000 + raceCount;
    grandPrix = new GrandPrix(seed, entrants, { difficulty: $("difficulty").value, finish, traffic: $("raceTraffic").checked });
    grandPrix.number = raceCount;
    followedRacer = null;
    pendingSteps = 0;
    $("raceMessage").textContent = entrants.length < count ? `Only ${entrants.length} brains available.` : "";
}

function openRace() {
    $("raceBar").hidden = false;
    $("ranking").hidden = false;
    $("stats").hidden = true;
    $("raceOpen").disabled = true;
    newRace();
    if (!grandPrix) closeRace();   // Not enough brains: the message stays in the training's error line
}

function closeRace() {
    if (!grandPrix && $("raceMessage").textContent) $("error").textContent = $("raceMessage").textContent;
    grandPrix = null;
    $("raceOver").hidden = true;
    $("raceBar").hidden = true;
    $("ranking").hidden = true;
    $("stats").hidden = false;
    $("raceOpen").disabled = false;
    pendingSteps = 0;
}

async function addRaceBrains(files) {
    const names = [];
    for (const file of files) {
        try {
            const data = JSON.parse(await file.text());
            readBrain(data);
            raceBrains.push({ name: file.name.replace(/\.json$/i, ""), shape: data.shape, genome: data.genome,
                rays: data.inputs.rays, driving: { ...DEFAULT_DRIVING, ...data.driving }, fitness: data.fitness || 0 });
            names.push(file.name);
        } catch (e) {
            $("raceMessage").textContent = `${file.name}: ${e.message}`;
            return;
        }
    }
    $("raceMessage").textContent = `Added: ${names.join(", ")}. They start in the next race.`;
}

const kmh = speed => Math.round(Math.abs(speed) * STEPS_PER_SECOND / PX_PER_METRE * 3.6);

function renderRace() {
    const ranking = grandPrix.ranking();
    ranking.forEach((car, i) => { car.rank = i + 1; });
    const followed = followedRacer || grandPrix.leader();
    if ($("draw").checked) {
        $("hiddenTrack").hidden = true;
        const limit = raceLimit();
        zoom = clampZoom(zoom, limit);
        drawTrack($("track"), grandPrix, followed, zoom, limit);
    } else {
        $("hiddenTrack").hidden = false;
    }
    const { rays } = followed.entrant;
    const memoryLabels = Array.from({ length: followed.memorySize }, (_, m) => `mem ${m + 1}`);
    drawNetwork($("network"), followed.network, networkLabels(rays, followed.memorySize), OUTPUTS.concat(memoryLabels));

    const over = $("raceOver");
    over.hidden = !grandPrix.done;
    if (grandPrix.done) {
        const winner = ranking[0];
        const text = winner.finishStep !== null
            ? `Race over · ${winner.entrant.name} wins in ${(winner.finishStep / STEPS_PER_SECOND).toFixed(1)} s · New race to start again`
            : "Race over · nobody reached the line · New race to start again";
        if (over.textContent !== text) over.textContent = text;
    }
    const time = (grandPrix.step / STEPS_PER_SECOND).toFixed(1);
    const head = grandPrix.done ? `Race ${grandPrix.number} finished in ${time} s` : `Race ${grandPrix.number} · ${time} s`;
    const rows = ranking.map(car => {
        const state = car.finishStep !== null ? `${(car.finishStep / STEPS_PER_SECOND).toFixed(1)} s`
            : car.alive ? `${Math.round(car.distance)} px · ${kmh(car.speed)} km/h`
            : `${OUT_CAUSES[car.deathCause] || "out"} at ${Math.round(car.bestD)} px`;
        const classes = ["car", car.alive || car.finishStep !== null ? "" : "out", car === followedRacer ? "followed" : ""].join(" ");
        return `<li class="${classes}" data-car="${grandPrix.cars.indexOf(car)}" title="Follow this car">
            <span class="pos">${car.rank}</span><span class="dot" style="background:${car.color}"></span>
            <span class="name">${car.entrant.name}</span><span class="state">${state}</span></li>`;
    }).join("");
    const html = `<li class="race-head">${head} · finish at ${grandPrix.finish} px${grandPrix.traffic.cars.length ? "" : " · no traffic"}</li>${rows}`;
    if ($("ranking").dataset.html !== html) {
        $("ranking").innerHTML = html;
        $("ranking").dataset.html = html;
    }
}

// ---------- Wiring ----------
$("settings").addEventListener("submit", event => {
    event.preventDefault();
    startTraining();
});
$("hidden").addEventListener("input", updatePreview);
$("rays").addEventListener("change", updatePreview);
$("memory").addEventListener("input", updatePreview);
$("method").addEventListener("change", showMethodFields);
for (const id of ["changesPerChild", "sigmaStart", "sigmaDecay", "sigmaMin"]) $(id).addEventListener("input", updatePreview);

// "?" buttons: show or hide the explanation they point to
document.querySelectorAll(".help-toggle").forEach(button => {
    button.addEventListener("click", event => {
        event.preventDefault(); // Inside a label: don't focus the field
        const help = $(button.getAttribute("aria-controls"));
        help.hidden = !help.hidden;
        button.setAttribute("aria-expanded", String(!help.hidden));
    });
});

document.querySelectorAll(".speeds button").forEach(button => {
    button.addEventListener("click", () => {
        speed = button.dataset.speed === "max" ? Infinity : Number(button.dataset.speed);
        document.querySelectorAll(".speeds button").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
        // At high speed, drawing the track is mostly wasted time
        $("draw").checked = speed <= 10;
    });
});
$("pause").addEventListener("click", () => {
    paused = !paused;
    $("pause").textContent = paused ? "Resume" : "Pause";
});
$("export").addEventListener("click", exportChampion);
$("raceOpen").addEventListener("click", openRace);
$("raceClose").addEventListener("click", closeRace);
$("raceNew").addEventListener("click", newRace);
$("raceImport").addEventListener("change", event => {
    if (event.target.files.length) addRaceBrains(Array.from(event.target.files));
    event.target.value = "";
});
// Click a car in the ranking to follow it, click it again to follow the leader
$("ranking").addEventListener("click", event => {
    const row = event.target.closest("[data-car]");
    if (!row || !grandPrix) return;
    const car = grandPrix.cars[Number(row.dataset.car)];
    followedRacer = followedRacer === car ? null : car;
});
$("import").addEventListener("change", event => {
    if (event.target.files[0]) importChampion(event.target.files[0]);
    event.target.value = "";
});
$("clearRuns").addEventListener("click", () => {
    runs = currentRun ? [currentRun] : [];
    saveRuns();
    refreshChart();
});
window.addEventListener("resize", refreshChart);

// Track difficulty: applies from the next race, without restarting the training
$("difficulty").addEventListener("change", () => {
    if (!trainer) return;
    trainer.config.difficulty = $("difficulty").value;
    if (currentRun.difficulties.at(-1) !== trainer.config.difficulty) {
        currentRun.difficulties.push(trainer.config.difficulty);
        updateRunLabel();
        saveRuns();
        refreshChart();
    }
});
setupZoom($("track"));
buildStats();

showMethodFields();
updatePreview();
startTraining();
requestAnimationFrame(frame);
