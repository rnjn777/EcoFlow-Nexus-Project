/**
 * REAL BASELINE DATA (Source: News Reports 2024-2026)
 * - Connaught Place: ~500,000 daily footfall (Rajiv Chowk + Surface)
 * - Chandni Chowk: ~400,000 - 600,000 daily footfall
 * - Laxmi Nagar: ~200,000 daily (Commercial/Transit hub)
 */
const BASELINE_DENSITY = {
    "Connaught Place": { base: 500000, sensitivity: 0.8 }, // Open/Mixed
    "Chandni Chowk": { base: 600000, sensitivity: 0.95 },   // Very Open/Congested
    "Laxmi Nagar": { base: 200000, sensitivity: 0.3 },      // Transit (Resilient)
    "Karol Bagh": { base: 150000, sensitivity: 0.8 },
    "Inderlok": { base: 80000, sensitivity: 0.4 }
};

/**
 * Deterministically generates "Grid Data" for ANY location on the map.
 * This simulates a massive "Knowledge Base" without needing a real backend DB.
 */
console.log("Density Data Script Loaded");
// alert("Density Data Loaded! 📊"); // Uncomment for hard debugging if needed

function getGridData(lat, lng) {
    // 1. Create a stable Grid ID (approx 200m blocks)
    // Multiply by 500 => 0.002 degrees ~ 220m
    const gridLat = Math.floor(lat * 500);
    const gridLng = Math.floor(lng * 500);
    const gridId = `${gridLat}_${gridLng}`;

    // 2. Check if we are near a "Known Location" (within ~1km)
    // Simple Euclidean distance check on the predefined list
    let bestMatch = null;
    let minDist = 0.01; // ~1km

    // Keys in lat/lng approx (Manual mapping for the hackathon demo spots)
    // We'll just define their coords here for the "Magnet" effect
    const MAGNETS = [
        { name: "Connaught Place", lat: 28.6315, lng: 77.2167 },
        { name: "Chandni Chowk", lat: 28.6506, lng: 77.2303 },
        { name: "Laxmi Nagar", lat: 28.6304, lng: 77.2773 },
        { name: "Karol Bagh", lat: 28.6526, lng: 77.1906 },
        { name: "Inderlok", lat: 28.6738, lng: 77.1705 }
    ];

    for (const m of MAGNETS) {
        const d = Math.sqrt(Math.pow(lat - m.lat, 2) + Math.pow(lng - m.lng, 2));
        if (d < minDist) {
            minDist = d;
            bestMatch = m.name;
        }
    }

    // 3. Generate Data
    let baseDensity, sensitivity, locationType;

    if (bestMatch) {
        // We are close to a famous spot, use its real profile
        const ref = BASELINE_DENSITY[bestMatch];
        baseDensity = ref.base;
        sensitivity = ref.sensitivity;
        locationType = "Major Hub";
    } else {
        // "Procedural Generation" based on the Grid ID hash
        // This ensures provided coordinates ALWAYS return the exact same "random" data
        const seed = (gridLat * 12345 + gridLng * 67890);
        const rand = Math.abs(Math.sin(seed)); // 0.0 to 1.0 deterministic

        // Distribution: 
        // 0.0-0.6: Residential (Low density, Low sensitivity)
        // 0.6-0.8: Commercial (Med density, Med sensitivity)
        // 0.8-1.0: Market/transit (High density, High sensitivity)

        if (rand < 0.6) {
            baseDensity = 5000 + Math.floor(rand * 20000); // 5k - 17k
            sensitivity = 0.2 + (rand * 0.2); // 0.2 - 0.32
            locationType = "Residential Zone";
        } else if (rand < 0.85) {
            baseDensity = 25000 + Math.floor(rand * 50000); // 25k - 60k
            sensitivity = 0.5 + (rand * 0.3); // 0.5 - 0.75
            locationType = "Commercial Area";
        } else {
            baseDensity = 80000 + Math.floor(rand * 100000); // 80k - 180k
            sensitivity = 0.7 + (rand * 0.2); // 0.7 - 0.9
            locationType = "High-Traffic Zone";
        }
    }

    return {
        gridId,
        locationName: bestMatch || locationType,
        baseDensity,
        sensitivity,
        isKnown: !!bestMatch,
        distanceToHotspot: minDist // Exposed for UI calculations
    };
}

/**
 * Calculates the hypothetical current footfall based on weather severity.
 * Now uses the Sensitivity Factor for "Smart Logic".
 * 
 * @param {string} severity 'LOW', 'MEDIUM', 'HIGH'
 * @param {boolean} isRaining 
 * @param {number} sensitivity 0.0 - 1.0 radius
 */
function getSimulatedFootfall(base, sensitivity, severity, isRaining) {
    // Calculate Drop Factor
    let dropFactor = 0; // 0% drop initially

    if (isRaining) {
        let severityMul = 0;
        if (severity === 'HIGH') severityMul = 1.0;
        else if (severity === 'MEDIUM') severityMul = 0.6;
        else severityMul = 0.2; // Light rain

        // Core Logic: Drop = RainIntensity * AreaSensitivity
        // e.g., High Rain (1.0) * Chandni Chowk (0.9) = 0.9 (90% Drop)
        // e.g., High Rain (1.0) * Metro (0.3) = 0.3 (30% Drop)
        dropFactor = severityMul * sensitivity;

        // Cap at 95% (always someone walking)
        if (dropFactor > 0.95) dropFactor = 0.95;
    }

    // Current Value
    const current = Math.floor(base * (1 - dropFactor));

    return {
        normal: base,
        current: current,
        dropPercentage: (dropFactor * 100).toFixed(0),
        isDrastic: dropFactor > 0.6 // Flag as "Drastic" if > 60% drop
    };
}
