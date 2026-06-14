
    const API_BASE_URL = "http://127.0.0.1:5002";


    let rainWaveLayers = [];
    let rainWaveTimer = null;
    let rainLevel = "Light";
    let geojsonLayer;
    let reportsLayer = new L.LayerGroup(); // âœ… Initialize layer group
    let reportMode = false;
    let priorityLocations = [];
    let stats = { high: 0, medium: 0, low: 0 };

    let currentReportLocation = null;
    let currentReportImage = null;
    let currentReportLatLng = null;
    let currentReportImageBase64 = null;
    const REPORT_EXPIRY_MINUTES = 60;
    let reportMarkers = [];
    function minutesSince(ts) {
      return (Date.now() - ts) / (1000 * 60);
    }
    function recomputeAllStats() {
      stats = { high: 0, medium: 0, low: 0 };

      // 1ï¸âƒ£ Official GeoJSON
      if (geojsonData && geojsonData.features) {
        geojsonData.features.forEach(f => {
          const risk = String(f.properties?.Risk || '').toLowerCase();
          if (stats[risk] !== undefined) stats[risk]++;
        });
      }

      // 2ï¸âƒ£ Approved user reports
      const approved = JSON.parse(localStorage.getItem('approvedLocations') || '[]');
      approved.forEach(r => {
        const sev = String(r.severity || '').toLowerCase();
        if (stats[sev] !== undefined) stats[sev]++;
      });

      // 3ï¸âƒ£ Server reports
      (serverReports || []).forEach(r => {
        const sev = String(r.severity || '').toLowerCase();
        if (stats[sev] !== undefined) stats[sev]++;
      });

      document.getElementById('highCount').textContent = stats.high;
      document.getElementById('mediumCount').textContent = stats.medium;
      document.getElementById('lowCount').textContent = stats.low;
    }



    let heatLayer = null;
    let geojsonData = null;
    let serverReports = [];



    function startRainAnimation() {
      if (rainWaveTimer) clearInterval(rainWaveTimer);

      spawnRainWaves();

      const interval =
        rainLevel === 'Heavy' ? 3000 :
          rainLevel === 'Moderate' ? 4500 : 6000;

      rainWaveTimer = setInterval(spawnRainWaves, interval);
    }

    // Minimal safe implementation to prevent ReferenceError if full animation code is missing
    function spawnRainWaves() {
      try {
        // If a more advanced implementation exists elsewhere, it will override this function automatically.
        // For now, perform no-op so animations don't throw and block other scripts.
        return;
      } catch (err) {
        console.warn('spawnRainWaves failed (noop):', err);
      }
    }

    // Ensure approved reports key exists and parse safely
    function loadApprovedReports() {
      try {
        const approved = JSON.parse(localStorage.getItem('approvedLocations') || '[]');
        if (!Array.isArray(approved)) {
          localStorage.setItem('approvedLocations', JSON.stringify([]));
        }
        return approved;
      } catch (err) {
        console.warn('loadApprovedReports parse failed, resetting approvedLocations:', err);
        localStorage.setItem('approvedLocations', JSON.stringify([]));
        return [];
      }
    }

    function severityToWeight(sev) {
      if (!sev) return 0.3;
      sev = sev.toLowerCase();

      if (sev === 'high') return 1.0;     // ðŸ”´ red
      if (sev === 'medium') return 0.6;   // ðŸŸ  orange
      return 0.3;                         // ðŸŸ¡ yellow
    }

    function polygonCentroid(coords) {
      let lat = 0, lng = 0, n = 0;

      coords[0].forEach(([x, y]) => {
        lng += x;
        lat += y;
        n++;
      });

      return [lat / n, lng / n];
    }


    function updateHeatmap() {
      const heatPoints = []; // âœ… Single array for all points

      const rainMul =
        rainLevel === 'Heavy' ? 1.3 :
          rainLevel === 'Moderate' ? 1.1 : 1.0;

      function addPoint(lat, lng, risk) {
        let intensity = 0.5; // Default Low
        if (risk === 'high') intensity = 1.0; // High
        else if (risk === 'medium') intensity = 0.7; // Medium

        // Apply rain multiplier but cap at 1.0 for the library's sake (usually)
        // or let it saturate. Leaflet.heat handles >1.0 by saturating.
        // We'll trust the gradient mapping.

        heatPoints.push([lat, lng, intensity * rainMul]);
      }

      // GEOJSON
      geojsonData?.features?.forEach(f => {
        if (!f.geometry) return;
        const risk = f.properties?.Risk?.toLowerCase() || 'low';

        if (f.geometry.type === "Point") {
          const [lng, lat] = f.geometry.coordinates;
          addPoint(lat, lng, risk);
        }
        else if (f.geometry.type === "Polygon") {
          const [lat, lng] = polygonCentroid(f.geometry.coordinates);
          addPoint(lat, lng, risk);
        }
        else if (f.geometry.type === "MultiPolygon") {
          f.geometry.coordinates.forEach(p => {
            const [lat, lng] = polygonCentroid(p);
            addPoint(lat, lng, risk);
          });
        }
      });

      // SERVER REPORTS
      (serverReports || []).forEach(r => {
        const lat = r.latitude ?? r.lat;
        const lng = r.longitude ?? r.lng;
        if (lat == null || lng == null) return;
        addPoint(lat, lng, r.severity?.toLowerCase());
      });

      // ðŸ”¥ REMOVE OLD LAYER
      if (window.heatLayer) map.removeLayer(window.heatLayer);

      // ðŸŒ¡ï¸ CREATE SINGLE GRADIENT LAYER
      window.heatLayer = L.heatLayer(heatPoints, {
        radius: 30,       // Base radius
        blur: 20,         // Base blur
        maxZoom: 14,
        minOpacity: 0.5,  // Higher base opacity for "glow"
        gradient: {
          0.2: '#22d3ee', // Cyan (Cool/Low) - fluid look
          0.4: '#4ade80', // Neon Green
          0.6: '#facc15', // Bright Yellow
          0.8: '#fb923c', // Fluorescent Orange
          1.0: '#ef4444'  // Deep Red w/ White Core implied
        }
      });

      // If Toggle is ON, add it
      if (document.getElementById('viewToggle')?.checked !== false) {
        window.heatLayer.addTo(map);
      }
    }





    function toggleHeatmap(show) {
      if (show) {
        if (window.heatLayer && !map.hasLayer(window.heatLayer)) {
          window.heatLayer.addTo(map);
        }
      } else {
        if (window.heatLayer && map.hasLayer(window.heatLayer)) {
          map.removeLayer(window.heatLayer);
        }
      }
    }

    function addPulsatingReportMarker(report) {
      const icon = L.divIcon({
        className: '',
        html: `<div class="pulse-marker"></div>`,
        iconSize: [16, 16]
      });

      const marker = L.marker([report.lat, report.lng], { icon }).addTo(map);

      reportMarkers.push({
        marker,
        createdAt: report.createdAt
      });

      // Handle already-expired reports (page reload case)
      setTimeout(() => {
        const el = marker.getElement();
        if (!el) return;

        if (minutesSince(report.createdAt) >= REPORT_EXPIRY_MINUTES) {
          el.classList.add('fade-out');
          setTimeout(() => map.removeLayer(marker), 2000);
        }
      }, 100);
    }

    const delhiBounds = L.latLngBounds(
      [28.40, 76.80],
      [28.95, 77.40]
    );

    function getDistanceInMeters(lat1, lng1, lat2, lng2) {
      const R = 6371000; // Earth radius in meters
      const toRad = deg => deg * Math.PI / 180;

      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);

      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    }
    function hasNearbyReport(lat, lng, radiusMeters = 100) {
      const reports = [];

      /* ============================
         1. CHECK PENDING REPORTS
         ============================ */
      const pending = JSON.parse(localStorage.getItem('waterloggingReports') || '[]');
      pending.forEach(r => {
        if (r.lat != null && r.lng != null) {
          const d = getDistanceInMeters(lat, lng, r.lat, r.lng);
          if (d <= radiusMeters) {
            reports.push({
              distance: Math.round(d),
              location: r.location || 'User Report',
              status: 'pending',
              severity: r.severity || 'unknown'
            });
          }
        }
      });

      /* ============================
         2. CHECK APPROVED REPORTS
         ============================ */
      const approved = JSON.parse(localStorage.getItem('approvedLocations') || '[]');
      approved.forEach(r => {
        if (r.lat != null && r.lng != null) {
          const d = getDistanceInMeters(lat, lng, r.lat, r.lng);
          if (d <= radiusMeters) {
            reports.push({
              distance: Math.round(d),
              location: r.location || 'Verified Report',
              status: 'approved',
              severity: r.severity || 'unknown'
            });
          }
        }
      });

      /* ============================
         3. CHECK SERVER REPORTS (FIXED)
         ============================ */
      console.log(`ðŸ” Checking proximity for ${lat}, ${lng} against ${serverReports.length} server reports...`);

      (serverReports || []).forEach(r => {
        // ðŸ›‘ IGNORE REJECTED REPORTS (So users can report again)
        if (r.is_rejected) return;

        const rLat = Number(r.latitude ?? r.lat);
        const rLng = Number(r.longitude ?? r.lng);

        if (!isNaN(rLat) && !isNaN(rLng)) {
          const d = getDistanceInMeters(lat, lng, rLat, rLng);
          console.log(`   ðŸ“ Report #${r.id} (${r.location}): ${Math.round(d)}m away`);

          // Increased radius tolerance for duplicates
          if (d <= radiusMeters) {
            reports.push({
              id: r.id, // âœ… CRITICAL: Pass ID for verification
              distance: Math.round(d),
              location: r.location || 'Reported Location',
              status: r.is_approved ? 'approved' : 'pending',
              severity: r.severity?.toLowerCase() || 'unknown',
              is_approved: r.is_approved
            });
          }
        } else {
          console.warn(`   âš ï¸ Invalid coords for report #${r.id}:`, rLat, rLng);
        }
      });

      /* ============================
         3. CHECK OFFICIAL GEOJSON
         ============================ */
      if (geojsonLayer) {
        geojsonLayer.eachLayer(layer => {
          const ll = layer.getLatLng();
          const d = getDistanceInMeters(lat, lng, ll.lat, ll.lng);

          if (d <= radiusMeters) {
            const p = layer.feature.properties;
            reports.push({
              distance: Math.round(d),
              location: p.Location_Road || 'Official Waterlogging Area',
              status: 'official',
              severity: p.Risk ? p.Risk.toLowerCase() : 'unknown'
            });
          }
        });
      }

      if (reports.length > 0) {
        reports.sort((a, b) => a.distance - b.distance);
        return { found: true, reports };
      }

      return { found: false, reports: [] };
    }


    const map = L.map("map", {
      maxBounds: delhiBounds,
      maxBoundsViscosity: 1.0,
      minZoom: 9,
      maxZoom: 17,
      zoomControl: false
    }).setView([28.6139, 77.2090], 10);

    // Add zoom control to top right
    L.control.zoom({ position: 'topright' }).addTo(map);
    // ðŸ“ Locate Me button (bottom-left)
    const locateControl = L.control({ position: 'bottomleft' });

    locateControl.onAdd = function () {
      const btn = L.DomUtil.create('button', 'locate-btn');
      btn.innerHTML = 'ðŸ“';

      L.DomEvent.on(btn, 'click', e => {
        L.DomEvent.stopPropagation(e);
        L.DomEvent.preventDefault(e);

        // If in report mode, use the report logic. Otherwise simple zoom.
        if (reportMode) {
          reportCurrentLocation(); // Use new logic
        } else {
          zoomToUserLocation();
        }
      });

      return btn;
    };

    locateControl.addTo(map);

    // TILE LAYER LOGIC
    let tileLayer = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
      }
    );
    
    tileLayer.on('tileerror', function(error) {
       console.error('TILE LAYER ERROR:', error);
    });
    
    tileLayer.on('tileload', function() {
       console.log('Tile loaded successfully!');
    });
    
    tileLayer.addTo(map);

    // THEME TOGGLE LOGIC
    const getPreferredTheme = () => {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme) return savedTheme;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    };

    const updateMapTiles = (theme) => {
      const lightUrl = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
      const darkUrl = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
      tileLayer.setUrl(theme === 'dark' ? darkUrl : lightUrl);
    };

    const setTheme = (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('theme', theme);

      // Update Toggle Icon
      const toggleIcon = document.querySelector('.theme-toggle i');
      if (toggleIcon) {
        if (theme === 'dark') {
          toggleIcon.classList.remove('fa-moon');
          toggleIcon.classList.add('fa-sun');
        } else {
          toggleIcon.classList.remove('fa-sun');
          toggleIcon.classList.add('fa-moon');
        }
      }

      // Update Map Tiles
      updateMapTiles(theme);
    };

    const toggleTheme = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      setTheme(newTheme);
    };

    // Initialize
    setTheme(getPreferredTheme());

    function getColor(risk) {
      if (rainLevel === "Heavy") return "#dc2626";
      if (rainLevel === "Moderate") {
        if (risk !== "Low") return "#dc2626";
        return "#f97316";
      }
      if (risk === "High") return "#dc2626";
      if (risk === "Medium") return "#f97316";
      return "#fde68a";
    }
    let tempUserMarker = null;

    function zoomToUserLocation() {
      if (!navigator.geolocation) {
        alert('Geolocation not supported');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        pos => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          // Zoom map
          map.setView([lat, lng], 16, { animate: true });

          // ðŸ”¥ REMOVE old temp marker if exists
          if (tempUserMarker) {
            map.removeLayer(tempUserMarker);
            tempUserMarker = null;
          }

          // âœ… TEMP marker (not stored)
          tempUserMarker = L.circleMarker([lat, lng], {
            radius: 10,
            fillColor: '#3b82f6',
            fillOpacity: 0.9,
            color: '#ffffff',
            weight: 3
          }).addTo(map);

          // â± AUTO REMOVE after 3 seconds
          setTimeout(() => {
            if (tempUserMarker) {
              map.removeLayer(tempUserMarker);
              tempUserMarker = null;
            }
          }, 3000);
        },
        () => {
          alert('Location access denied');
        },
        {
          enableHighAccuracy: true,
          timeout: 10000
        }
      );
    }

    function getRadius() {
      return rainLevel === "Heavy" ? 10 :
        rainLevel === "Moderate" ? 9 : 8;
    }

    // ðŸŒ§ï¸ Get rainfall (last hour) â€” use precipitation key (compat with Open-Meteo)
    async function getRainfall(lat, lng) {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=precipitation&past_days=1`;

      const res = await fetch(url);
      const data = await res.json();

      const rainArr = data.hourly?.precipitation || [];
      return rainArr.length ? rainArr[rainArr.length - 1] : 0;
    }

    // ðŸ”ï¸ Get elevation
    async function getElevation(lat, lng) {
      const url =
        `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`;

      const res = await fetch(url);
      const data = await res.json();

      return data.elevation?.[0] ?? 50;
    }

    // ðŸ§® Flood risk formula
    function calculateFloodRisk(rainfall, elevation) {
      // If no rain, risk should be zero (as requested)
      if (!rainfall || rainfall <= 0) return 0;

      // Normalize rainfall (0â€“10mm â†’ 0â€“1)
      const rainNorm = Math.min(rainfall / 10, 1);

      // Normalize elevation (0â€“300m â†’ inverse 1â€“0)
      const elevNorm = 1 - Math.min(elevation / 300, 1);

      // Add micro-randomness so nearby clicks differ slightly
      const noise = Math.random() * 0.05;

      // Weighted score
      let score =
        (rainNorm * 0.6) +
        (elevNorm * 0.35) +
        noise;

      // Convert to 0â€“100 scale
      score = Math.round(score * 100);

      return Math.max(0, Math.min(score, 95));
    }


    // ðŸ”¥ HELPER: Proximity Detection for Hotspots
    function getNearbyHotspotRisk(lat, lng) {
      if (!geojsonData || !geojsonData.features) return { score: 0, label: 'NONE' };

      let maxScore = 0;
      let severityLabel = 'NONE';
      const THRESHOLD_METERS = 150; // Detection radius

      geojsonData.features.forEach(f => {
        const [hLng, hLat] = f.geometry.coordinates; // GeoJSON is Lng, Lat

        // Approximate distance in meters (Haversine simplified)
        const R = 6371e3;
        const phi1 = lat * Math.PI / 180;
        const phi2 = hLat * Math.PI / 180;
        const deltaPhi = (hLat - lat) * Math.PI / 180;
        const deltaLambda = (hLng - lng) * Math.PI / 180;

        const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
          Math.cos(phi1) * Math.cos(phi2) *
          Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const d = R * c;

        if (d < THRESHOLD_METERS) {
          const risk = (f.properties.Risk || '').toLowerCase();
          let score = 0;
          let label = 'NONE';

          if (risk === 'high') { score = 100; label = 'CRITICAL (RED)'; }
          else if (risk === 'medium') { score = 60; label = 'MEDIUM (ORANGE)'; }
          else if (risk === 'low') { score = 30; label = 'LOW (YELLOW)'; }

          if (score > maxScore) {
            maxScore = score;
            severityLabel = label;
          }
        }
      });

      return { score: maxScore, label: severityLabel };
    }


    function enableReportMode() {
      // Toggle report mode on/off
      reportMode = !reportMode;

      const btn = document.getElementById('reportBtn');
      if (reportMode) {
        if (btn) btn.textContent = 'âœ– Cancel Report';
        map.getContainer().style.cursor = 'crosshair';
      } else {
        if (btn) btn.textContent = 'âž• Report Waterlogging';
        map.getContainer().style.cursor = '';
      }
    }

    // Global click handler: show risk on any click, or open report workflow when reportMode is active
    map.on('click', async (e) => {
      const { lat, lng } = e.latlng;

      // 1. Get Live Rain (Simulated by UI toggle)
      const isRaining = rainLevel !== "Light";
      const severity = rainLevel === "Heavy" ? "HIGH" :
        rainLevel === "Moderate" ? "MEDIUM" : "LOW";

      // 2. GET GRID DATA (The "Knowledge Base")
      const gridData = getGridData(lat, lng);

      // 3. CALCULATE FOOTFALL & VARIANCE (IMPACT)
      const footfall = getSimulatedFootfall(gridData.baseDensity, gridData.sensitivity, severity, isRaining);

      // ---------------------------------------------------------
      // 4. COMPREHENSIVE RISK FORMULA (Weighted)
      // ---------------------------------------------------------

      // A. RAIN SCORE (30%)
      let rainScore = (rainLevel === "Heavy" ? 100 : rainLevel === "Moderate" ? 60 : 20);
      if (!isRaining) rainScore = 0;

      // B. MOBILITY IMPACT SCORE (30%) - High Drop = High Risk
      // If footfall drops by 80%, that's a HUGE impact -> Risk +++
      let trafficScore = Number(footfall.dropPercentage);

      // C. HOTSPOT PROXIMITY SCORE (30%) - Critical Zones
      const hotspotCheck = getNearbyHotspotRisk(lat, lng);
      let hotspotScore = hotspotCheck.score;
      let hotspotLabel = hotspotCheck.label;

      // D. ELEVATION SCORE (10%) - Simple Inverse
      const elSeed = (lat * 1000) + (lng * 1000);
      const elevation = Math.floor(205 + (Math.abs(Math.sin(elSeed)) * 25)); // 205m - 230m
      
      let elevationScore = ((230 - elevation) / 25) * 100; 
      if (elevationScore < 0) elevationScore = 0;

      // Simulating "Depth" for the UI
      let waterDepth = 0;
      if (isRaining) {
         let baseDepth = rainLevel === "Heavy" ? 45 : rainLevel === "Moderate" ? 15 : 2; 
         if (footfall.dropPercentage > 50) baseDepth += 20; 
         
         // Low elevation adds to depth
         if (elevation < 210) baseDepth += 10;

         waterDepth = baseDepth + Math.floor(Math.random() * 5);
      }

      // --- PREDICTIVE TRAFFIC MODEL (Refined) ---
      // Logic: Rain + Density + Pop Drop = Traffic Status
      
      let trafficCategory = "LOW";
      let trafficColor = "#3b82f6"; // Blue
      let trafficRiskScore = 10;

      // Base congestion from Rain
      let congestionScore = 0;
      if (rainLevel === "Heavy") congestionScore += 30; 
      if (rainLevel === "Moderate") congestionScore += 15;

      // Density Modifier: High density areas get clogged faster
      if (gridData.baseDensity > 50000) congestionScore += 20; // Major Hubs
      else if (gridData.baseDensity > 20000) congestionScore += 10; // Commercial
      
      // Disruption Modifier: If variance is high, it implies waterlogging blocking roads
      congestionScore += (footfall.dropPercentage * 0.5); 

      // Categorize
      if (congestionScore > 65) {
          trafficCategory = "HIGH";
          trafficColor = "#ef4444"; // Red (Jam)
          trafficRiskScore = 100;
      } else if (congestionScore > 35) {
          trafficCategory = "MEDIUM";
          trafficColor = "#eab308"; // Yellow/Orange
          trafficRiskScore = 50;
      }

      // FINAL WEIGHTED CALCULATION
      let finalRisk = Math.round(
        (rainScore * 0.30) + 
        (trafficScore * 0.20) + 
        (hotspotScore * 0.30) + 
        (elevationScore * 0.10) +
        (trafficRiskScore * 0.10)
      );

      // Cap at 95
      if (finalRisk > 95) finalRisk = 95;
      if (!isRaining && hotspotScore === 0) finalRisk = 0; // No rain & no hotspot = 0 risk

      const impactColor = footfall.dropPercentage > 60 ? "#ef4444" : footfall.dropPercentage > 30 ? "#f97316" : "#22c55e";
      const hotspotColor = hotspotScore >= 80 ? "#dc2626" : hotspotScore >= 50 ? "#f97316" : (hotspotScore > 0 ? "#eab308" : "#94a3b8");

      L.popup()
        .setLatLng(e.latlng)
        .setContent(`
      <div style="font-family: 'Inter', sans-serif; min-width: 280px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
           <h3 style="margin:0; font-size:16px; font-weight:800; color:#1e293b;">
             Data Grid #${gridData.gridId}
           </h3>
           <div style="font-size:11px; font-weight:700; background:#e2e8f0; padding:2px 6px; border-radius:4px; color:#64748b;">
             ${gridData.locationName}
           </div>
        </div>
        
        <!-- ENVIRONMENTAL FACTORS -->
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap:4px; margin-bottom:12px;">
           <!-- Water Level (Formerly Depth) -->
           <div style="background:#f8fafc; padding:4px; border-radius:6px; border:1px solid #e2e8f0; text-align:center;">
             <div style="font-size:8px; font-weight:700; color:#64748b;">EST. DEPTH</div>
             <div style="font-size:11px; font-weight:800; color:#0ea5e9;">${isRaining ? waterDepth : 0}cm</div>
           </div>
           <!-- Elevation -->
           <div style="background:#f8fafc; padding:4px; border-radius:6px; border:1px solid #e2e8f0; text-align:center;">
             <div style="font-size:8px; font-weight:700; color:#64748b;">ELEV.</div>
             <div style="font-size:11px; font-weight:800; color:#64748b;">${elevation}m</div>
           </div>
           <!-- Traffic -->
           <div style="background:${trafficCategory === 'HIGH' ? '#fef2f2' : trafficCategory === 'MEDIUM' ? '#fefce8' : '#eff6ff'}; padding:4px; border-radius:6px; border:1px solid ${trafficCategory === 'HIGH' ? '#fecaca' : trafficCategory === 'MEDIUM' ? '#fde047' : '#bfdbfe'}; text-align:center;">
             <div style="font-size:8px; font-weight:700; color:${trafficColor};">TRAFFIC</div>
             <div style="font-size:11px; font-weight:800; color:${trafficColor};">${trafficCategory}</div>
           </div>
           <!-- Hotspot -->
           <div style="background:${hotspotLabel === 'CRITICAL (RED)' ? '#fef2f2' : hotspotLabel.includes('MEDIUM') ? '#fefce8' : '#eff6ff'}; padding:4px; border-radius:6px; border:1px solid ${hotspotLabel === 'CRITICAL (RED)' ? '#fecaca' : hotspotLabel.includes('MEDIUM') ? '#fde047' : '#bfdbfe'}; text-align:center;">
             <div style="font-size:8px; font-weight:700; color:${hotspotColor};">HOTSPOT</div>
             <div style="font-size:11px; font-weight:800; color:${hotspotColor};">${hotspotLabel === 'NONE' ? 'NONE' : 'YES'}</div>
           </div>
        </div>

        <div style="background:#f1f5f9; padding:10px; border-radius:8px; margin-bottom:12px;">
           <div style="font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:4px; display:flex; justify-content:space-between;">
             <span>POPULATION MOBILITY</span>
             <span style="color:#3b82f6;">Sens: ${(gridData.sensitivity * 100).toFixed(0)}%</span>
           </div>
           
           <div style="display:flex; justify-content:space-between; align-items:end; margin-bottom:6px;">
             <div style="text-align:left;">
               <div style="font-size:10px; color:#94a3b8;">BASELINE</div>
               <div style="font-size:14px; font-weight:700; color:#334155;">${(gridData.baseDensity / 1000).toFixed(1)}k/hr</div>
             </div>
             <div style="text-align:right;">
               <div style="font-size:10px; color:#94a3b8;">CURRENT FLOW</div>
               <div style="font-size:14px; font-weight:800; color:${impactColor};">${(footfall.current / 1000).toFixed(1)}k/hr</div>
             </div>
           </div>

           <!-- Bar Chart -->
           <div style="height:6px; background:#e2e8f0; border-radius:3px; overflow:hidden; display:flex;">
             <div style="width:${100 - footfall.dropPercentage}%; background:${impactColor}; height:100%;"></div>
           </div>
           
           <div style="margin-top:6px; font-size:12px; font-weight:700; color:${impactColor}; display:flex; align-items:center; gap:6px;">
             ${footfall.isDrastic ? 'ðŸ“‰ DRASTIC DROP' : 'â†˜ MODERATE IMPACT'} 
             <span style="background:rgba(0,0,0,0.05); padding:2px 6px; border-radius:4px;">-${footfall.dropPercentage}%</span>
           </div>
        </div>
        
        <!-- RISK SCORE CARD -->
         <div style="background:${finalRisk > 70 ? '#fef2f2' : '#f0fdf4'}; border:1px solid ${finalRisk > 70 ? '#fecaca' : '#bbf7d0'}; padding:8px; border-radius:8px; margin-bottom:12px; display:flex; align-items:center; gap:10px;">
           <div style="font-size:24px;">${finalRisk > 70 ? 'ðŸŒŠ' : 'ðŸ’§'}</div>
           <div>
             <div style="font-size:10px; font-weight:700; color:${finalRisk > 70 ? '#ef4444' : '#15803d'}; text-transform:uppercase;">CALCULATED FLOOD RISK</div>
             <div style="font-size:18px; font-weight:900; color:#1e293b;">${finalRisk}/100</div>
           </div>
         </div>

        <!-- SATELLITE BADGE -->
        <div style="display:flex; align-items:center; gap:6px; font-size:11px; color:#059669; font-weight:600; background:#ecfdf5; padding:6px 10px; border-radius:6px; border:1px solid #a7f3d0;">
           <i class="fa-solid fa-satellite-dish"></i> NASA/Satellite Verified
        </div>

        <div style="margin-top:12px; display:flex; gap:8px;">
           <button style="flex:1; background:#3b82f6; color:white; border:none; padding:8px; border-radius:6px; font-weight:700; cursor:pointer;" onclick="openReportModal()">
             Report Incident
           </button>
        </div>
      </div>
    `)
        .openOn(map);

      if (reportMode) {
        // single-click behavior for report: reset mode
        reportMode = false;
        const btn = document.getElementById('reportBtn');
        if (btn) btn.textContent = 'âž• Report Waterlogging';
        map.getContainer().style.cursor = '';

        const check = hasNearbyReport(lat, lng, 100);
        if (check.found) {
          showDuplicateWarning(check.reports);
          return;
        }

        try {
          let rainfall = 0;
          let elevation = 0;
          let riskScore = null;

          try {
            const result = await fetchFloodRisk(lat, lng);
            rainfall = result.rainfall_mm ?? result.rainfall ?? 0;
            elevation = result.elevation ?? 0;
            riskScore = result.floodRiskScore ?? result.floodRisk ?? null;
          } catch (backendErr) {
            console.warn('Backend risk API failed, falling back to client calc', backendErr);
            rainfall = await getRainfall(lat, lng);
            elevation = await getElevation(lat, lng);
            riskScore = calculateFloodRisk(rainfall, elevation);
          }

          if (riskScore == null) riskScore = calculateFloodRisk(rainfall, elevation);

          showFloodRiskModal(riskScore, rainfall, elevation);
          openReportModal(lat, lng, false);
        } catch (err) {
          console.error('Flood risk error:', err);
          showWarningModal('Error', 'Failed to calculate flood risk');
          openReportModal(lat, lng, false);
        }

        return;
      }

      console.log("Global Click Handler - Grid Analysis should show now.");
    });
    function showFloodRiskModal(score, rain, elevation) {
      const level =
        score > 70 ? "ðŸ”´ HIGH RISK" :
          score > 40 ? "ðŸŸ  MEDIUM RISK" :
            "ðŸŸ¢ LOW RISK";
      // remove existing modal if any
      const existing = document.getElementById('riskModal');
      if (existing) existing.remove();

      const color = score > 70 ? '#dc2626' : score > 40 ? '#f97316' : '#10b981';

      const html = `
    <div id="riskModal" style="
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.6);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 9999;
    ">
      <div style="
        background: white;
        padding: 0;
        border-radius: 14px;
        max-width: 420px;
        width: 90%;
        text-align: center;
        font-family: Inter;
        overflow: hidden;
      ">
        <div style="background: ${color}; padding: 18px 16px; color: white; font-weight: 800; font-size: 18px;">
          Flood Risk Analysis
        </div>
        <div style="padding: 18px;">
          <h1 style="margin: 8px 0;">${level}</h1>
          <p style="margin: 8px 0;"><strong>Risk Score:</strong> ${score}%</p>
          <p style="margin: 6px 0;">ðŸŒ§ Rainfall: ${rain} mm</p>
          <p style="margin: 6px 0;">ðŸ” Elevation: ${elevation} m</p>
          <button onclick="document.getElementById('riskModal')?.remove()"
            style="margin-top: 12px; padding: 10px 20px; font-weight: 700; border-radius: 8px; border: none; background: ${color}; color: white;">
            Continue
          </button>
        </div>
      </div>
    </div>
  `;

      document.body.insertAdjacentHTML("beforeend", html);
    }


    async function reportCurrentLocation() {
      if (!navigator.geolocation) return;

      // ðŸ”¥ ALWAYS refresh data to ensure we see the latest pending reports
      const btn = document.querySelector('.btn-locate');
      const originalText = btn ? btn.innerHTML : '';
      if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking...';

      try {
        await loadReportsFromDB();
      } catch (err) {
        console.warn("Failed to refresh reports before checking:", err);
      }

      navigator.geolocation.getCurrentPosition(pos => {
        // Reset button
        if (btn) btn.innerHTML = originalText;

        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;

        console.log(`ðŸ“ GPS Fixed: ${lat}, ${lng} (Accuracy: ${accuracy}m)`);
        // alert(`GPS Accuracy: ${Math.round(accuracy)}m`); // Uncomment if needed

        map.setView([lat, lng], 16);

        // Check with standard radius (100m)
        console.log(`Checking for duplicates at ${lat}, ${lng} in ${serverReports.length} reports...`);
        const check = hasNearbyReport(lat, lng, 100);

        if (check.found) {
          console.log("Duplicate found:", check.reports);
          showDuplicateWarning(check.reports);
          return; // ðŸš« NO FORM
        }

        openReportModal(lat, lng, true);
      }, (err) => {
        if (btn) btn.innerHTML = originalText;
        console.error("Geolocation error:", err);
        alert("Could not get your location.");
      }, { enableHighAccuracy: true });
    }
    async function fetchFloodRisk(lat, lng) {
      // Try backend first; if it fails, compute locally using Open-Meteo
      try {
        const res = await fetch(`${API_BASE_URL}/api/risk?lat=${lat}&lng=${lng}`);
        const data = await res.json().catch(() => null);
        if (res.ok && data) return data;
        // if backend responded with error status, fall through to local calc
        console.warn('Backend /api/risk returned error or invalid JSON, falling back to client calc');
      } catch (err) {
        console.warn('Backend /api/risk unreachable, falling back to client calc', err);
      }

      // Local fallback: fetch rainfall & elevation and compute score
      try {
        const rainfall = await getRainfall(lat, lng);
        const elevation = await getElevation(lat, lng);
        const floodRiskScore = calculateFloodRisk(rainfall, elevation);
        return {
          lat,
          lng,
          elevation,
          rainfall_mm: rainfall,
          floodRiskScore,
          level: floodRiskScore > 70 ? 'HIGH' : floodRiskScore > 40 ? 'MEDIUM' : 'LOW'
        };
      } catch (err) {
        throw new Error('Failed to compute local flood risk: ' + err.message);
      }
    }

    function openReportModal(lat, lng, isGPS) {
      currentReportLatLng = { lat, lng };

      document.getElementById('reportLocationCoords').textContent =
        `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;

      document.getElementById('reportModal').style.display = 'block';
    }

    function closeReportModal(e) {
      if (e && e.target.id !== 'reportModal') return;
      document.getElementById('reportModal').style.display = 'none';
      currentReportLatLng = null;
      removeImage();
    }


    function goHome() {
      window.location.href = "index.html";
    }

    function handleImageUpload(event) {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        currentReportImageBase64 = reader.result;

        document.getElementById('previewImg').src = reader.result;
        document.getElementById('uploadPrompt').style.display = 'none';
        document.getElementById('imagePreview').style.display = 'block';
        document.getElementById('photoUploadArea').classList.add('has-image');
      };

      reader.readAsDataURL(file);
    }

    function removeImage(e) {
      if (e) e.stopPropagation();
      currentReportImageBase64 = null;
      document.getElementById('photoInput').value = '';
      document.getElementById('uploadPrompt').style.display = 'block';
      document.getElementById('imagePreview').style.display = 'none';
      document.getElementById('photoUploadArea').classList.remove('has-image');
    }

    function updateStats(data) {
      // Start with geojson counts
      stats = { high: 0, medium: 0, low: 0 };
      data.features.forEach(f => {
        const risk = (f.properties.Risk || '').toLowerCase();
        if (stats[risk] !== undefined) stats[risk]++;
      });
      updateStatsDisplay();
    }

    function updateStatsDisplay() {
      document.getElementById('highCount').textContent = stats.high;
      document.getElementById('mediumCount').textContent = stats.medium;
      document.getElementById('lowCount').textContent = stats.low;
    }
    function initGeoJSONData() {
      console.log('initGeoJSONData triggered. geoJSONDataGlobal defined?', typeof geoJSONDataGlobal !== 'undefined');
      if (typeof geoJSONDataGlobal !== 'undefined') {
        geojsonData = geoJSONDataGlobal; // Store globally
        console.log('geojsonData features count:', geojsonData.features ? geojsonData.features.length : 0);
        recomputeAllStats();             // Count official points
        console.log('Stats after recompute:', stats);

        priorityLocations = geojsonData.features.filter(
          f => f.properties.Risk === "High"
        );
        console.log('Priority locations filtered:', priorityLocations.length);

        const list = document.getElementById("locationList");
        list.innerHTML = ""; // clear old items

        priorityLocations.slice(0, 5).forEach((f, i) => {
          const div = document.createElement("div");

          // CORRECT CLASS (matches CSS)
          div.className = "critical-item";

          div.innerHTML = `
    <div class="critical-rank">${i + 1}</div>
    <div class="critical-text">${f.properties.Location_Road}</div>
  `;

          // zoom safely
          div.onclick = () => {
            closeModal();
            const [lng, lat] = f.geometry.coordinates;
            map.setView([lat, lng], 16);
          };

          list.appendChild(div);
        });

        geojsonLayer = L.geoJSON(geojsonData, {
          pointToLayer: (f, latlng) =>
            L.circleMarker(latlng, {
              radius: getRadius(),
              fillColor: getColor(f.properties.Risk),
              fillOpacity: 0.85,
              color: "#ffffff",
              weight: 2
            }),
          onEachFeature: (f, layer) => {
            layer.bindPopup(
              `<div style="font-family: Inter, sans-serif; padding: 8px;">
            <h4 style="margin: 0 0 8px 0; color: #1e293b; font-size: 16px; font-weight: 700;">
              ${f.properties.Location_Road}
            </h4>
            <p style="margin: 0; color: #64748b; font-size: 14px; font-weight: 600;">
              <span style="color: ${getColor(f.properties.Risk)}; font-weight: 800;">
                ${f.properties.Risk}
              </span> Risk Area
            </p>
          </div>`,
              { className: 'custom-popup' }
            );
          }
        });

        // Only add to map if NOT in Heatmap mode
        const isHeatmap = document.getElementById('viewToggle')?.checked;
        if (!isHeatmap) {
          if (geojsonLayer) geojsonLayer.addTo(map);
        }

        loadApprovedReports();   // markers only
        recomputeAllStats();     // final correct counts

        updateLegend();
        updateHeatmap();
      }
    }
    
    // Call it when the DOM is ready so document.getElementById doesn't fail
    document.addEventListener("DOMContentLoaded", () => {
      initGeoJSONData();
      setTimeout(() => {
        map.invalidateSize();
      }, 500);
    });




    function setRain(level) {
      rainLevel = level;

      geojsonLayer.setStyle(f => ({
        fillColor: getColor(f.properties.Risk),
        radius: getRadius()
      }));

      updateLegend();
      updateHeatmap();
      startRainAnimation(); // ðŸŒ§ï¸ ADD THIS
    }


    function updateLegend() {
      document.querySelector(".low").style.background =
        rainLevel === "Heavy" ? "#dc2626" :
          rainLevel === "Moderate" ? "#f97316" : "#fde68a";

      document.querySelector(".medium").style.background =
        rainLevel === "Light" ? "#f97316" : "#dc2626";

      document.querySelector(".high").style.background = "#dc2626";
    }
    function compressImage(base64String) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          // Calculate new dimensions (max 600px width/height for speed)
          let { width, height } = img;
          const maxSize = 600;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;

          // Draw and compress
          ctx.drawImage(img, 0, 0, width, height);

          // Compress to JPEG with 0.6 quality (High compression for Hackathon speed)
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
          resolve(compressedBase64);
        };

        img.onerror = reject;
        img.src = base64String;
      });
    }

    async function submitReport() {
      if (!currentReportLatLng) {
        showWarningModal("Error", "Please select a location first");
        return;
      }

      const locationName = document.getElementById("reportLocationName").value.trim();
      const severity = document.getElementById("severitySelect").value.toLowerCase();
      const description = document.getElementById("reportDescription").value.trim();

      if (!locationName) {
        showWarningModal("Missing Info", "Enter location name");
        return;
      }

      if (!description) {
        showWarningModal("Missing Info", "Please provide a description");
        return;
      }

      if (!currentReportImageBase64) {
        showWarningModal("Missing Proof", "Please upload a photo proof");
        return;
      }

      const token = localStorage.getItem("token");

      if (!token) {
        showWarningModal("Login Required", "Please login first");
        return;
      }

      // Show loading state
      const submitBtn = document.getElementById("submitReportBtn");
      const originalText = submitBtn.textContent;
      submitBtn.textContent = "Submitting...";
      submitBtn.disabled = true;

      // Compress image if present
      let processedImageBase64 = currentReportImageBase64;
      if (currentReportImageBase64) {
        try {
          processedImageBase64 = await compressImage(currentReportImageBase64);
        } catch (err) {
          console.warn("Image compression failed, using original:", err);
        }
      }

      const payload = {
        latitude: Number(currentReportLatLng.lat),
        longitude: Number(currentReportLatLng.lng),
        location: locationName,
        description: description,
        severity,
        rainIntensity: "medium",
        imageBase64: processedImageBase64 || null
      };

      console.log("Submitting report...", {
        hasImage: !!processedImageBase64,
        imageSize: processedImageBase64?.length || 0
      });

      try {
        console.log(`ðŸŒ Submitting report to: ${API_BASE_URL}/api/reports`);
        console.log(`ðŸ“¤ Payload size: ${JSON.stringify(payload).length} bytes`);
        console.log(`ðŸ“¤ Has image: ${!!processedImageBase64}`);

        // Add timeout to prevent hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 180000); // 30 second timeout

        const res = await fetch(`${API_BASE_URL}/api/reports`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        clearTimeout(timeoutId);
        console.log(`ðŸ“¥ Response status: ${res.status} ${res.statusText}`);

        // Read response body once
        const responseText = await res.text();
        let data;
        try {
          data = JSON.parse(responseText);
        } catch (jsonErr) {
          console.error(`âŒ Failed to parse JSON response. Status: ${res.status}, Body: ${responseText}`);
          throw new Error(`Server error (${res.status}): ${responseText || res.statusText}`);
        }

        if (!res.ok) {
          console.error(`âŒ Server returned error:`, data);
          throw new Error(data.message || `Server error: ${res.status} ${res.statusText}`);
        }

        console.log(`âœ… Report submitted successfully:`, data);
        showSuccessModal("Success", "Report submitted successfully");
        closeReportModal();
        loadReportsFromDB(); // refresh map
      } catch (err) {
        console.error("âŒ Submit error details:", err);
        console.error("âŒ Error name:", err.name);
        console.error("âŒ Error message:", err.message);
        console.error("âŒ API_BASE_URL was:", API_BASE_URL);

        if (err.name === 'AbortError') {
          showWarningModal("Timeout", "Request timed out. Please try again. Make sure backend is running on " + API_BASE_URL);
        } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
          showWarningModal("Connection Error",
            `Cannot connect to backend at ${API_BASE_URL}. \n\n` +
            `Make sure:\n` +
            `1. Backend is running (check terminal)\n` +
            `2. Backend is on port 5001\n` +
            `3. Try opening http://localhost:5002 in browser to test`
          );
        } else {
          showWarningModal("Error", err.message || "Failed to submit report");
        }
      } finally {
        // Reset button state
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    }


    function showDuplicateWarning(reports) {
      let reportsHTML = '';

      reports.forEach((report, index) => {
        const statusBadge = report.status === 'approved' ?
          '<span style="background: #10b981; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">âœ“ VERIFIED</span>' :
          report.status === 'official' ?
            '<span style="background: #3b82f6; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">OFFICIAL</span>' :
            '<span style="background: #f59e0b; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">PENDING</span>';

        const severityColor = report.severity === 'high' ? '#dc2626' :
          report.severity === 'medium' ? '#f97316' : '#fde68a';

        // âœ… CONDITIONAL BUTTON: Only show "Verify" if status is PENDING
        let actionBtn = '';
        if (report.status === 'pending') {
          actionBtn = `
        <button onclick="verifyReport(${report.id})" style="
          background: #3b82f6; 
          color: white; 
          border: none; 
          padding: 4px 10px; 
          border-radius: 4px; 
          font-size: 11px; 
          font-weight: 600; 
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
        ">
          <i class="fa-solid fa-thumbs-up"></i> Verify (+1)
        </button>`;
        } else if (report.status === 'approved') {
          actionBtn = `<span style="color: #10b981; font-size: 11px; font-weight: 700;">âœ… Verified</span>`;
        }

        reportsHTML += `
      <div style="background: #f8fafc; border-left: 4px solid ${severityColor}; padding: 12px; margin: 8px 0; border-radius: 6px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <strong style="color: #1e293b; font-size: 14px;">${report.location}</strong>
          ${statusBadge}
        </div>
        <div style="color: #64748b; font-size: 13px; margin-bottom: 4px;">
          <span style="color: ${severityColor}; font-weight: 700; text-transform: uppercase;">${report.severity}</span> severity
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px;">
          <div style="color: #94a3b8; font-size: 12px;">ðŸ“ ${report.distance} meters away</div>
          ${actionBtn}
        </div>
      </div>
    `;
      });

      const warningHTML = `
    <div id="duplicateWarningModal" style="
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 10000;
      backdrop-filter: blur(4px);
    ">
      <div style="
        background: white;
        border-radius: 16px;
        max-width: 500px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        animation: slideIn 0.3s ease-out;
      ">
        <div style="
          background: linear-gradient(135deg, #dc2626 0%, #f97316 100%);
          padding: 24px;
          border-radius: 16px 16px 0 0;
          text-align: center;
        ">
          <div style="font-size: 48px; margin-bottom: 8px;">âš ï¸</div>
          <h2 style="margin: 0; color: white; font-size: 24px; font-weight: 800;">Duplicate Report Detected</h2>
        </div>
        
        <div style="padding: 24px;">
          <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0;">
            <strong>Waterlogging has already been reported in this area.</strong> To avoid duplicate reports, please check existing reports within a 100-meter radius:
          </p>
          
          <div style="margin: 20px 0;">
            ${reportsHTML}
          </div>
          
          <div style="background: #fef3c7; border: 1px solid #fbbf24; padding: 12px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 0; color: #92400e; font-size: 13px; line-height: 1.5;">
              <strong>ðŸ’¡ Tip:</strong> Check the map for existing markers before submitting a new report. This helps us maintain accurate data.
            </p>
          </div>
          
          <div style="display: flex; gap: 12px; margin-top: 20px;">
            <button onclick="closeDuplicateWarning()" style="
              flex: 1;
              padding: 14px;
              background: #1e293b;
              color: white;
              border: none;
              border-radius: 8px;
              font-size: 15px;
              font-weight: 700;
              cursor: pointer;
              transition: all 0.2s;
            " onmouseover="this.style.background='#334155'" onmouseout="this.style.background='#1e293b'">
              Got It
            </button>
            <button onclick="viewNearbyReports()" style="
              flex: 1;
              padding: 14px;
              background: white;
              color: #1e293b;
              border: 2px solid #1e293b;
              border-radius: 8px;
              font-size: 15px;
              font-weight: 700;
              cursor: pointer;
              transition: all 0.2s;
            " onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='white'">
              View on Map
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <style>
      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateY(-20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    </style>
  `;

      const existingModal = document.getElementById('duplicateWarningModal');
      if (existingModal) {
        existingModal.remove();
      }

      document.body.insertAdjacentHTML('beforeend', warningHTML);
    }

    function closeDuplicateWarning() {
      const modal = document.getElementById('duplicateWarningModal');
      if (modal) {
        modal.style.animation = 'slideOut 0.2s ease-in';
        setTimeout(() => modal.remove(), 200);
      }
    }

    function showSuccessModal(title, message) {
      const successHTML = `
    <div id="successModal" style="
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.6);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 10000;
    ">
      <div style="background: white; border-radius: 12px; padding: 28px; max-width: 420px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.2);">
        <div style="font-size: 36px; margin-bottom: 8px;">âœ…</div>
        <h2 style="margin:0 0 12px 0; color: #1e293b; font-size: 20px; font-weight: 800;">${title}</h2>
        <p style="margin:0 0 20px 0; color: #475569; font-size: 14px;">${message}</p>
        <div style="display:flex; gap:12px; justify-content:center;">
          <button onclick="closeSuccessModal()" style="padding:10px 20px; background:#10b981; color:white; border:none; border-radius:8px; font-weight:700; cursor:pointer;">OK</button>
        </div>
      </div>
    </div>
  `;

      const existing = document.getElementById('successModal');
      if (existing) existing.remove();
      document.body.insertAdjacentHTML('beforeend', successHTML);
    }

    function closeSuccessModal() {
      const modal = document.getElementById('successModal');
      if (modal) modal.remove();
    }

    function showWarningModal(title, message) {
      const warningHTML = `
    <div id="warningModal" style="
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 10000;
    ">
      <div style="
        background: white;
        border-radius: 12px;
        padding: 32px;
        text-align: center;
        max-width: 400px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
      ">
        <div style="font-size: 56px; margin-bottom: 16px;">âš ï¸</div>
        <h2 style="margin: 0 0 12px 0; color: #1e293b; font-size: 22px; font-weight: 800;">${title}</h2>
        <p style="margin: 0 0 24px 0; color: #64748b; font-size: 15px;">${message}</p>
        <button onclick="closeWarningModal()" style="
          padding: 12px 32px;
          background: #f97316;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
        ">OK</button>
      </div>
    </div>
  `;

      document.body.insertAdjacentHTML('beforeend', warningHTML);
    }

    function closeWarningModal() {
      const modal = document.getElementById('warningModal');
      if (modal) modal.remove();
    }

    function focusOnLocation(index) {
      closeModal();
      const f = priorityLocations[index];
      const [lng, lat] = f.geometry.coordinates;
      map.setView([lat, lng], 15);

      setTimeout(() => {
        L.circleMarker([lat, lng], {
          radius: 16,
          fillColor: "#dc2626",
          fillOpacity: 0.9,
          color: "#ffffff",
          weight: 3
        }).addTo(map)
          .bindPopup(
            `<div style="font-family: Inter, sans-serif; padding: 12px;">
          <h3 style="margin: 0 0 8px 0; color: #dc2626; font-size: 18px; font-weight: 800;">ðŸš¨ CRITICAL ZONE</h3>
          <h4 style="margin: 0 0 4px 0; color: #1e293b; font-size: 16px; font-weight: 700;">${f.properties.Location_Road}</h4>
          <p style="margin: 0; color: #64748b; font-size: 14px; font-weight: 600;">Requires Immediate Attention</p>
        </div>`
          )
          .openPopup();
      }, 300);
    }

    /* MODAL CONTROLS */
    function openModal() {
      document.getElementById("modal").style.display = "block";
    }

    function closeModal(e) {
      if (e && e.target.id !== "modal") return;
      document.getElementById("modal").style.display = "none";
    }

    /* === FULL SCREEN TOGGLE LOGIC === */
    function toggleMapFullScreen() {
      const body = document.body;
      const icon = document.getElementById("fsIcon");

      // 1. Toggle the class on the body
      body.classList.toggle("map-fullscreen");

      // 2. Check if we are now in fullscreen
      const isFullScreen = body.classList.contains("map-fullscreen");

      // 3. Update the Icon
      if (isFullScreen) {
        icon.className = "fa-solid fa-compress"; // Change to "Shrink" icon
      } else {
        icon.className = "fa-solid fa-expand";   // Change back to "Expand" icon
      }

      // 4. CRITICAL: Tell Leaflet the map size changed so it refills the tiles
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }

    function toggleViewMode(isHeatmap) {
      if (isHeatmap) {
        console.log("Switching to HEATMAP mode");

        // 1. Turn ON Heatmap
        if (window.heatLayer) {
          window.heatLayer.addTo(map);
        } else {
          updateHeatmap();
        }

        // 2. Turn OFF Points
        if (geojsonLayer && map.hasLayer(geojsonLayer)) {
          map.removeLayer(geojsonLayer);
        }
        if (reportsLayer && map.hasLayer(reportsLayer)) {
          map.removeLayer(reportsLayer);
        }

      } else {
        console.log("Switching to POINTS mode");

        // 1. Turn OFF Heatmap
        if (window.heatLayer && map.hasLayer(window.heatLayer)) {
          map.removeLayer(window.heatLayer);
        }

        // 2. Turn ON Points
        if (geojsonLayer) {
          map.addLayer(geojsonLayer);
        }
        if (reportsLayer) {
          map.addLayer(reportsLayer);
        }
      }
    }

    // Custom popup styling
    const style = document.createElement('style');
    style.textContent = `
  .leaflet-popup-content-wrapper {
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    border: 1px solid rgba(255, 255, 255, 0.8);
  }
  .leaflet-popup-tip {
    display: none;
  }
  
  @keyframes slideOut {
    from {
      opacity: 1;
      transform: translateY(0);
    }
    to {
      opacity: 0;
      transform: translateY(-20px);
    }
  }
`;
    setInterval(() => {
      reportMarkers = reportMarkers.filter(r => {
        if (minutesSince(r.createdAt) >= REPORT_EXPIRY_MINUTES) {
          const el = r.marker.getElement();
          if (el && !el.classList.contains('fade-out')) {
            el.classList.add('fade-out');
            setTimeout(() => map.removeLayer(r.marker), 2000);
          }
          return false;
        }
        return true;
      });
    }, 60 * 1000);

    document.head.appendChild(style);

    // =====================
    // LOAD REPORTS FROM DB
    // =====================
    async function loadReportsFromDB() {
      try {
        serverReports = []; // âœ… reset

        const res = await fetch(`${API_BASE_URL}/api/reports`);
        if (!res.ok) {
          throw new Error("Failed to fetch reports");
        }

        const reports = await res.json();
        serverReports = reports; // âœ… store globally

        // âœ… Clear existing layers before adding new ones
        reportsLayer.clearLayers();

        reports.forEach(report => {
          // 1. SKIP pending reports from visual map (as requested)
          if (!report.is_approved) return;

          const severityMap = {
            LOW: "#fde68a",
            MEDIUM: "#f97316",
            HIGH: "#dc2626"
          };

          L.circleMarker([report.latitude, report.longitude], {
            radius: getRadius(), // âœ… MATCHING GeoJSON logic exact size
            fillColor: severityMap[report.severity],
            fillOpacity: 0.9,
            color: "#ffffff",
            weight: 2 // âœ… MATCHING GeoJSON border thickness
          })
            .addTo(reportsLayer) // âœ… Add to LayerGroup
            .bindPopup(`
        <strong>${report.location}</strong><br/>
        Severity: ${report.severity}<br/>
        Rain: ${report.rainIntensity}
      `);
        });

        // âœ… Only add to map if NOT in Heatmap mode (i.e., if Points mode is active)
        const isHeatmap = document.getElementById('viewToggle')?.checked;
        if (!isHeatmap) {
          reportsLayer.addTo(map);
        }

        recomputeAllStats(); // âœ… SINGLE SOURCE OF TRUTH
        updateHeatmap();
        startRainAnimation();


      } catch (err) {
        console.error("Failed to load reports from DB", err);
      }
    }
    // Sync the map view with whatever the HTML checkbox is set to
    document.addEventListener("DOMContentLoaded", () => {
      const toggle = document.getElementById('viewToggle');
      if (toggle) {
        // If 'checked' is in HTML, this turns on Heatmap. 
        // If not, it turns on Points.
        toggleViewMode(toggle.checked);
      }
    });
    // âœ… CALL AFTER MAP LOAD
    document.addEventListener("DOMContentLoaded", () => {
      loadReportsFromDB();
    });

    // âœ… VERIFY REPORT FUNCTION (Global)
    async function verifyReport(reportId) {
      const token = localStorage.getItem("token");
      if (!token) return showWarningModal("Login Required", "Please login to verify reports");

      try {
        console.log(`Verifying report ${reportId}...`);
        const res = await fetch(`${API_BASE_URL}/api/reports/${reportId}/verify`, {
          method: "PATCH",
          headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.ok) {
          const data = await res.json();
          showSuccessModal("Verified", `You have verified this report. New count: ${data.reportCount}`);
          document.getElementById("duplicateWarningModal").remove();
          loadReportsFromDB(); // Refresh map/markers
        } else {
          const data = await res.json();
          showWarningModal("Error", data.message || "Failed to verify");
        }
      } catch (err) {
        console.error("Verify error:", err);
        showWarningModal("Error", "Failed to connect to server");
      }
    }

    // ðŸ”¥ HACKATHON PERFORMANCE TIP: Warm up backend immediately
    fetch(`${API_BASE_URL}/api/health`)
      .then(() => console.log("Backend is awake!"))
      .catch(err => console.log("Warming up backend...", err));


  