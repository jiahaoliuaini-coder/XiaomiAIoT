// main.js - Logic for Xiaomi AIoT Simulator

// Define the ecosystem devices
const ecosystem = [
    { id: 'dev-phone', name: 'Xiaomi 14 Ultra', type: 'Mobile', icon: 'fa-mobile-screen', active: true, powerDraw: 5, connectType: '5g', controls: {} },
    { id: 'dev-tv', name: 'Xiaomi TV Master 86" Mini LED', type: 'Entertainment', icon: 'fa-tv', active: false, powerDraw: 120, connectType: 'wi-fi', controls: { volume: 50 } },
    { id: 'dev-speaker', name: 'Xiaomi Sound Pro', type: 'Audio', icon: 'fa-speaker-deck', active: true, powerDraw: 5, connectType: 'bluetooth', controls: { volume: 30 } },
    { id: 'dev-bulb-li', name: 'Yeelight Pro Blue Sky (Living)', type: 'Lighting', icon: 'fa-lightbulb', active: false, powerDraw: 9, connectType: 'wi-fi', controls: { brightness: 80 } },
    { id: 'dev-bulb-be', name: 'Yeelight Pro Blue Sky (Bed)', type: 'Lighting', icon: 'fa-lightbulb', active: false, powerDraw: 9, connectType: 'wi-fi', controls: { brightness: 100 } },
    { id: 'dev-car', name: 'Xiaomi SU7 Ultra', type: 'Vehicle', icon: 'fa-car-side', active: false, powerDraw: 0, connectType: '5g', specialNode: 'car', controls: {} },
    { id: 'dev-watch', name: 'Xiaomi Watch 2 Pro', type: 'Wearable', icon: 'fa-clock', active: true, powerDraw: 0.2, connectType: 'bluetooth', controls: {} },
    { id: 'dev-purifier', name: 'Xiaomi Smart Air Purifier Elite', type: 'Appliance', icon: 'fa-fan', active: true, powerDraw: 30, connectType: 'wi-fi', controls: { speed: 50 } },
    { id: 'dev-laptop', name: 'Xiaomi Book Pro 16 OLED', type: 'Computing', icon: 'fa-laptop', active: false, powerDraw: 45, connectType: 'wi-fi', controls: {} },
    { id: 'dev-vacuum', name: 'Xiaomi Robot Vacuum X20+', type: 'Appliance', icon: 'fa-robot', active: false, powerDraw: 40, connectType: 'wi-fi', controls: { suction: 50 } },
    { id: 'dev-fridge', name: 'Mijia Cross Door Fridge 606L', type: 'Appliance', icon: 'fa-icicles', active: true, powerDraw: 80, connectType: 'wi-fi', controls: { temperature: 4 } },
    { id: 'dev-curtain', name: 'Xiaomi Smart Curtain Motor 1S', type: 'Home', icon: 'fa-person-through-window', active: false, powerDraw: 12, connectType: 'zigbee', controls: { openLevel: 100 } },
    { id: 'dev-ac', name: 'Mijia AC Natural Wind Pro', type: 'Appliance', icon: 'fa-snowflake', active: false, powerDraw: 1200, connectType: 'wi-fi', controls: { temp: 22, fanSpeed: 60 } },
    { id: 'dev-camera', name: 'Xiaomi Smart Camera C500 Pro', type: 'Security', icon: 'fa-video', active: true, powerDraw: 5, connectType: 'wi-fi', controls: {} },
    { id: 'dev-lock', name: 'Smart Door Lock M20 Pro', type: 'Security', icon: 'fa-lock', active: true, powerDraw: 1, connectType: 'bluetooth', controls: {} }
];

// References
const connectionLinesSVG = document.getElementById('connection-lines');
const ecosystemCanvas = document.getElementById('ecosystem-canvas');
const deviceListContainer = document.getElementById('device-list-container');
const hubNode = document.getElementById('node-hub');

// Metrics elements
const activeConnCount = document.getElementById('active-connections-count');
const powerDrawMetric = document.getElementById('power-draw');
const dataTrafficMetric = document.getElementById('data-traffic');

let simulationInterval;

// Node Drag State
let draggedNode = null;
let draggedNodeItem = null;
let dragOffset = { x: 0, y: 0 };
let isPhysicsActive = true;

function initSimulator() {
    renderEcosystemNodes();
    renderDeviceCards();
    updateMetrics();

    window.addEventListener('resize', updateLines);

    requestAnimationFrame(physicsLoop);
    simulationInterval = setInterval(simulateTraffic, 2000);
    addLog('Motor AIoT HyperOS iniciado. Ecosistema cargado.', 'action');
}

function renderEcosystemNodes() {
    const totalDevices = ecosystem.length;

    ecosystem.forEach((device, index) => {
        // Two-ring circular layout for more devices
        const isOuter = index % 2 === 0;
        const radius = isOuter ? 42 : 24;
        
        let angle;
        if (isOuter) {
            const outerDevices = Math.ceil(totalDevices / 2);
            const outerIndex = Math.floor(index / 2);
            angle = (outerIndex / outerDevices) * (2 * Math.PI) - Math.PI / 2;
        } else {
            const innerDevices = Math.floor(totalDevices / 2);
            const innerIndex = Math.floor(index / 2);
            angle = (innerIndex / innerDevices) * (2 * Math.PI) - Math.PI / 2 + (Math.PI / innerDevices);
        }

        const top = 50 + (Math.sin(angle) * radius); 
        const left = 50 + (Math.cos(angle) * radius);

        device.x = left;
        device.y = top;
        device.vx = 0;
        device.vy = 0;

        const nodeDiv = document.createElement('div');
        nodeDiv.className = `device-node ${device.active ? 'active' : ''} ${device.specialNode ? device.specialNode : ''}`;
        nodeDiv.id = `node-${device.id}`;
        nodeDiv.style.top = `${top}%`;
        nodeDiv.style.left = `${left}%`;

        nodeDiv.innerHTML = `
            <div class="node-pulse"></div>
            <div class="node-icon"><i class="fa-solid ${device.icon}"></i></div>
            <div class="node-label">${device.name}</div>
            <div class="node-status ${device.active ? 'active' : ''}">${device.active ? 'En línea' : 'Fuera de línea'}</div>
        `;

        // Click to toggle, mousedown to drag
        nodeDiv.addEventListener('click', (e) => {
            // Prevent toggle if it was a drag
            if (nodeDiv.getAttribute('data-dragged') === 'true') return;
            toggleDevice(device.id);
        });

        nodeDiv.addEventListener('mousedown', (e) => startDrag(e, nodeDiv));
        nodeDiv.addEventListener('touchstart', (e) => startDrag(e, nodeDiv), { passive: false });

        ecosystemCanvas.appendChild(nodeDiv);

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.id = `line-${device.id}`;
        line.setAttribute('class', `connection-line proto-${device.connectType} ${device.active ? 'active' : ''}`);
        connectionLinesSVG.appendChild(line);
    });
    
    // Force initial update of lines once nodes are placed
    setTimeout(updateLines, 50);
}

function renderDeviceCards() {
    deviceListContainer.innerHTML = '';

    ecosystem.forEach(device => {
        const card = document.createElement('div');
        card.className = `device-card ${device.active ? 'active' : ''}`;
        card.id = `card-${device.id}`;

        let controlsHTML = '';
        if (device.controls && Object.keys(device.controls).length > 0) {
            controlsHTML = '<div class="device-controls">';
            
            const createSlider = (label, key, unit = '%', min = 0, max = 100) => {
                const val = device.controls[key];
                const percent = ((val - min) / (max - min)) * 100;
                
                // Localized labels
                let displayLabel = label;
                if(label === 'Brightness') displayLabel = 'Brillo';
                if(label === 'Volume') displayLabel = 'Volumen';
                if(label === 'Fan Speed') displayLabel = 'Velocidad';
                if(label === 'Suction Power') displayLabel = 'Succión';
                if(label === 'Open Level') displayLabel = 'Apertura';
                if(label === 'AC Fan') displayLabel = 'Ventilador AC';
                if(label === 'Temperature') displayLabel = 'Temperatura';
                
                return `
                <div class="control-row">
                    <span>${displayLabel} <b id="val-${device.id}-${key}">${val}${unit}</b></span>
                    <div class="slider-container">
                        <div class="slider-track"></div>
                        <div class="slider-fill" id="fill-${device.id}-${key}" style="width: ${percent}%"></div>
                        <input type="range" min="${min}" max="${max}" value="${val}" 
                               ${!device.active ? 'disabled' : ''} 
                               oninput="updateDeviceControlBounded('${device.id}', '${key}', this.value, '${unit}', ${min}, ${max})">
                    </div>
                </div>`;
            };

            if ('brightness' in device.controls) controlsHTML += createSlider('Brightness', 'brightness');
            if ('volume' in device.controls) controlsHTML += createSlider('Volume', 'volume');
            if ('speed' in device.controls) controlsHTML += createSlider('Fan Speed', 'speed');
            if ('suction' in device.controls) controlsHTML += createSlider('Suction Power', 'suction');
            if ('openLevel' in device.controls) controlsHTML += createSlider('Open Level', 'openLevel');
            if ('fanSpeed' in device.controls) controlsHTML += createSlider('AC Fan', 'fanSpeed');
            if ('temperature' in device.controls) controlsHTML += createSlider('Temperature', 'temperature', '°C', -20, 10);
            if ('temp' in device.controls) controlsHTML += createSlider('Temperature', 'temp', '°C', 16, 30);
            
            controlsHTML += '</div>';
        }

        card.innerHTML = `
            <div class="device-card-header">
                <div class="device-card-info">
                    <div class="device-card-icon"><i class="fa-solid ${device.icon}"></i></div>
                    <div>
                        <div class="device-card-title">${device.name}</div>
                        <div class="device-card-type">${device.type} | ${device.connectType.toUpperCase()}</div>
                    </div>
                </div>
                <div class="toggle-switch ${device.active ? 'active' : ''}" onclick="toggleDevice('${device.id}')"></div>
            </div>
            ${controlsHTML}
        `;

        deviceListContainer.appendChild(card);
    });
}

function physicsLoop() {
    if (!isPhysicsActive) return;

    ecosystem.forEach(node => {
        if (node === draggedNodeItem) return; 

        let dx = 50 - node.x;
        let dy = 50 - node.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        
        let targetRadius = 38; 
        let force = (dist - targetRadius) * 0.005; 
        node.vx += (dx / dist) * force;
        node.vy += (dy / dist) * force;

        if (dist < 28) {
            let repel = (28 - dist) * 0.12;
            node.vx -= (dx / dist) * repel;
            node.vy -= (dy / dist) * repel;
        }

        ecosystem.forEach(other => {
            if (node === other) return;
            let ox = other.x - node.x;
            let oy = other.y - node.y;
            let odist = Math.sqrt(ox*ox + oy*oy);
            let minDist = 28; 
            if (odist < minDist && odist > 0.01) {
                let repel = (minDist - odist) * 0.1;
                node.vx -= (ox / odist) * repel;
                node.vy -= (oy / odist) * repel;
            }
        });

        node.vx *= 0.60;
        node.vy *= 0.60;

        node.x += node.vx;
        node.y += node.vy;

        if (node.x < 10) node.x += (10 - node.x) * 0.2;
        if (node.x > 90) node.x -= (node.x - 90) * 0.2;
        if (node.y < 10) node.y += (10 - node.y) * 0.2;
        if (node.y > 90) node.y -= (node.y - 90) * 0.2;
    });

    ecosystem.forEach(device => {
        const el = document.getElementById(`node-${device.id}`);
        if (el && device !== draggedNodeItem) {
            let dx = 50 - device.x;
            let dy = 50 - device.y;
            let distToCenter = Math.sqrt(dx*dx + dy*dy);
            
            let scale = 1.0;

            el.style.left = `${device.x}%`;
            el.style.top = `${device.y}%`;
            el.style.transform = `translate(-50%, -50%) scale(${scale})`;
            el.style.zIndex = Math.round(100 - distToCenter);
        }
    });

    updateLines();
    requestAnimationFrame(physicsLoop);
}

// Interactivity: Drag Nodes
function startDrag(e, node) {
    if (e.target.closest('.toggle-switch')) return; // Ignore if toggling from somewhere else (unlikely on node)
    node.setAttribute('data-dragged', 'false');
    draggedNode = node;
    
    const id = node.id.replace('node-', '');
    draggedNodeItem = ecosystem.find(d => d.id === id);

    let clientX = e.clientX || e.touches[0].clientX;
    let clientY = e.clientY || e.touches[0].clientY;

    const rect = node.getBoundingClientRect();
    const canvasRect = ecosystemCanvas.getBoundingClientRect();

    dragOffset.x = clientX - rect.left - rect.width / 2;
    dragOffset.y = clientY - rect.top - rect.height / 2;
    
    // Prevent default to avoid selection issues
    if (e.type === 'touchstart') e.preventDefault();
}

function handleDrag(e) {
    if (!draggedNode) return;
    draggedNode.setAttribute('data-dragged', 'true');

    let clientX = e.clientX;
    let clientY = e.clientY;

    if (e.type === 'touchmove') {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
        e.preventDefault();
    }

    const canvasRect = ecosystemCanvas.getBoundingClientRect();
    
    let newX = clientX - canvasRect.left - dragOffset.x;
    let newY = clientY - canvasRect.top - dragOffset.y;

    // Convert to percentages
    const percentageX = (newX / canvasRect.width) * 100;
    const percentageY = (newY / canvasRect.height) * 100;

    // Boundaries
    const clampedX = Math.max(5, Math.min(95, percentageX));
    const clampedY = Math.max(5, Math.min(95, percentageY));

    draggedNodeItem.x = clampedX;
    draggedNodeItem.y = clampedY;
    draggedNodeItem.vx = 0;
    draggedNodeItem.vy = 0;

    draggedNode.style.left = `${clampedX}%`;
    draggedNode.style.top = `${clampedY}%`;
    draggedNode.style.transform = `translate(-50%, -50%) scale(1.15)`;
    draggedNode.style.zIndex = 200;

    updateLines();
}

function stopDrag() {
    if (draggedNode) {
        draggedNode.style.transform = `translate(-50%, -50%) scale(1)`;
        draggedNode.style.zIndex = '';
        setTimeout(() => {
            if (draggedNode) draggedNode.removeAttribute('data-dragged');
            draggedNode = null;
            draggedNodeItem = null;
        }, 50); // Small delay to allow click handler to read state
    }
}

function updateLines() {
    const hubRect = hubNode.getBoundingClientRect();
    const canvasRect = ecosystemCanvas.getBoundingClientRect();

    const hubX = hubRect.left + hubRect.width / 2 - canvasRect.left;
    const hubY = hubRect.top + hubRect.height / 2 - canvasRect.top;

    ecosystem.forEach(device => {
        const node = document.getElementById(`node-${device.id}`);
        const line = document.getElementById(`line-${device.id}`);

        if (node && line) {
            const nodeRect = node.getBoundingClientRect();
            const nodeX = nodeRect.left + nodeRect.width / 2 - canvasRect.left;
            const nodeY = nodeRect.top + nodeRect.height / 2 - canvasRect.top;

            line.setAttribute('x1', hubX);
            line.setAttribute('y1', hubY);
            line.setAttribute('x2', nodeX);
            line.setAttribute('y2', nodeY);
        }
    });
}

function toggleDevice(id) {
    const deviceIndex = ecosystem.findIndex(d => d.id === id);
    if (deviceIndex === -1) return;

    dev.active = !dev.active;
    addLog(`${dev.name} está ${dev.active ? 'En línea' : 'Fuera de línea'}`, dev.active ? 'info' : 'offline');
    updateSingleDeviceUI(dev);
    updateMetrics();
}

function updateDeviceControl(id, key, value) {
    updateDeviceControlBounded(id, key, value, '%', 0, 100);
}

function updateDeviceControlBounded(id, key, value, unit, min, max) {
    const device = ecosystem.find(d => d.id === id);
    if (device && device.controls) {
        device.controls[key] = value;
        const fill = document.getElementById(`fill-${id}-${key}`);
        const text = document.getElementById(`val-${id}-${key}`);
        if(fill) fill.style.width = `${((value - min) / (max - min)) * 100}%`;
        if(text) text.innerText = `${value}${unit}`;
        
        clearTimeout(device._logTimeout);
        device._logTimeout = setTimeout(() => {
            addLog(`Establecer ${device.name} ${key} a ${value}${unit}`, 'action');
            
            // Micro-animation for the device node icon on the canvas
            const nodeIcon = document.querySelector(`#node-${id} .node-icon`);
            if (nodeIcon) {
                nodeIcon.style.transform = 'scale(1.15)';
                setTimeout(() => {
                    nodeIcon.style.transform = '';
                }, 300);
            }
        }, 800);
    }
}

function updateSingleDeviceUI(device) {
    const isActive = device.active;
    const id = device.id;

    // Node updates
    const node = document.getElementById(`node-${id}`);
    const line = document.getElementById(`line-${id}`);
    const statusText = node.querySelector('.node-status');

    if (isActive) {
        node.classList.add('active');
        line.classList.add('active');
        statusText.classList.add('active');
        statusText.innerText = 'En línea';
    } else {
        node.classList.remove('active');
        line.classList.remove('active');
        statusText.classList.remove('active');
        statusText.innerText = 'Fuera de línea';
    }

    // Card updates
    const card = document.getElementById(`card-${id}`);
    if (card) {
        if (isActive) {
            card.classList.add('active');
            card.querySelector('.toggle-switch').classList.add('active');
            card.querySelectorAll('input[type=range]').forEach(input => input.disabled = false);
        } else {
            card.classList.remove('active');
            card.querySelector('.toggle-switch').classList.remove('active');
            card.querySelectorAll('input[type=range]').forEach(input => input.disabled = true);
        }
    }
}

function updateMetrics() {
    const activeDevices = ecosystem.filter(d => d.active);
    activeConnCount.innerText = activeDevices.length + 1;

    const totalPower = activeDevices.reduce((sum, d) => sum + d.powerDraw, 0);
    powerDrawMetric.innerText = totalPower.toFixed(1);

    simulateTraffic();
}

function simulateTraffic() {
    const activeDevices = ecosystem.filter(d => d.active);
    let baseKbps = activeDevices.length * 250;
    const fluctuation = Math.floor(Math.random() * 300) - 100;
    let currentTraffic = baseKbps + fluctuation;

    if (currentTraffic < 10) currentTraffic = 10;
    dataTrafficMetric.innerText = currentTraffic.toLocaleString();
}

// Global Scenes Integrations
function triggerSceneUpdate(stateUpdates, logMessage = '') {
    let impacts = 0;
    ecosystem.forEach((device) => {
        if (device.id in stateUpdates) {
            if (device.active !== stateUpdates[device.id]) impacts++;
            device.active = stateUpdates[device.id];
            updateSingleDeviceUI(device);
        }
    });
    
    if (impacts > 0 && logMessage) {
        setTimeout(() => {
            addLog(logMessage.replace('{impacts}', impacts), 'info');
        }, 600);
    }
    updateMetrics();
}

let isRoutineActive = false;

function triggerRoutine(routineName) {
    if (isRoutineActive) return;
    isRoutineActive = true;
    
    document.querySelectorAll('.scene-btn').forEach(btn => btn.classList.remove('active-scene'));
    const routineBtn = document.getElementById(`scene-${routineName}`);
    if (routineBtn) {
        routineBtn.classList.add('active-scene');
        routineBtn.style.transform = 'scale(0.9)';
        setTimeout(() => { routineBtn.style.transform = ''; }, 200);
    }

    if (routineName === 'daily') {
        addLog('🌅 Iniciando Rutina Automatizada Diaria', 'action');
        
        const sequence = [
            { time: 0, desc: '07:00 - Despertar', trigger: () => {
                showRoutineBanner('07:00 Despertar y preparar el hogar', 'fa-sun');
                triggerSceneUpdate({ 'dev-curtain': true, 'dev-ac': false, 'dev-speaker': true, 'dev-bulb-be': true, 'dev-tv': false, 'dev-vacuum': false, 'dev-car': false });
                updateDeviceControlBounded('dev-curtain', 'openLevel', 100, '%', 0, 100);
            }},
            { time: 3500, desc: '09:00 - Salida al trabajo', trigger: () => {
                showRoutineBanner('09:00 Salida, asegurando el perímetro', 'fa-person-walking-arrow-right');
                triggerSceneUpdate({ 'dev-bulb-li': false, 'dev-bulb-be': false, 'dev-purifier': false, 'dev-car': true, 'dev-vacuum': true, 'dev-curtain': false });
            }},
            { time: 7000, desc: '18:00 - Llegada a casa', trigger: () => {
                showRoutineBanner('18:00 Regreso a casa, bienvenido', 'fa-house-chimney');
                triggerSceneUpdate({ 'dev-car': false, 'dev-vacuum': false, 'dev-ac': true, 'dev-purifier': true, 'dev-bulb-li': true, 'dev-tv': true, 'dev-curtain': true, 'dev-laptop': true });
            }},
            { time: 10500, desc: '23:00 - Sueño Automático', trigger: () => {
                showRoutineBanner('23:00 Modo dormir, ahorro de energía', 'fa-moon');
                triggerSceneUpdate({ 'dev-tv': false, 'dev-bulb-li': false, 'dev-bulb-be': false, 'dev-speaker': false, 'dev-ac': true, 'dev-curtain': false, 'dev-purifier': true, 'dev-laptop': false });
                updateDeviceControlBounded('dev-curtain', 'openLevel', 0, '%', 0, 100);
                setTimeout(() => { 
                    isRoutineActive = false; 
                    addLog('🌙 Rutina Diaria Completada', 'action');
                    hideRoutineBanner();
                    if (routineBtn) routineBtn.classList.remove('active-scene');
                }, 2500);
            }}
        ];

        sequence.forEach(step => {
            setTimeout(() => {
                addLog(`⏳ Auto: ${step.desc}`, 'action');
                step.trigger();
                // Visual routine indicator ping
                if (routineBtn) {
                    routineBtn.style.transform = 'scale(0.95)';
                    setTimeout(() => { routineBtn.style.transform = ''; }, 200);
                }
            }, step.time);
        });
    }
}

function triggerScene(sceneName) {
    if (isRoutineActive) return; // Block manual overrides during automated routine
    
    // Visual push effect
    document.querySelectorAll('.scene-btn').forEach(btn => btn.classList.remove('active-scene'));
    const activeBtn = document.getElementById(`scene-${sceneName}`);
    activeBtn.classList.add('active-scene');
    
    // Add pop animation
    activeBtn.style.transform = 'scale(0.9)';
    setTimeout(() => { activeBtn.style.transform = ''; }, 200);

    let stateUpdates = {};
    let friendlyName = "";

    switch (sceneName) {
        case 'home':
            friendlyName = "Llegar a casa";
            stateUpdates = { 'dev-tv': false, 'dev-bulb-li': true, 'dev-bulb-be': true, 'dev-purifier': true, 'dev-car': false, 'dev-curtain': true, 'dev-ac': true, 'dev-laptop': true };
            break;
        case 'away':
            friendlyName = "Salir de casa";
            stateUpdates = { 'dev-tv': false, 'dev-bulb-li': false, 'dev-bulb-be': false, 'dev-car': true, 'dev-purifier': false, 'dev-laptop': false, 'dev-vacuum': true, 'dev-curtain': false, 'dev-ac': false };
            break;
        case 'sleep':
            friendlyName = "Modo Dormir";
            stateUpdates = { 'dev-tv': false, 'dev-bulb-li': false, 'dev-bulb-be': false, 'dev-laptop': false, 'dev-car': false, 'dev-curtain': false, 'dev-ac': true, 'dev-speaker': false };
            break;
        case 'cinema':
            friendlyName = "Modo Cine";
            stateUpdates = { 'dev-tv': true, 'dev-bulb-li': false, 'dev-bulb-be': false, 'dev-speaker': true, 'dev-curtain': false, 'dev-ac': true };
            break;
        case 'focus':
            friendlyName = "Modo Concentración";
            stateUpdates = { 'dev-tv': false, 'dev-bulb-li': true, 'dev-bulb-be': false, 'dev-speaker': false, 'dev-laptop': true, 'dev-purifier': true, 'dev-ac': true, 'dev-vacuum': false };
            break;
    }

    addLog(`Escena activada: ${friendlyName}`, 'action');
    triggerSceneUpdate(stateUpdates, `Hub HyperOS sincronizado con {impacts} nodos`);
}

function addLog(message, type = 'info') {
    const logContainer = document.getElementById('activity-log');
    if (!logContainer) return;
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    
    const logEl = document.createElement('div');
    logEl.className = `log-entry log-${type}`;
    logEl.innerHTML = `<span class="log-time">${timeStr}</span><span class="log-message">${message}</span>`;
    
    logContainer.prepend(logEl);
    if(logContainer.children.length > 30) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

// Banner and Custom Routine Logic
function showRoutineBanner(text, iconClass) {
    const banner = document.getElementById('routine-banner');
    const textEl = document.getElementById('routine-situation-text');
    const iconEl = banner.querySelector('.routine-banner-icon i');
    
    if (textEl) textEl.innerText = text;
    if (iconClass && iconEl) iconEl.className = `fa-solid ${iconClass}`;
    
    if (banner) banner.classList.add('visible');
}

function hideRoutineBanner() {
    const banner = document.getElementById('routine-banner');
    if (banner) banner.classList.remove('visible');
}

let customSteps = [];

function openRoutineBuilder() {
    const modal = document.getElementById('routine-modal');
    modal.style.display = 'flex';
    setTimeout(() => { modal.classList.add('open'); }, 10);
    
    const container = document.getElementById('custom-steps-container');
    container.innerHTML = '';
    customSteps = [];
    addCustomStep(); // Force first step
}

function closeRoutineBuilder() {
    const modal = document.getElementById('routine-modal');
    modal.classList.remove('open');
    setTimeout(() => { modal.style.display = 'none'; }, 300);
}

function addCustomStep() {
    const stepMarkup = document.createElement('div');
    stepMarkup.className = 'routine-step';
    const stepIndex = customSteps.length;
    
    let pillsHTML = ecosystem.map(dev => 
        `<span class="device-pill" onclick="this.classList.toggle('selected')" data-id="${dev.id}">${dev.name}</span>`
    ).join('');

    stepMarkup.innerHTML = `
        <div class="step-header">
            <div class="step-num">${stepIndex + 1}</div>
            <input type="text" class="premium-input step-name-input" placeholder="Nombre de esta situación (ej. Llegar a casa)">
        </div>
        <div class="pill-selector">
            ${pillsHTML}
        </div>
    `;
    
    document.getElementById('custom-steps-container').appendChild(stepMarkup);
    customSteps.push(stepMarkup);
}

function runCustomRoutine() {
    closeRoutineBuilder();
    if (isRoutineActive) return;
    isRoutineActive = true;
    
    addLog('🛠️ Starting Custom Routine', 'action');
    const stepsDOM = document.querySelectorAll('.routine-step');
    let delay = 0;
    
    stepsDOM.forEach((stepDOM, index) => {
        const name = stepDOM.querySelector('.step-name-input').value || `Phase ${index + 1}`;
        const selectedPills = stepDOM.querySelectorAll('.device-pill.selected');
        
        let activeDevicesMap = {};
        // Turn off unselected, turn on selected
        ecosystem.forEach(d => activeDevicesMap[d.id] = false);
        selectedPills.forEach(pill => {
            activeDevicesMap[pill.getAttribute('data-id')] = true;
        });

        setTimeout(() => {
            showRoutineBanner(name, 'fa-bolt');
            addLog(`⚙️ Fase personalizada: ${name}`, 'action');
            triggerSceneUpdate(activeDevicesMap);
        }, delay);
        
        delay += 3500;
    });

    setTimeout(() => {
        hideRoutineBanner();
        isRoutineActive = false;
        addLog('🏁 Rutina personalizada completada', 'action');
    }, delay);
}

// --- Xiaoai Virtual Assistant Logic ---
let isXiaoaiOpen = false;
let userName = "";

function toggleXiaoai() {
    const panel = document.getElementById('xiaoai-panel');
    isXiaoaiOpen = !isXiaoaiOpen;
    if (isXiaoaiOpen) {
        panel.classList.add('open');
        setTimeout(() => document.getElementById('xiaoai-input').focus(), 300);
    } else {
        panel.classList.remove('open');
    }
}

function handleXiaoaiInput(e) {
    if (e.key === 'Enter') {
        sendXiaoaiMessage();
    }
}

function sendXiaoaiMessage() {
    const inputEl = document.getElementById('xiaoai-input');
    const text = inputEl.value.trim();
    if (!text) return;

    // Add user message to UI
    addXiaoaiBubble(text, 'user');
    inputEl.value = '';

    // Show typing indicator
    const typingId = showXiaoaiTyping();

    setTimeout(() => {
        removeXiaoaiTyping(typingId);
        const response = processXiaoaiCommand(text.toLowerCase(), text);
        addXiaoaiBubble(response, 'bot');
    }, 1800 + Math.random() * 1000); // Slightly longer delay for "realism"
}

function addXiaoaiBubble(text, sender) {
    const chat = document.getElementById('xiaoai-chat');
    const msgDiv = document.createElement('div');
    msgDiv.className = `xiaoai-message ${sender}`;
    msgDiv.innerHTML = `<div class="msg-bubble">${text}</div>`;
    chat.appendChild(msgDiv);
    // Smooth scroll to bottom
    chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
}

function showXiaoaiTyping() {
    const chat = document.getElementById('xiaoai-chat');
    const id = 'typing-' + Date.now();
    const msgDiv = document.createElement('div');
    msgDiv.className = `xiaoai-message bot`;
    msgDiv.id = id;
    msgDiv.innerHTML = `
        <div class="msg-bubble">
            <div class="typing-indicator"><span></span><span></span><span></span></div>
        </div>
    `;
    chat.appendChild(msgDiv);
    chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
    return id;
}

function removeXiaoaiTyping(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function detectLanguage(cmd) {
    const enWords = ["on", "off", "turn", "is", "how", "what", "open", "close", "sleep", "cinema", "home", "away", "focus", "hello", "hi", "thanks", "who", "all", "the", "my", "your", "system", "help", "device", "routine", "mode", "car", "smart", "xiaomi", "ecosystem", "speak", "language", "languages"];
    const esWords = ["enciende", "apaga", "luz", "coche", "modo", "gracias", "hola", "que", "qué", "como", "cómo", "todo", "el", "la", "los", "las", "mi", "tu", "sistema", "ayuda", "dispositivo", "rutina", "auto", "ecosistema", "es", "del", "hablas", "idioma", "idiomas"];
    const zhWords = ["开", "关", "灯", "你", "好", "谢", "系统", "帮", "车", "我", "叫", "是", "模式", "生态", "小爱", "同学", "人车家", "打开", "关闭", "什么", "怎么", "创建", "场景", "状态", "说", "语言", "几种"];

    const words = cmd.toLowerCase().split(/\W+/);
    let enScore = 0;
    let esScore = 0;
    let zhScore = 0;

    words.forEach(word => {
        if (word && enWords.includes(word)) enScore++;
        if (word && esWords.includes(word)) esScore++;
    });

    // For Chinese, check includes since words aren't space-separated
    zhWords.forEach(w => { if (cmd.includes(w)) zhScore += 2; });

    if (zhScore > enScore && zhScore > esScore) return "zh";
    if (enScore > esScore && enScore > zhScore) return "en";
    if (esScore > enScore && esScore > zhScore) return "es";
    
    // Fallback logic
    if (enScore === 0 && esScore === 0 && zhScore === 0) return "other";
    return esScore >= enScore ? "es" : "en";
}

function processXiaoaiCommand(cmd, originalText = "") {
    let lang = detectLanguage(cmd);
    const isOther = lang === 'other';
    const unsupportedDisclaimer = "I noticed you are speaking in another language. Currently, I only support English, Spanish, and Chinese.\n\n";
    
    if (isOther) lang = 'en'; // Default to English for logic but keep flag for disclaimer

    const logMsg = {
        en: `Xiao AI query: "${cmd}"`,
        es: `Consulta Xiao AI: "${cmd}"`,
        zh: `小爱同学查询: "${cmd}"`
    };
    addLog(logMsg[lang] || logMsg['en'], 'info');

    // Personalization logic
    const extractName = (prefixStr) => {
        if (!originalText) return null;
        const lowerOriginal = originalText.toLowerCase();
        const idx = lowerOriginal.indexOf(prefixStr);
        if (idx !== -1) {
            let namePart = originalText.substring(idx + prefixStr.length).trim();
            namePart = namePart.replace(/[.!?]/g, '');
            if (namePart) {
                return namePart.split(' ')[0]; // Take the first word
            }
        }
        return null;
    };

    let newName = extractName("mi nombre es ") || extractName("me llamo ") || extractName("soy ") || 
                  extractName("my name is ") || extractName("i am ") || extractName("call me ") ||
                  extractName("我叫") || extractName("我是");
    
    if (newName && !cmd.includes("como") && !cmd.includes("cómo") && !cmd.includes("cuales") && !cmd.includes("quien") && !cmd.includes("quién") && !cmd.includes("谁") && !cmd.includes("怎么")) {
        newName = newName.charAt(0).toUpperCase() + newName.slice(1);
        userName = newName;
        let greet = {
            en: `Nice to meet you, ${userName}! I'm Xiao AI. How can I assist you with your HyperOS ecosystem today?`,
            es: `¡Encantado de conocerte, ${userName}! Soy Xiao AI. ¿En qué te puedo ayudar hoy con tu ecosistema HyperOS?`,
            zh: `很高兴认识你, ${userName}！我是小爱。今天我能为您的小米澎湃OS (HyperOS) 生态系统提供什么帮助？`
        };
        return (isOther ? unsupportedDisclaimer : "") + (greet[lang] || greet['en']);
    }

    const ACKS = {
        en: ["Sure!", "Got it.", "Right away.", "Of course.", "Done."],
        es: ["¡Claro!", "Entendido.", "De inmediato.", "Por supuesto.", "Hecho."],
        zh: ["好的", "没问题", "这就办", "当然", "完成了"]
    };
    
    function getAck() { 
        const list = ACKS[lang] || ACKS['en'];
        let ack = list[Math.floor(Math.random() * list.length)];
        if (userName && Math.random() > 0.5) {
            ack = ack.slice(0, -1) + `, ${userName}` + ack.slice(-1);
        }
        return (isOther ? unsupportedDisclaimer : "") + ack + " ";
    }

    // Devices keywords
    const isLuz = cmd.includes("luz") || cmd.includes("luces") || cmd.includes("light") || cmd.includes("foco") || cmd.includes("灯");
    const isCoche = cmd.includes("coche") || cmd.includes("auto") || cmd.includes("su7") || cmd.includes("vehículo") || cmd.includes("car") || cmd.includes("vehicle") || cmd.includes("车");
    const isPurificador = cmd.includes("purificador") || cmd.includes("purifier") || cmd.includes("净化器");
    const isTv = cmd.includes("tele") || cmd.includes("tv") || cmd.includes("televisión") || cmd.includes("television") || cmd.includes("pantalla") || cmd.includes("电视");
    const isCortina = cmd.includes("cortina") || cmd.includes("persiana") || cmd.includes("curtain") || cmd.includes("blind") || cmd.includes("窗帘");
    const isAltavoz = cmd.includes("altavoz") || cmd.includes("bocina") || cmd.includes("speaker") || cmd.includes("música") || cmd.includes("audio") || cmd.includes("music") || cmd.includes("sonido") || cmd.includes("音箱") || cmd.includes("音乐");
    const isAc = cmd.includes("aire") || cmd.includes("ac ") || cmd.includes("clima") || cmd.includes("acondicionado") || cmd.includes("fan ") || cmd.includes("ventilador") || cmd.includes("空调");
    const isAspiradora = cmd.includes("aspiradora") || cmd.includes("robot") || cmd.includes("vacuum") || cmd.includes("limpiador") || cmd.includes("扫地机器人") || cmd.includes("吸尘器");
    const isNevera = cmd.includes("nevera") || cmd.includes("refrigerador") || cmd.includes("fridge") || cmd.includes("refrigerator") || cmd.includes("冰箱");
    const isCamara = cmd.includes("cámara") || cmd.includes("camara") || cmd.includes("camera") || cmd.includes("seguridad") || cmd.includes("security") || cmd.includes("vigilancia") || cmd.includes("摄像头");
    const isCerradura = cmd.includes("cerradura") || cmd.includes("puerta") || cmd.includes("lock") || cmd.includes("door") || cmd.includes("门锁");
    const isLaptop = cmd.includes("computadora") || cmd.includes("laptop") || cmd.includes("pc") || cmd.includes("mac") || cmd.includes("电脑") || cmd.includes("笔记本");
    const isReloj = cmd.includes("reloj") || cmd.includes("watch") || cmd.includes("smartwatch") || cmd.includes("手表");
    const isMovil = cmd.includes("teléfono") || cmd.includes("telefono") || cmd.includes("móvil") || cmd.includes("movil") || cmd.includes("celular") || cmd.includes("phone") || cmd.includes("手机");
    
    // Action keywords
    const isEnciende = cmd.includes("enciende") || cmd.includes("prende") || cmd.includes("activa") || cmd.includes("abrir") || cmd.includes("abre") || cmd.includes("pon") || cmd.includes("turn on") || cmd.includes("switch on") || cmd.includes("open") || cmd.includes("start") || cmd.includes("开") || cmd.includes("打开");
    const isApaga = cmd.includes("apaga") || cmd.includes("desactiva") || cmd.includes("cerrar") || cmd.includes("cierra") || cmd.includes("quita") || cmd.includes("turn off") || cmd.includes("switch off") || cmd.includes("close") || cmd.includes("stop") || cmd.includes("关") || cmd.includes("关闭");

    const isCreateRoutine = cmd.includes("crea una rutina") || cmd.includes("nueva rutina") || cmd.includes("create a routine") || cmd.includes("make a routine") || cmd.includes("crear rutina") || cmd.includes("creame una rutina");
    
    if (isCreateRoutine) {
        let stateObj = {};
        let targetsOn = [];
        let targetsOff = [];
        let foundAny = false;

        let turnOnIdx = Math.max(cmd.indexOf("enciend"), cmd.indexOf("prend"), cmd.indexOf("activ"), cmd.indexOf("turn on"), cmd.indexOf("open"));
        let turnOffIdx = Math.max(cmd.indexOf("apag"), cmd.indexOf("desactiv"), cmd.indexOf("turn off"), cmd.indexOf("close"));
        
        ecosystem.forEach(d => {
            let dnames = [d.name.toLowerCase()];
            if(d.id.includes('bulb')) dnames.push("luz", "luces", "light");
            if(d.id.includes('tv')) dnames.push("tele", "tv", "televisión", "television", "pantalla");
            if(d.id.includes('curtain')) dnames.push("cortina", "persiana", "curtain", "blind");
            if(d.id.includes('purifier')) dnames.push("purificador", "aire", "purifier", "air");
            if(d.id.includes('car')) dnames.push("coche", "auto", "car", "vehículo", "vehicle", "su7");
            if(d.id.includes('speaker')) dnames.push("altavoz", "música", "speaker", "music", "audio", "bocina", "sonido");
            if(d.id.includes('ac')) dnames.push("clima", "ac", "acondicionado", "aire acondicionado");

            let matched = false;
            let matchIdx = -1;
            for(let name of dnames) {
                let idx = cmd.indexOf(name);
                if(idx !== -1) {
                    matched = true;
                    matchIdx = idx;
                    break;
                }
            }

            if(matched) {
                foundAny = true;
                let distOn = turnOnIdx !== -1 && turnOnIdx < matchIdx ? matchIdx - turnOnIdx : 9999;
                let distOff = turnOffIdx !== -1 && turnOffIdx < matchIdx ? matchIdx - turnOffIdx : 9999;
                
                // Default to ON if neither keyword directly precedes, but if off is smaller distance, turn off
                if(distOff < distOn) {
                    stateObj[d.id] = false;
                    targetsOff.push(d.name);
                } else {
                    stateObj[d.id] = true;
                    targetsOn.push(d.name);
                }
            }
        });

        if (foundAny) {
            showRoutineBanner(lang === 'zh' ? "AI 生成场景已激活" : (lang === 'en' ? "AI Generated Routine Active" : "Rutina Generada Activa"), 'fa-wand-magic-sparkles');
            triggerSceneUpdate(stateObj, lang === 'zh' ? `小爱执行了语音生成场景` : (lang === 'en' ? `Xiao AI executed voice-generated routine` : `Xiao AI ejecutó rutina generada por voz`));
            setTimeout(() => hideRoutineBanner(), 5000);
            
            if (lang === 'zh') return (isOther ? unsupportedDisclaimer : "") + `完成了！我已经执行了您的自定义场景。开启：${targetsOn.length ? targetsOn.join(", ") : "无"}。关闭：${targetsOff.length ? targetsOff.join(", ") : "无"}。`;
            return (isOther ? unsupportedDisclaimer : "") + (lang === 'en' 
                ? `Done! I've executed your custom routine. ON: ${targetsOn.length ? targetsOn.join(", ") : "None"}. OFF: ${targetsOff.length ? targetsOff.join(", ") : "None"}.`
                : `¡Entendido! Acabo de ejecutar tu nueva rutina. Encendidos: ${targetsOn.length ? targetsOn.join(", ") : "Ninguno"}. Apagados: ${targetsOff.length ? targetsOff.join(", ") : "Ninguno"}.`);
        } else {
            openRoutineBuilder();
            if (lang === 'zh') return (isOther ? unsupportedDisclaimer : "") + "我没听清具体的设备，但我已经打开了场景编辑器，您可以手动创建。";
            return (isOther ? unsupportedDisclaimer : "") + (lang === 'en' 
                ? "I didn't catch specific devices, but I've opened the Routine Builder so you can create it manually."
                : "No logré captar dispositivos específicos, pero he abierto el Creador de Rutinas para que la armes a tu gusto.");
        }
    }

    // Scenarios & Scenes
    if (cmd.includes("modo cine") || cmd.includes("película") || cmd.includes("cine") || cmd.includes("cinema") || cmd.includes("movie") || cmd.includes("电影") || cmd.includes("影院")) {
        triggerScene('cinema');
        let msg = {
            en: "Cinema Mode activated. Main lights are off and entertainment is ready. Enjoy!",
            es: "He activado el Modo Cine. Las luces principales se han apagado y el sistema de entretenimiento está listo. ¡Disfruta!",
            zh: "电影模式已激活。主灯已关，娱乐系统已就绪。请享受！"
        };
        return (isOther ? unsupportedDisclaimer : "") + getAck() + (msg[lang] || msg['en']);
    }
    if (cmd.includes("modo dormir") || cmd.includes("buenas noches") || cmd.includes("dormir") || cmd.includes("sleep") || cmd.includes("good night") || cmd.includes("睡觉") || cmd.includes("晚安")) {
        triggerScene('sleep');
        let msg = {
            en: "Good night. I've turned off screens, closed curtains, and set AC to sleep mode.",
            es: "Buenas noches. He apagado las pantallas, cerrado las cortinas y ajustado el aire acondicionado a una temperatura cómoda para dormir.",
            zh: "晚安。我已经关闭了屏幕和窗帘，并将空调设为睡眠模式。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("llegue a casa") || cmd.includes("estoy en casa") || cmd.includes("llegué") || cmd.includes("llegue") || cmd.includes("home") || cmd.includes("arrive") || cmd.includes("回家") || cmd.includes("到家")) {
        triggerScene('home');
        let msg = {
            en: "Welcome home! I've set the perfect environment for you. Lights and purifier are running.",
            es: "¡Bienvenido a casa! He configurado el ambiente perfecto para ti. Las luces y el purificador ya están en marcha.",
            zh: "欢迎回家！我已经为您准备好了舒适的环境。灯光和净化器已经开启。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("me voy") || cmd.includes("salir") || cmd.includes("fuera") || cmd.includes("adiós") || cmd.includes("leave") || cmd.includes("away") || cmd.includes("goodbye") || cmd.includes("bye") || cmd.includes("离家") || cmd.includes("出门") || cmd.includes("再见")) {
        triggerScene('away');
        let msg = {
            en: "Activating Away Mode. Securing doors and starting cleaning systems. Have a great day.",
            es: "Procedo a activar el Modo Fuera de casa. Asegurando puertas y activando los sistemas de limpieza. Que tengas un excelente día.",
            zh: "正在激活离家模式。正在锁定门窗并启动清洁系统。祝您度过愉快的一天。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("rutina diaria") || cmd.includes("rutina automática") || cmd.includes("daily routine") || cmd.includes("auto routine") || cmd.includes("日常") || cmd.includes("自动任务")) {
        triggerRoutine('daily');
        let msg = {
            en: "I've started your daily routine. Relax while I handle the ecosystem.",
            es: "He iniciado tu rutina diaria. Relájate mientras me encargo de todo el ecosistema.",
            zh: "我已经开始了您的日常任务。请放心休息，我会处理好生态系统。"
        };
        return (isOther ? unsupportedDisclaimer : "") + getAck() + (msg[lang] || msg['en']);
    }
    if (cmd.includes("modo concentracion") || cmd.includes("modo concentración") || cmd.includes("estudiar") || cmd.includes("trabajar") || cmd.includes("focus") || cmd.includes("study") || cmd.includes("work") || cmd.includes("专注") || cmd.includes("学习") || cmd.includes("工作")) {
        triggerScene('focus');
        let msg = {
            en: "Focus Mode activated. Distractions are silenced and lighting is optimized for your workflow.",
            es: "Modo Concentración activado. He silenciado las distracciones y optimizado la iluminación para que puedas enfocarte.",
            zh: "专注模式已激活。噪音已被屏蔽，灯光已调整为最适合工作的状态。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("hola") || cmd.includes("buenos días") || cmd.includes("buenas tardes") || cmd.includes("hello") || cmd.includes("hi") || cmd.includes("good morning") || cmd.includes("你好") || cmd.includes("早安")) {
        let msg = {
            en: `Hello${userName ? ' ' + userName : ''}! I am Xiao AI. How can I assist you with your devices today?`,
            es: `¡Hola${userName ? ', ' + userName : ''}! Soy Xiao AI. ¿En qué te puedo asesorar hoy con tus dispositivos?`,
            zh: `你好${userName ? ' ' + userName : ''}！我是小爱同学。今天我可以为您的小米澎湃OS (HyperOS) 生态系统提供什么帮助？`
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("gracias") || cmd.includes("thanks") || cmd.includes("thank you") || cmd.includes("谢谢")) {
        let msg = {
            en: "You're welcome! I'm always here to help.",
            es: "¡Para eso estoy! Siempre a tu disposición.",
            zh: "不客气！我很乐意为您提供帮助。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("quién eres") || cmd.includes("que eres") || cmd.includes("qué eres") || cmd.includes("who are you") || cmd.includes("what are you") || cmd.includes("你是谁")) {
        let msg = {
            en: "I am Xiao AI, Xiaomi's intelligent assistant. My goal is to make your interaction with the Human x Car x Home ecosystem seamless and natural.",
            es: "Soy Xiao AI, el asistente inteligente de Xiaomi. Mi objetivo es hacer que la interacción con tu ecosistema Human x Car x Home sea fluida y natural.",
            zh: "我是小爱同学，小米的智能语音助手。我的目标是让您与'人车家全生态'的互动更加无缝和自然。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("chiste") || cmd.includes("broma") || cmd.includes("joke") || cmd.includes("笑话")) {
        let msg = {
            en: "Hmm... Why do Xiaomi devices never get lost? Because they are always connected to the Hub! ...Okay, I might need to work on my humor.",
            es: "Hmm... ¿Por qué los dispositivos Xiaomi nunca se pierden? ¡Porque siempre están conectados al Hub! ...Vale, igual necesito mejorar mi sentido del humor.",
            zh: "嗯... 为什么小米设备永远不会迷路？因为它们总是连接着Hub！...好吧，看来我还需要在幽默感上多下点功夫。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }

    // Language Support Query
    if (cmd.includes("cuántos idiomas") || cmd.includes("cuantos idiomas") || cmd.includes("how many languages") || cmd.includes("hablas") || cmd.includes("speak") || cmd.includes("几种语言") || cmd.includes("多少种语言")) {
        let msg = {
            en: "I can currently speak three languages: English, Spanish, and Chinese. You can talk to me in any of them, and I'll adapt!",
            es: "Actualmente puedo hablar tres idiomas: inglés, español y chino. ¡Puedes hablarme en cualquiera de ellos y me adaptaré!",
            zh: "我目前会说三种语言：英语、西班牙语和中文。您可以任选一种与我交流，我会自动为您适配！"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    
    // State Queries
    if ((cmd.includes("estado") || cmd.includes("cómo está") || cmd.includes("nivel") || cmd.includes("batería") || cmd.includes("status") || cmd.includes("battery") || cmd.includes("电量") || cmd.includes("状态")) && isCoche) {
        let msg = {
            en: "I've checked the Xiaomi SU7 Ultra. It's connected via 5G. Battery is at 85%, giving you an estimated range of 610 km. All thermal systems are optimal.",
            es: "He revisado el Xiaomi SU7 Ultra. Está en línea vía 5G. La batería está al 85%, dándote una autonomía aproximada de 610 km. Todos sus sistemas térmicos están óptimos.",
            zh: "我已经检查了小米 SU7 Ultra。它已通过 5G 连接。电量剩余 85%，预计行驶里程为 610 公里。所有热管理系统运行良好。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("estado") || cmd.includes("consumo") || cmd.includes("red") || cmd.includes("estadisticas") || cmd.includes("estadísticas") || cmd.includes("resumen") || cmd.includes("status") || cmd.includes("summary") || cmd.includes("statistics") || cmd.includes("reporte") || cmd.includes("报表") || cmd.includes("数据")) {
        const activeConns = document.getElementById('active-connections-count').innerText;
        const pDraw = document.getElementById('power-draw').innerText;
        const dTraffic = document.getElementById('data-traffic').innerText;
        let msg = {
            en: `Here is a detailed general report of your HyperOS ecosystem: We currently have ${activeConns} devices actively linked. The total energy consumption at this moment is ${pDraw} W, continuously optimized by our smart resource management. Regarding the network, data traffic is flowing seamlessly at a stable speed of ${dTraffic} Kbps across all enabled protocols. The entire system is operating under optimal conditions.`,
            es: `Aquí tienes un reporte general detallado de tu ecosistema HyperOS: Actualmente contamos con ${activeConns} dispositivos vinculados de manera activa. El consumo energético total en este momento es de ${pDraw} W, optimizado constantemente gracias a nuestra gestión inteligente de recursos. En cuanto a la red, el tráfico de datos fluye sin interrupciones a una velocidad estable de ${dTraffic} Kbps a través de los múltiples protocolos habilitados. Todo el sistema está operando en condiciones óptimas.`,
            zh: `这是您小米澎湃OS生态系统的详细报告：目前有 ${activeConns} 个设备已激活连接。当前总能耗为 ${pDraw} W，我们的智能资源管理正在持续进行优化。网络方面，数据量在所有启用协议下以 ${dTraffic} Kbps 的稳定速度顺畅流动。整个系统运行状态良好。`
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }

    // System, Educational & General Help Queries
    if (cmd.includes("qué dispositivos") || cmd.includes("que dispositivos") || cmd.includes("aparatos") || cmd.includes("what devices") || cmd.includes("which devices") || cmd.includes("tengo conectados") || cmd.includes("qué aparatos") || cmd.includes("什么设备") || cmd.includes("哪些设备")) {
        let msg = {
            en: "Your ecosystem currently consists of 15 fully integrated intelligent nodes. This includes your personal devices (Xiaomi 14 Ultra, Watch 2 Pro, Book Pro 16), your Xiaomi SU7 Ultra electric vehicle, and a wide array of home appliances like the TV Master 86\", Sound Pro speaker, smart bulbs, air purifier, robot vacuum, cross door fridge, curtain motor, AC Natural Wind Pro, C500 Pro camera, and the M20 Pro smart lock. You can control any of them naturally!",
            es: "Tu ecosistema consta actualmente de 15 nodos inteligentes totalmente integrados. Esto abarca tus dispositivos personales (Xiaomi 14 Ultra, Watch 2 Pro, Book Pro 16), tu vehículo eléctrico Xiaomi SU7 Ultra, y los aparatos del hogar: TV Master 86\", altavoz Sound Pro, luces inteligentes, purificador, robot aspirador, nevera de 4 puertas, motor de cortinas, aire acondicionado Natural Wind Pro, cámara C500 Pro y cerradura inteligente M20 Pro. ¡Puedes controlarlos como quieras!",
            zh: "您的生态系统目前由 15 个完全集成的智能节点组成。这包括您的个人设备（小米 14 Ultra、手表 2 Pro、笔记本 Pro 16）、您的小米 SU7 Ultra 电动车，以及各种家用电器，如 86 英寸电视大师、Sound Pro 音箱、智能灯泡、空气净化器、扫地机器人、十字门冰箱、窗帘电机、空调、摄像头和智能门锁。您可以自然地控制其中的任何一个！"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }

    if (cmd.includes("qué rutinas") || cmd.includes("que rutinas") || cmd.includes("escenas") || cmd.includes("what routines") || cmd.includes("what scenes") || cmd.includes("which scenes") || cmd.includes("场景") || cmd.includes("任务")) {
        let msg = {
            en: `We have several predefined interactive scenes like 'Home mode', 'Away mode', 'Sleep mode', 'Cinema mode', or 'Focus time'. You can also run the 'Daily Routine' sequence. \n\n**Pro-tip**: You can create your own routine right now by saying something like: *"Xiao AI, create a routine with the car and the lights"*. Try it!`,
            es: `Contamos con varias escenas predefinidas como 'Modo en casa', 'Modo fuera', 'Modo dormir', 'Modo cine' o 'Modo concentración'. También puedes pedir la 'Rutina diaria'. \n\n**Tip**: ¡Puedes crear tu propia rutina ahora mismo! Solo dime: *"Xiao AI, crea una rutina con el coche y las luces"*. ¿Quieres probar?`,
            zh: `我们有几个预设的互动场景，如“回家模式”、“离家模式”、“睡眠模式”、“电影模式”或“专注模式”。您还可以运行“日常任务”序列。\n\n**小贴士**：您现在就可以说：“小爱，创建一个包含车和灯的场景”，来创建您自己的个性化场景。试试看吧！`
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }

    if (cmd.includes("ayuda") || cmd.includes("qué puedes hacer") || cmd.includes("que puedes hacer") || cmd.includes("help") || cmd.includes("what can you do") || cmd.includes("explica") || cmd.includes("explain") || cmd.includes("帮助")) {
        let msg = {
            en: `I can monitor and control the entire HyperOS ecosystem! \n- **Devices**: "Turn on the lights", "Close the curtains".\n- **Scenes**: "Cinema mode", "Focus time".\n- **Custom routines**: Just say "Create a routine with..." and name any devices.\n- **System stats**: "Status summary".\n\nTry saying "How do I create a routine?" for more details!`,
            es: `¡Puedo ayudarte a monitorear y controlar todo el ecosistema HyperOS en tiempo real! \n- **Dispositivos**: "Enciende las luces", "Abre las cortinas".\n- **Escenas**: "Modo cine", "Modo concentración".\n- **Rutinas personalizadas**: Solo di "Crea una rutina con..." y nombra los dispositivos.\n- **Estado**: "Resumen de estado".\n\n¡Prueba a decir "¿Cómo creo una rutina?" para más detalles!`,
            zh: `我可以帮您监控和控制整个小米澎湃OS (HyperOS) 生态系统！\n- **设备控制**：“开灯”，“关上窗帘”。\n- **场景模式**：“电影模式”，“专注模式”。\n- **自定义任务**：只需说“创建一个包含...的场景”。\n- **系统统计**：“查看状态摘要”。\n\n试着说“如何创建场景？”了解更多细节！`
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    
    if (cmd.includes("ayuda con rutinas") || cmd.includes("como crear una rutina") || cmd.includes("cómo crear una rutina") || cmd.includes("ayudame a crear") || cmd.includes("ayúdame a crear") || cmd.includes("how to create a routine") || cmd.includes("routine help") || cmd.includes("怎么创建场景")) {
        let msg = {
            en: `Creating a routine is very simple, ${userName ? userName : 'my friend'}. You have two ways:\n1. **By Voice**: Say *"Xiao AI, create a routine with [Device 1] and [Device 2]"*. I will automatically link them for you.\n2. **Manual**: If you say *"Create a routine"* without specific devices, I'll open the visual builder so you can customize it phase by phase.\nWhich method would you like to try?`,
            es: `Crear una rutina es muy sencillo${userName ? ', ' + userName : ''}. Tienes dos formas:\n1. **Por Voz**: Di *"Xiao AI, crea una rutina con [Dispositivo 1] y [Dispositivo 2]"*. Yo me encargaré de vincularlos automáticamente.\n2. **Manual**: Si dices *"Crea una rutina"* sin dispositivos específicos, abriré el creador visual para que la personalices fase a fase.\n¿Qué método prefieres probar?`,
            zh: `创建场景非常简单${userName ? '，' + userName : ''}。您有两种方式：\n1. **语音控制**：说“小爱，创建一个包含[设备1]和[设备2]的场景”。我会为您自动连接。\n2. **手动创建**：如果您只说“创建场景”，我会打开可视化编辑器，方便您分步定制。\n您想尝试哪种方法？`
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    
    if (cmd.includes("qué es esto") || cmd.includes("que es esto") || cmd.includes("what is this") || cmd.includes("这是什么") || cmd.includes("这是干什么的") ||
        cmd.includes("qué es este sistema") || cmd.includes("que es este sistema") || cmd.includes("what is this system") || cmd.includes("de qué va esto") || cmd.includes("what is this all about") || cmd.includes("de que se trata") || cmd.includes("explicame este sistema") || cmd.includes("explícame este sistema") || cmd.includes("aiot") || cmd.includes("visión") || cmd.includes("misión") || cmd.includes("vision") || cmd.includes("mission") || cmd.includes("是什么系统")) {
        let msg = {
            en: `The HyperOS AIoT Simulator${userName ? ', ' + userName : ''} is a state-of-the-art interactive environment designed to showcase Xiaomi's 'Human x Car x Home' vision. At its core, it demonstrates how HyperOS acts as a unified digital brain, coordinating personal devices (Human), electric mobility like the SU7 (Car), and smart home appliances (Home) into a single, seamless ecosystem. \n\nYou can interact with 15 intelligent nodes orbiting a central Hub, each using specific protocols (Wi-Fi, Bluetooth, Zigbee, 5G). The system calculates real-time physics, energy consumption, and network traffic, giving you a transparent look at how a proactive and automated smart lifestyle operates. Essentially, it's the future of connectivity, simplified and visualized for you.`,
            es: `El Simulador AIoT de HyperOS${userName ? ', ' + userName : ''} es un entorno interactivo de vanguardia diseñado para mostrar la visión 'Human x Car x Home' de Xiaomi. Básicamente, demuestra cómo HyperOS actúa como un cerebro digital unificado, coordinando dispositivos personales (Human), movilidad eléctrica como el SU7 (Car) y electrodomésticos (Home) en un único ecosistema sin fisuras. \n\nEn esta interfaz, puedes interactuar con 15 nodos inteligentes que orbitan un Hub central mediante protocolos específicos (Wi-Fi, Bluetooth, Zigbee, 5G). El sistema calcula en tiempo real físicas de movimiento, consumo energético y tráfico de red, ofreciéndote una visión transparente de cómo funciona un estilo de vida inteligente proactivo y automatizado. En esencia, es el futuro de la conectividad, simplificado y visualizado para ti.`,
            zh: `小米澎湃OS (HyperOS) AIoT 模拟器${userName ? '，' + userName : ''}是一个尖端的交互式环境，旨在展示小米 “人车家全生态” 的愿景。它的核心是演示澎湃OS如何作为一个统一的数字大脑，将个人设备 (Human)、智能出行 (Car) 和智能家居 (Home) 协调成一个单一、无缝的生态系统。\n\n您可以与围绕中央中心运行的 15 个智能节点进行交互，每个节点都使用特定的协议（Wi-Fi、蓝牙、Zigbee、5G）。系统实时计算物理运动、能耗和网络流量，让您直观地了解主动、自动化的智能生活方式是如何运作的。从本质上讲，这就是未来的连接方式，为您进行了简化和可视化。`
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    
    if (cmd.includes("qué es hyperos") || cmd.includes("que es hyperos") || cmd.includes("hyper os") || cmd.includes("sistema operativo") || cmd.includes("what is hyperos") || cmd.includes("operating system") || cmd.includes("澎湃OS")) {
        let msg = {
            en: "HyperOS is Xiaomi's next-generation unified operating system. It is designed around the 'Human x Car x Home' architecture, with the primary goal of connecting personal devices (watches, phones), smart vehicles (like the SU7), and home appliances into a seamless, centralized information flow. It works proactively and intelligently, continuously optimizing hardware performance while transparently managing cross-device communication and smart routines for you.",
            es: "HyperOS es el sistema operativo unificado de nueva generación de Xiaomi. Está estructurado bajo la arquitectura 'Human x Car x Home', con el propósito fundamental de interconectar tus dispositivos personales (móviles, relojes), vehículos inteligentes (como el Xiaomi SU7) y los aparatos de tu hogar en un flujo de información centralizado y sin fisuras. Trabaja de manera proactiva e inteligente, optimizando constantemente el rendimiento del hardware, gestionando la comunicación entre distintos ecosistemas de forma invisible y facilitando la creación de rutinas automatizadas.",
            zh: "小米澎湃OS (HyperOS) 是小米推出的新一代统一操作系统。它围绕“人车家全生态”架构设计，核心目标是将个人设备（手表、手机）、智能出行（如 SU7）和智能家居无缝连接成一个中心化的信息流。它能够主动且智能地工作，不断优化硬件性能，同时为您透明地管理跨设备通信和智能场景任务。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("cómo funciona") || cmd.includes("como funciona") || cmd.includes("qué hace este simulador") || cmd.includes("qué es este simulador") || cmd.includes("how does this work") || cmd.includes("what is this simulator") || cmd.includes("funciona el sistema") || cmd.includes("how system works") || cmd.includes("sobre el sistema") || cmd.includes("about the system") || cmd === "sistema" || cmd === "system" || cmd === "funciona" || cmd.includes("怎么运行")) {
        let msg = {
            en: "This simulator allows you to visualize and interact in real-time with Xiaomi's smart device ecosystem powered by HyperOS. Space-wise, you have a central Hub around which various interactive nodes and devices dynamically orbit. By issuing voice commands, turning nodes on or off, or activating automated scenes, the system instantly recalculates metrics like global power consumption, node activity, and simulated network bandwidth. Every simulated connection is mapped with a specific color matching its communication protocol (Wi-Fi, Bluetooth, Zigbee, or 5G) allowing you to clearly see how the 'Human x Car x Home' ecosystem communicates underneath.",
            es: "Este entorno te permite interactuar en tiempo real con el avanzado ecosistema de dispositivos inteligentes de Xiaomi impulsado por HyperOS. En la interfaz gráfica observarás un Hub central alrededor del cual orbitan de manera dinámica múltiples nodos interactivos. Al enviar comandos de voz, modificar el estado de dispositivos o ejecutar escenas automatizadas, el motor calcula instantáneamente métricas clave como el gasto energético en vatios, las conexiones concurrentes activas y el ancho de banda simulado. Además, cada enlace virtual se traza con un color específico basado en su protocolo (Wi-Fi, Bluetooth, Zigbee o 5G), permitiéndote entender de forma clara cómo se comunican las distintas partes del concepto 'Human x Car x Home'.",
            zh: "该模拟器允许您通过小米澎湃OS与各种智能设备生态进行实时互动。在视觉上，您可以看到一个中心 Hub，各种交互式节点和设备在周围动态旋转。通过发出语音指令、开关设备或激活自动化场景，系统会立即重新计算全局能效、节点状态和模拟网络带宽等数据。每个模拟连接都根据其通信协议（Wi-Fi、蓝牙、Zigbee 或 5G）标有特定颜色，让您清楚地了解“人车家全生态”底层是如何通信的。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if ((cmd.includes("human") && cmd.includes("car") && cmd.includes("home")) || cmd.includes("ecosistema xiaomi") || cmd.includes("xiaomi ecosystem") || cmd.includes("ecosistema") || cmd.includes("人车家")) {
        let msg = {
            en: "The 'Human x Car x Home' collaborative concept represents the future of smart spaces. It envisions a state where your wearables and smartphones (Human), your advanced mobility solutions (Car, like the SU7), and your entire domestic automation array (Home) synchronize natively. As Xiao AI, my role is to act as the unified brain behind this vision, orchestrating cross-device synergies so you never have to manually adjust your environment as you move between your life spaces.",
            es: "El concepto colaborativo 'Human x Car x Home' representa el futuro de los espacios conectados. Plantea un escenario donde tus dispositivos personales (Human), tus soluciones avanzadas de movilidad (Car, como el SU7) y todo tu entorno domótico (Home) se sincronizan de manera nativa sin intervención. Como tu asistente virtual Xiao AI, mi función es ser el cerebro unificado detrás de esta visión, orquestando las sinergias entre todas las plataformas y garantizando que tus rutinas digitales fluyan sin esfuerzo en tu día a día.",
            zh: "“人车家全生态”概念代表了连接空间的未来。它设想了这样一种状态：您的穿戴设备和手机（Human）、您的先进出行方案（Car，如 SU7）以及您整个智能家居阵列（Home）都能原生同步。作为小爱同学，我的角色是这一愿景背后的统一大脑，协调跨设备协同效应，让您在不同生活空间切换时，无需手动调整环境。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("protocolos") || cmd.includes("qué conexiones") || cmd.includes("como se conectan") || cmd.includes("redes usan") || cmd.includes("protocols") || cmd.includes("connections") || cmd.includes("conexiones") || cmd.includes("协议")) {
        let msg = {
            en: "The HyperOS infrastructure relies on an adaptive, multi-layer networking approach to prioritize efficiency and speed: for heavy media and appliances we use high-bandwidth Wi-Fi; for continuous low-power personal sensors we deploy Bluetooth; for smart home automation grids we trust the reliable Zigbee mesh; and for real-time remote car telemetry we leverage ultra-low latency 5G connections. The system intelligently switches between these tunnels based on payload priority and connection stability.",
            es: "La infraestructura subyacente de HyperOS se apoya en un modelo de redes adaptativo, priorizando siempre eficiencia y velocidad: para multimedia y electrodomésticos empleamos Wi-Fi de gran ancho de banda; para sensores personales de bajo consumo usamos Bluetooth; para la malla domótica del hogar confiamos en la estabilidad de Zigbee; y para la telemetría vehicular aprovechamos la velocidad y baja latencia del 5G. El sistema alterna inteligentemente entre estos túneles dependiendo de la prioridad de los datos.",
            zh: "小米澎湃OS (HyperOS) 的基础设施依赖于自适应的多层网络架构，优先考虑效率和速度：对于重型媒体和电器，我们使用高带宽 Wi-Fi；对于持续的低功耗个人传感器，我们部署蓝牙；对于智能家居自动化网格，我们信任可靠的 Zigbee 组网；对于实时的远程汽车遥测，我们利用超低延迟的 5G 连接。系统会根据负载优先级和连接稳定性，在这些通道之间智能切换。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("zigbee") || cmd.includes("bluetooth") || cmd.includes("wi-fi") || cmd.includes("wifi") || cmd.includes("5g")) {
        let msg = {
            en: "By checking the interface, you'll notice each network protocol features a unique color signature bridging nodes to the central Hub. A blue connection denotes high-speed Wi-Fi, green indicates 5G telematics, soft purple represents efficient Bluetooth linking, and orange maps out the local Zigbee mesh network. This color-coding allows you to instantly diagnose how HyperOS allocates its communication resources.",
            es: "Si observas la interfaz de flujo, notarás que cada protocolo de red ostenta un color distintivo que enlaza cada nodo con el Hub central. Una conexión azul representa Wi-Fi de alta capacidad, verde vibrante indica transmisiones telemáticas 5G, un tono púrpura mapea conexiones Bluetooth de eficiencia energética, y el naranja evidencia la red de malla local Zigbee. Esta codificación visual te permite diagnosticar cómo HyperOS distribuye sus recursos de comunicación.",
            zh: "通过查看界面，您会注意到每个网络协议都有独特的颜色标记，将节点桥接到中心 Hub。蓝色连接代表高速 Wi-Fi，绿色表示 5G 电信，淡紫色代表高效的蓝牙连接，橙色则映射出本地 Zigbee 组网。这种颜色编码让您能立即判断澎湃OS是如何分配其通信资源的。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }
    if (cmd.includes("física") || cmd.includes("nodos flotan") || cmd.includes("por qué se mueven") || cmd.includes("porque se mueven") || cmd.includes("physics") || cmd.includes("float") || cmd.includes("move") || cmd.includes("animación") || cmd.includes("animation") || cmd.includes("物理")) {
        let msg = {
            en: "The dynamic interface you see employs an active 'spring-electric' physics simulation logic, mimicking microgravity. Devices constantly calculate an artificial repulsive radius to avoid clumping together, while simultaneously maintaining a gravitational attraction pulling them toward the central HyperOS computation Hub. This fluid mathematical interplay visually simulates the digital proximity and orbiting relationship inherent to interconnected ecosystems.",
            es: "La interfaz dinámica que ves utiliza un motor avanzado de simulación física, imitando un entorno de microgravedad. Cada dispositivo periférico calcula en bucle un radio repulsivo para evitar apelotonamientos, a la vez que mantiene una atracción que los hala hacia el Hub central de HyperOS. Este sutil juego matemático en tiempo real visualiza de forma elegante la gravedad, proximidad digital y las órbitas invisibles del ecosistema.",
            zh: "您看到的动态界面采用了一种主动的“弹簧-粒子”物理仿真逻辑，模拟了微重力环境。设备不断计算排斥半径以避免堆叠，同时保持引力吸引，将它们拉向中央澎湃OS计算中心。这种流动的数学交互直观地模拟了互联生态系统中固有的数字接近度和轨道关系。"
        };
        return (isOther ? unsupportedDisclaimer : "") + (msg[lang] || msg['en']);
    }

    if (isEnciende || isApaga) {
        let targets = [];
        let stateObj = {};
        let targetState = isEnciende;

        if (cmd.includes("todo") || cmd.includes("all") || cmd.includes("everything") || cmd.includes("全部") || cmd.includes("所有")) {
            ecosystem.forEach(d => { if (d.id !== 'dev-hub') stateObj[d.id] = targetState; });
            let logSys = {
                en: `Xiao AI synced {impacts} devices (All)`,
                es: `Xiao AI ha sincronizado {impacts} dispositivos (Todos)`,
                zh: `小爱同学切换了 {impacts} 个设备 (全部)`
            };
            triggerSceneUpdate(stateObj, logSys[lang] || logSys['en']);
            
            let msg = {
                en: targetState ? "I have turned on all devices within my reach." : "I have turned off all devices to save energy.",
                es: targetState ? "He encendido todos los dispositivos que están a mi alcance." : "He apagado todos los dispositivos para ahorrar energía.",
                zh: targetState ? "我已经开启了所有可操作的设备。" : "我已经关闭了所有设备以节省能源。"
            };
            return (isOther ? unsupportedDisclaimer : "") + getAck() + (msg[lang] || msg['en']);
        }

        if (isLuz) {
            stateObj['dev-bulb-li'] = targetState;
            stateObj['dev-bulb-be'] = targetState;
            targets.push(lang === 'zh' ? "灯" : (lang === 'en' ? "the lights" : "las luces"));
        }
        if (isTv) {
            stateObj['dev-tv'] = targetState;
            targets.push(lang === 'zh' ? "电视" : (lang === 'en' ? "the TV" : "la televisión"));
        }
        if (isCortina) {
            stateObj['dev-curtain'] = targetState;
            if(targetState) {
                updateDeviceControlBounded('dev-curtain', 'openLevel', 100, '%', 0, 100);
                targets.push(lang === 'zh' ? "窗帘已拉开" : (lang === 'en' ? "opened the curtains" : "abierto las cortinas"));
            } else {
                updateDeviceControlBounded('dev-curtain', 'openLevel', 0, '%', 0, 100);
                targets.push(lang === 'zh' ? "窗帘已拉上" : (lang === 'en' ? "closed the curtains" : "cerrado las cortinas"));
            }
        }
        if (isPurificador) {
            stateObj['dev-purifier'] = targetState;
            targets.push(lang === 'zh' ? "空气净化器" : (lang === 'en' ? "the air purifier" : "el purificador de aire"));
        }
        if (isAltavoz) {
            stateObj['dev-speaker'] = targetState;
            targets.push(lang === 'zh' ? "音箱" : (lang === 'en' ? "the speaker" : "el altavoz"));
        }
        if (isAc) {
            stateObj['dev-ac'] = targetState;
            targets.push(lang === 'zh' ? "空调" : (lang === 'en' ? "the AC" : "el aire acondicionado"));
        }
        if (isAspiradora) {
            stateObj['dev-vacuum'] = targetState;
            targets.push(lang === 'zh' ? "扫地机器人" : (lang === 'en' ? "the vacuum" : "la aspiradora"));
        }
        if (isNevera) {
            stateObj['dev-fridge'] = targetState;
            targets.push(lang === 'zh' ? "冰箱" : (lang === 'en' ? "the fridge" : "la nevera"));
        }
        if (isCamara) {
            stateObj['dev-camera'] = targetState;
            targets.push(lang === 'zh' ? "摄像头" : (lang === 'en' ? "the security camera" : "la cámara de seguridad"));
        }
        if (isCerradura) {
            stateObj['dev-lock'] = targetState;
            targets.push(lang === 'zh' ? "智能门锁" : (lang === 'en' ? "the smart lock" : "la cerradura inteligente"));
        }
        if (isLaptop) {
            stateObj['dev-laptop'] = targetState;
            targets.push(lang === 'zh' ? "电脑" : (lang === 'en' ? "the laptop" : "la computadora"));
        }
        if (isReloj) {
            stateObj['dev-watch'] = targetState;
            targets.push(lang === 'zh' ? "智能手表" : (lang === 'en' ? "the watch" : "el reloj inteligente"));
        }
        if (isMovil) {
            stateObj['dev-phone'] = targetState;
            targets.push(lang === 'zh' ? "手机" : (lang === 'en' ? "the phone" : "el móvil"));
        }
        if (isCoche && !isCortina) {
            stateObj['dev-car'] = targetState;
            targets.push(targetState 
                ? (lang === 'en' ? "car telemetry and climate" : "la telemetría y climatización del coche") 
                : (lang === 'en' ? "car systems" : "los sistemas del coche"));
        }
        
        if (Object.keys(stateObj).length > 0) {
            const logTpl = {
                en: `Xiao AI synced affected nodes (${targets.join(", ")})`,
                es: `Xiao AI ha sincronizado los nodos afectados (${targets.join(", ")})`,
                zh: `小爱同学已同步相关节点 (${targets.join(", ")})`
            };
            triggerSceneUpdate(stateObj, logTpl[lang] || logTpl['en']);

            if (isCortina && !isLuz && !isTv && !isPurificador) {
               let curMsg = {
                   en: `I have ${targets.join(" and ")}.`,
                   es: `He ${targets.join(" y ")}.`,
                   zh: `我已经${targets.join("和")}。`
               };
               return getAck() + (curMsg[lang] || curMsg['en']);
            }

            let msg = {
                en: `I have ${targetState ? 'turned on' : 'turned off'} ${targets.join(" and ")}.`,
                es: `He ${targetState ? 'encendido' : 'apagado'} ${targets.join(" y ")}.`,
                zh: `我已经${targetState ? '开启' : '关闭'}了${targets.join("和")}。`
            };
            return getAck() + (msg[lang] || msg['en']);
        }
    }

    // Default Fallback
    const fallbacks = {
        en: "I'm sorry, I didn't quite catch that. If you're looking for help, you can ask me to control devices (like 'Turn on the TV'), run scenes ('Sleep mode'), or ask me general questions like 'How does the system work?' or 'What is HyperOS?' for a complete overview.",
        es: "Lo siento, no entendí del todo tu petición. Si necesitas asistencia, puedes pedirme que controle dispositivos (como 'Enciende la tele'), que ejecute rutinas ('Modo cine'), o hacerme preguntas generales como '¿Cómo funciona el ecosistema?' o '¿Qué es HyperOS?' para recibir una explicación más desarrollada.",
        zh: "抱歉，我没有听清您的要求。如果您需要帮助，可以让我控制设备（如“开灯”）、运行场景（如“睡眠模式”），或者问我一些通用问题，如“系统是如何运行的？”或“什么是澎湃OS？”以获取完整概览。"
    };
    return (isOther ? unsupportedDisclaimer : "") + (fallbacks[lang] || fallbacks['en']);
}

window.onload = initSimulator;
