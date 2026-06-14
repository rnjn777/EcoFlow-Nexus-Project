/* =========================================
   VERADIS — Offline AI Urban Ecology Assistant
   Pure keyword NLU, zero API keys, 100% local.
   ========================================= */

// --- Zone Metadata ---
const ZONE_DATA = {
    zone_0: { name: "Dwarka Sector 10 Park", area: 1.67, score: 50, priority: "Low", co2: 2004, trees: 1670, cooling: 1.3, residents: 41750 },
    zone_1: { name: "Rohini Japanese Park", area: 1.10, score: 60, priority: "Medium", co2: 1320, trees: 1100, cooling: 0.9, residents: 27500 },
    zone_2: { name: "Sanjay Van South", area: 2.50, score: 85, priority: "High", co2: 3000, trees: 2500, cooling: 2.0, residents: 62500 },
    zone_3: { name: "Hauz Khas Lake Extension", area: 1.85, score: 78, priority: "High", co2: 2220, trees: 1850, cooling: 1.5, residents: 46250 },
    zone_4: { name: "Lodhi Garden Zone", area: 1.20, score: 72, priority: "Medium", co2: 1440, trees: 1200, cooling: 1.0, residents: 30000 },
    zone_5: { name: "Okhla Bird Sanctuary", area: 3.10, score: 92, priority: "High", co2: 3720, trees: 3100, cooling: 2.5, residents: 77500 },
    zone_6: { name: "Yamuna Biodiversity Park", area: 4.50, score: 88, priority: "High", co2: 5400, trees: 4500, cooling: 3.6, residents: 112500 },
    zone_7: { name: "Nehru Park Chanakyapuri", area: 0.80, score: 65, priority: "Medium", co2: 960, trees: 800, cooling: 0.6, residents: 20000 },
    zone_8: { name: "Deer Park Safdarjung", area: 0.95, score: 68, priority: "Medium", co2: 1140, trees: 950, cooling: 0.8, residents: 23750 },
    zone_9: { name: "Buddha Jayanti Park", area: 1.40, score: 74, priority: "Medium", co2: 1680, trees: 1400, cooling: 1.1, residents: 35000 },
    zone_10: { name: "Indraprastha Park", area: 2.00, score: 80, priority: "High", co2: 2400, trees: 2000, cooling: 1.6, residents: 50000 },
    zone_11: { name: "Millennium Park", area: 0.60, score: 55, priority: "Low", co2: 720, trees: 600, cooling: 0.5, residents: 15000 },
    zone_12: { name: "Swarn Jayanti Park", area: 1.15, score: 62, priority: "Medium", co2: 1380, trees: 1150, cooling: 0.9, residents: 28750 },
    zone_13: { name: "District Park Janakpuri", area: 1.30, score: 66, priority: "Medium", co2: 1560, trees: 1300, cooling: 1.0, residents: 32500 },
    zone_14: { name: "Talkatora Garden", area: 0.45, score: 58, priority: "Low", co2: 540, trees: 450, cooling: 0.4, residents: 11250 },
    zone_15: { name: "Mughal Gardens", area: 0.70, score: 63, priority: "Medium", co2: 840, trees: 700, cooling: 0.6, residents: 17500 },
    zone_16: { name: "Sunder Nursery", area: 0.90, score: 70, priority: "Medium", co2: 1080, trees: 900, cooling: 0.7, residents: 22500 },
    zone_17: { name: "National Rose Garden", area: 0.35, score: 52, priority: "Low", co2: 420, trees: 350, cooling: 0.3, residents: 8750 },
    zone_18: { name: "Garden of Five Senses", area: 1.00, score: 67, priority: "Medium", co2: 1200, trees: 1000, cooling: 0.8, residents: 25000 },
    zone_19: { name: "Mehrauli Archaeological Park", area: 1.75, score: 76, priority: "High", co2: 2100, trees: 1750, cooling: 1.4, residents: 43750 },
};

// --- 1. UI Construction ---
const agentHTML = `
<div class="agent-fab" onclick="toggleAgent()" title="Ask Veradis AI">
    <i class="fa-solid fa-robot"></i>
</div>

<div class="agent-window" id="agent-window">
    <div class="agent-header">
        <div style="display:flex; align-items:center; gap:8px;">
            <div class="agent-avatar"><i class="fa-solid fa-seedling"></i></div>
            <div>
                <h3 style="margin:0; font-size:0.95rem;">Veradis AI</h3>
                <span style="font-size:0.7rem; color:#6ee7b7;">● Offline — Urban Ecology Expert</span>
            </div>
        </div>
        <span class="agent-close" onclick="toggleAgent()"><i class="fa-solid fa-xmark"></i></span>
    </div>
    <div class="agent-messages" id="agent-messages">
        <div class="msg agent">
            Hi! I'm <b>Veradis</b> 🌿 — Your AI Urban Ecology Expert.<br><br>
            I can compare zones, rank cooling potential, count trees, calculate impact & more. What would you like to know?
        </div>
        <div class="agent-chips" id="agent-chips">
            <button class="chip" onclick="quickAsk('Which zone has the highest cooling potential?')">🌡️ Top cooling zone</button>
            <button class="chip" onclick="quickAsk('Compare zone 5 and zone 6')">⚖️ Compare zones</button>
            <button class="chip" onclick="quickAsk('Show top cooling zones ranking')">🏆 Rank all zones</button>
            <button class="chip" onclick="quickAsk('How many trees are needed for zone 3?')">🌳 Tree count</button>
            <button class="chip" onclick="quickAsk('Show me priority zone')">🎯 Priority zone</button>
            <button class="chip" onclick="quickAsk('Total impact of all zones')">📊 Impact stats</button>
            <button class="chip" onclick="quickAsk('Simulate cooling on zone 6')">❄️ Simulate cooling</button>
            <button class="chip" onclick="quickAsk('How many people benefit from zone 6?')">👥 People impact</button>
        </div>
    </div>
    <div class="agent-input-area">
        <input type="text" id="agent-input" placeholder="Ask anything about green zones..." onkeypress="handleEnter(event)">
        <button onclick="sendMessage()" id="agent-send-btn"><i class="fa-solid fa-paper-plane"></i></button>
    </div>
</div>
`;

document.body.insertAdjacentHTML('beforeend', agentHTML);

// --- 2. State & Toggles ---
const agentWindow = document.getElementById('agent-window');
const msgsContainer = document.getElementById('agent-messages');
const inputField = document.getElementById('agent-input');
let isAgentOpen = false;

function toggleAgent() {
    isAgentOpen = !isAgentOpen;
    if (isAgentOpen) {
        agentWindow.classList.add('open');
        setTimeout(() => inputField.focus(), 300);
    } else {
        agentWindow.classList.remove('open');
    }
}

function handleEnter(e) { if (e.key === 'Enter') sendMessage(); }
function quickAsk(text) { inputField.value = text; sendMessage(); }

// --- 3. Send & Route ---
function sendMessage() {
    const text = inputField.value.trim();
    if (!text) return;

    addMessage(text, 'user');
    inputField.value = '';

    const loadingId = addMessage('<i class="fa-solid fa-circle-notch fa-spin"></i> Thinking...', 'agent', true);

    // Simulate a tiny think delay for realism
    setTimeout(() => {
        removeMessage(loadingId);
        const { reply, action, params } = processQuery(text.toLowerCase());
        addMessage(reply, 'agent');
        if (action) executeAgentAction(action, params);
    }, 600);
}

// --- 4. OFFLINE NLU ENGINE ---
function processQuery(raw) {
    // 1. Extract zone number mentions like "zone 3", "zone3", "#5"
    const zoneMatch = raw.match(/zone[\s_#]?(\d+)/i);
    let zoneId = zoneMatch ? `zone_${zoneMatch[1]}` : null;

    // 2. If no zone number, try matching by NAME
    if (!zoneId) {
        for (const [id, data] of Object.entries(ZONE_DATA)) {
            if (raw.includes(data.name.toLowerCase().replace('park', '').trim()) || raw.includes(data.name.toLowerCase())) {
                zoneId = id;
                break;
            }
        }
    }

    // Extract TWO zone IDs for compare (by number only for simplicity)
    const twoZones = [...raw.matchAll(/zone[\s_#]?(\d+)/gi)];
    const compareId1 = twoZones[0] ? `zone_${twoZones[0][1]}` : null;
    const compareId2 = twoZones[1] ? `zone_${twoZones[1][1]}` : null;

    // --- Intent matching ---

    // COMPARE
    if ((raw.includes('compar') || raw.includes('vs') || raw.includes('versus') || raw.includes('difference')) && compareId1 && compareId2) {
        return { reply: '⚖️ Here is a head-to-head comparison:', action: 'COMPARE_ZONES', params: { id1: compareId1, id2: compareId2 } };
    }

    // RANKING / TOP
    if (raw.includes('rank') || raw.includes('top') || raw.includes('best') || raw.includes('list all') || (raw.includes('cooling') && (raw.includes('most') || raw.includes('highest') || raw.includes('which')))) {
        const z = topCoolingZone();
        if (raw.includes('rank') || raw.includes('list') || raw.includes('top') && raw.includes('zone')) {
            return { reply: '🏆 Here are all zones ranked by cooling potential:', action: 'RANK_COOLING', params: {} };
        }
        return { reply: `🌡️ <b>${z.name}</b> (Zone ${z.num}) has the highest cooling potential at <b>-${z.cooling}°C</b> drop! Its ${z.area} sq km of canopy makes it Delhi's most powerful urban cooling asset.`, action: 'PAN_TO_ZONE', params: { id: z.id } };
    }

    // SIMULATE COOLING
    if (raw.includes('simulat') || raw.includes('cool') && raw.includes('effect')) {
        const id = zoneId || 'zone_6';
        const z = ZONE_DATA[id];
        return { reply: `❄️ Triggering cooling simulation for <b>${z ? z.name : id}</b>!`, action: 'SIMULATE_COOLING', params: { id } };
    }

    // TREES
    if (raw.includes('tree') || raw.includes('plant') || raw.includes('vegetation')) {
        if (zoneId && ZONE_DATA[zoneId]) {
            const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
            return { reply: `🌳 <b>${z.name} (Zone ${num})</b> spans ${z.area} sq km and requires approximately <b>${z.trees.toLocaleString()} native trees</b> for full canopy. Recommended species: Peepal, Neem, Jamun, and Pilkhan.`, action: 'PAN_TO_ZONE', params: { id: zoneId } };
        }
        const allTrees = Object.values(ZONE_DATA).reduce((s, z) => s + z.trees, 0);
        return { reply: `🌳 Across all 20 proposed green corridors, a total of <b>${allTrees.toLocaleString()} native trees</b> need to be planted. Indigenous species like Peepal, Neem & Arjuna are recommended.`, action: null, params: {} };
    }

    // CO2
    if (raw.includes('co2') || raw.includes('carbon') || raw.includes('emission') || raw.includes('sequestration')) {
        if (zoneId && ZONE_DATA[zoneId]) {
            const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
            return { reply: `☁️ <b>${z.name} (Zone ${num})</b> will sequester approximately <b>${z.co2.toLocaleString()} tons of CO₂ per year</b> once fully developed — equivalent to taking ~${Math.floor(z.co2 / 4.6).toLocaleString()} cars off Delhi roads annually.`, action: 'PAN_TO_ZONE', params: { id: zoneId } };
        }
        const total = Object.values(ZONE_DATA).reduce((s, z) => s + z.co2, 0);
        return { reply: `☁️ All 20 proposed green corridors combined will sequester <b>${total.toLocaleString()} tons of CO₂ per year</b> — equivalent to removing ~${Math.floor(total / 4.6).toLocaleString()} cars from Delhi roads!`, action: 'SHOW_STATS', params: {} };
    }

    // PEOPLE / RESIDENTS / BENEFIT
    if (raw.includes('people') || raw.includes('resident') || raw.includes('benefit') || raw.includes('population')) {
        if (zoneId && ZONE_DATA[zoneId]) {
            const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
            return { reply: `👥 <b>${z.name} (Zone ${num})</b> will directly benefit approximately <b>${z.residents.toLocaleString()} residents</b> with cleaner air, lower temperatures, and improved mental well-being.`, action: 'PAN_TO_ZONE', params: { id: zoneId } };
        }
        const total = Object.values(ZONE_DATA).reduce((s, z) => s + z.residents, 0);
        return { reply: `👥 All 20 proposed zones combined will benefit an estimated <b>${total.toLocaleString()} residents</b> of Delhi — that's a significant chunk of the 33 million population!`, action: 'SHOW_STATS', params: {} };
    }

    // TOTAL / STATS / IMPACT
    if (raw.includes('total') || raw.includes('stat') || raw.includes('impact') || raw.includes('overall') || raw.includes('summary') || raw.includes('all zone')) {
        return { reply: '📊 Here is the full impact dashboard for all 20 proposed green corridors:', action: 'SHOW_STATS', params: {} };
    }

    // PRIORITY / HIGH SCORE
    if (raw.includes('priority') || raw.includes('highest score') || raw.includes('best zone') || raw.includes('top zone')) {
        return { reply: '🎯 Flying to the highest priority AI-recommended zone!', action: 'SHOW_PRIORITY', params: {} };
    }

    // UPVOTE
    if (raw.includes('upvote') || raw.includes('vote') || raw.includes('support')) {
        if (zoneId) {
            const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
            return { reply: `👍 Casting your upvote for <b>${z ? z.name : zoneId}</b>!`, action: 'UPVOTE_ZONE', params: { id: zoneId } };
        }
        return { reply: `👍 I'd recommend upvoting <b>Zone 5 — Okhla Bird Sanctuary</b> (score: 92) or <b>Zone 6 — Yamuna Biodiversity Park</b> (score: 88) — the two highest-impact proposals!`, action: null, params: {} };
    }

    // NAVIGATE / SHOW / GO TO / ZOOM
    if ((raw.includes('show') || raw.includes('go to') || raw.includes('zoom') || raw.includes('navigate') || raw.includes('take me') || raw.includes('fly to') || raw.includes('find')) && zoneId) {
        const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
        return { reply: `📍 Flying to <b>${z ? z.name : zoneId} (Zone ${num})</b>!`, action: 'PAN_TO_ZONE', params: { id: zoneId } };
    }

    // AREA / SIZE
    if ((raw.includes('area') || raw.includes('size') || raw.includes('large') || raw.includes('small') || raw.includes('sqkm') || raw.includes('sq km'))) {
        if (zoneId && ZONE_DATA[zoneId]) {
            const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
            return { reply: `📐 <b>${z.name} (Zone ${num})</b> covers an area of <b>${z.area} sq km</b>. Priority rating: ${z.priority}. AI Score: ${z.score}/100.`, action: 'PAN_TO_ZONE', params: { id: zoneId } };
        }
        const sorted = Object.entries(ZONE_DATA).sort((a, b) => b[1].area - a[1].area);
        const top = sorted[0]; return { reply: `📐 The largest proposed corridor is <b>${top[1].name}</b> at <b>${top[1].area} sq km</b>. The smallest is <b>${sorted[sorted.length - 1][1].name}</b> at ${sorted[sorted.length - 1][1].area} sq km.`, action: 'PAN_TO_ZONE', params: { id: top[0] } };
    }

    // HIGH PRIORITY ZONES COUNT
    if (raw.includes('high priority') || raw.includes('priority zone')) {
        const highZones = Object.entries(ZONE_DATA).filter(([, z]) => z.priority === 'High');
        const names = highZones.map(([, z]) => z.name).join(', ');
        return { reply: `🔴 There are <b>${highZones.length} High Priority</b> zones: ${names}. These are the AI's top recommendations for immediate action.`, action: 'SHOW_PRIORITY', params: {} };
    }

    // HELLO / GREET
    if (raw.includes('hello') || raw.includes('hi') || raw.includes('hey') || raw.includes('namaste')) {
        return { reply: `Namaste! 🌿 I'm <b>Veradis</b>, your Urban Ecology AI for Delhi's Green Corridor project. Ask me anything about zones, cooling, trees, CO₂, or use the quick buttons above!`, action: null, params: {} };
    }

    // HELP
    if (raw.includes('help') || raw.includes('what can') || raw.includes('what do')) {
        return {
            reply: `🤖 <b>I can help you with:</b><br>
• <b>Zone info</b>: "Tell me about zone 5"<br>
• <b>Compare</b>: "Compare zone 2 and zone 6"<br>
• <b>Cooling rank</b>: "Show top cooling zones"<br>
• <b>Trees</b>: "Trees needed for zone 3"<br>
• <b>CO₂</b>: "Carbon impact of zone 7"<br>
• <b>People</b>: "How many people benefit from zone 10"<br>
• <b>Simulate</b>: "Simulate cooling on zone 5"<br>
• <b>Upvote</b>: "Upvote zone 6"<br>
• <b>Stats</b>: "Total impact of all zones"`, action: null, params: {}
        };
    }

    // INFO about a specific zone
    if (zoneId && ZONE_DATA[zoneId]) {
        const z = ZONE_DATA[zoneId]; const num = zoneId.replace('zone_', '');
        return { reply: `📋 <b>${z.name} (Zone ${num})</b><br>• Area: <b>${z.area} sq km</b><br>• AI Score: <b>${z.score}/100</b><br>• Priority: <b>${z.priority}</b><br>• Cooling: <b>-${z.cooling}°C</b><br>• Trees: <b>${z.trees.toLocaleString()}</b><br>• CO₂: <b>${z.co2.toLocaleString()} tons/yr</b><br>• Residents: <b>${z.residents.toLocaleString()}</b>`, action: 'PAN_TO_ZONE', params: { id: zoneId } };
    }

    // DEFAULT FALLBACK
    return { reply: `I'm not sure I understood that. Try asking:<br>• "Compare zone 5 and zone 6"<br>• "Trees needed for zone 3"<br>• "Top cooling zone"<br>• "Type <b>help</b> for all commands"`, action: null, params: {} };
}

// --- Helper: top cooling zone ---
function topCoolingZone() {
    let top = null;
    Object.entries(ZONE_DATA).forEach(([id, z]) => {
        if (!top || z.cooling > top.cooling) top = { id, ...z, num: id.replace('zone_', '') };
    });
    return top;
}

// --- 5. State & Helpers ---
function addMessage(html, type, returnId = false) {
    const div = document.createElement('div');
    div.className = `msg ${type}`;
    div.innerHTML = html;
    div.id = 'msg-' + Date.now();
    msgsContainer.appendChild(div);
    msgsContainer.scrollTop = msgsContainer.scrollHeight;
    return returnId ? div.id : null;
}
function removeMessage(id) { const el = document.getElementById(id); if (el) el.remove(); }

// --- 6. Action Executor ---
function executeAgentAction(action, params) {
    switch (action) {
        case 'PAN_TO_ZONE': panToZone(params.id); break;
        case 'UPVOTE_ZONE': upvoteZone(params.id); break;
        case 'SHOW_PRIORITY': showPriorityZone(); break;
        case 'COMPARE_ZONES': showComparisonCard(params.id1, params.id2); break;
        case 'SIMULATE_COOLING': panToZone(params.id); setTimeout(() => { if (window.simulateCooling) window.simulateCooling(params.id); }, 2500); break;
        case 'RANK_COOLING': showCoolingRanking(); break;
        case 'SHOW_STATS': showStatsCard(); break;
    }
}

// --- 7. Map Helpers ---
function panToZone(zoneId) {
    if (!window.overlayLayers || !window.overlayLayers["AI Suggested Corridors"]) return;
    let tl = window.overlayLayers["AI Suggested Corridors"].getLayers().find(l => l.feature.properties.id === zoneId);
    if (!tl && window.overlayLayers["Work In Progress"]) tl = window.overlayLayers["Work In Progress"].getLayers().find(l => l.feature.properties.id === zoneId);
    if (!tl && window.overlayLayers["Existing Green Zones"]) tl = window.overlayLayers["Existing Green Zones"].getLayers().find(l => l.feature.properties.id === zoneId);
    if (tl) { window.map.flyToBounds(tl.getBounds(), { padding: [50, 50], duration: 1.5 }); setTimeout(() => tl.openPopup(), 1600); window.currentZoneId = zoneId; }
    else addMessage(`Couldn't find ${zoneId} on the map.`, 'agent');
}

function upvoteZone(zoneId) {
    panToZone(zoneId);
    const z = ZONE_DATA[zoneId];
    const name = z ? z.name : zoneId;
    setTimeout(() => {
        const btn = document.querySelector(`.btn-upvote[onclick*="${zoneId}"]`);
        if (btn && !btn.disabled) { window.handleUpvote(zoneId, btn); addMessage(`✅ Upvote cast for <b>${name}</b>!`, 'agent'); }
        else { const d = document.createElement('button'); window.handleUpvote(zoneId, d); addMessage(`✅ Upvote sent for <b>${name}</b>!`, 'agent'); }
    }, 2200);
}

function showPriorityZone() {
    if (window.priorityZone) { window.map.flyToBounds(window.priorityZone.bounds, { padding: [50, 50] }); }
    else addMessage("Priority zone data loading — please wait a moment and try again.", 'agent');
}

// --- 8. Compare Card ---
function showComparisonCard(id1, id2) {
    const z1 = ZONE_DATA[id1], z2 = ZONE_DATA[id2];
    if (!z1 || !z2) { addMessage("I couldn't find data for those zones.", 'agent'); return; }
    const scoreW = z1.score >= z2.score ? id1 : id2;
    const coolW = z1.cooling >= z2.cooling ? id1 : id2;
    const areaW = z1.area >= z2.area ? id1 : id2;
    const card = `
        <div style="background:rgba(240,253,244,0.95);border:1px solid #bbf7d0;border-radius:12px;padding:14px;margin-top:8px;font-size:0.82rem;">
            <b style="display:block;margin-bottom:10px;color:#166534;font-size:0.9rem;">⚖️ Zone Comparison</b>
            <div style="display:grid;grid-template-columns:1fr 1fr;text-align:center;gap:4px;margin-bottom:8px;">
                <div style="background:#dcfce7;padding:6px;border-radius:8px;font-size:0.78rem;"><b>${z1.name}</b></div>
                <div style="background:#eff6ff;padding:6px;border-radius:8px;font-size:0.78rem;"><b>${z2.name}</b></div>
            </div>
            ${cRow('Score', z1.score, z2.score, id1, id2, scoreW)}
            ${cRow('Area (sqkm)', z1.area, z2.area, id1, id2, areaW)}
            ${cRow('Cooling (°C)', z1.cooling, z2.cooling, id1, id2, coolW)}
            ${cRow('Trees', z1.trees.toLocaleString(), z2.trees.toLocaleString(), id1, id2, areaW)}
            ${cRow('CO₂ t/yr', z1.co2.toLocaleString(), z2.co2.toLocaleString(), id1, id2, areaW)}
            ${cRow('Residents', z1.residents.toLocaleString(), z2.residents.toLocaleString(), id1, id2, areaW)}
            <div style="background:#fef9c3;border-radius:6px;padding:6px;margin-top:8px;text-align:center;color:#854d0e;font-size:0.8rem;">
                🏆 <b>${ZONE_DATA[scoreW].name}</b> wins overall!
            </div>
        </div>`;
    addMessage(card, 'agent');
}
function cRow(label, v1, v2, id1, id2, w) {
    return `<div style="display:grid;grid-template-columns:1fr;margin-top:5px;font-size:0.79rem;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">
        <div style="display:flex;justify-content:space-between;">
            <span style="color:#94a3b8">${label}</span>
            <span><b style="${w === id1 ? 'color:#16a34a;' : ''}">${v1}</b> vs <b style="${w === id2 ? 'color:#16a34a;' : ''}">${v2}</b></span>
        </div>
    </div>`;
}

// --- 9. Cooling Ranking ---
function showCoolingRanking() {
    const sorted = Object.entries(ZONE_DATA).map(([id, z]) => ({ id, ...z, num: id.replace('zone_', '') })).sort((a, b) => b.cooling - a.cooling);
    let rows = sorted.map((z, i) =>
        `<div style="display:grid;grid-template-columns:1.5rem 1fr auto;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid #e2e8f0;font-size:0.79rem;">
            <b style="color:${i < 3 ? '#f59e0b' : '#94a3b8'}">#${i + 1}</b>
            <span style="cursor:pointer;color:#2563eb;" onclick="quickAsk('Show me zone ${z.num}')">${z.name}</span>
            <b style="color:#0ea5e9">-${z.cooling}°C</b>
        </div>`).join('');
    addMessage(`<b>🏆 All Zones Ranked by Cooling</b>${rows}`, 'agent');
}

// --- 10. Stats Dashboard ---
function showStatsCard() {
    const all = Object.values(ZONE_DATA);
    const high = all.filter(z => z.priority === 'High');
    const totalArea = all.reduce((s, z) => s + z.area, 0).toFixed(1);
    const totalCO2 = all.reduce((s, z) => s + z.co2, 0).toLocaleString();
    const totalRes = all.reduce((s, z) => s + z.residents, 0).toLocaleString();
    const totalTrees = all.reduce((s, z) => s + z.trees, 0).toLocaleString();
    const highArea = high.reduce((s, z) => s + z.area, 0).toFixed(1);
    addMessage(`
        <div style="background:linear-gradient(135deg,#f0fdf4,#eff6ff);border-radius:12px;padding:14px;border:1px solid #a7f3d0;font-size:0.82rem;">
            <b style="color:#166534;font-size:0.9rem;display:block;margin-bottom:10px;">📊 Total Impact — All 20 AI Zones</b>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:center;">
                <div style="background:white;border-radius:8px;padding:8px;">
                    <b style="font-size:1.1rem;color:#10b981">${totalArea} km²</b><br>
                    <span style="color:#64748b;font-size:0.75rem;">Green Area</span>
                </div>
                <div style="background:white;border-radius:8px;padding:8px;">
                    <b style="font-size:1.1rem;color:#0ea5e9">${totalTrees}</b><br>
                    <span style="color:#64748b;font-size:0.75rem;">Trees Planned</span>
                </div>
                <div style="background:white;border-radius:8px;padding:8px;">
                    <b style="font-size:1.1rem;color:#8b5cf6">${totalCO2} t</b><br>
                    <span style="color:#64748b;font-size:0.75rem;">CO₂/yr Absorbed</span>
                </div>
                <div style="background:white;border-radius:8px;padding:8px;">
                    <b style="font-size:1.1rem;color:#f59e0b">${totalRes}</b><br>
                    <span style="color:#64748b;font-size:0.75rem;">Residents Benefited</span>
                </div>
            </div>
            <div style="margin-top:8px;padding:6px;background:#dcfce7;border-radius:6px;text-align:center;color:#166534;font-size:0.8rem;">
                🔴 <b>${high.length} High Priority zones</b> cover <b>${highArea} km²</b>
            </div>
        </div>`, 'agent');
}
