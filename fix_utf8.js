const fs = require('fs');
const cp1252 = {
  0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
  0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91,
  0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98,
  0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F
};

function fixMojibake(str) {
  let isMojibake = false;
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 256) {
      bytes.push(code);
      if (code > 127) isMojibake = true;
    } else if (cp1252[code] !== undefined) {
      bytes.push(cp1252[code]);
      isMojibake = true;
    } else {
      const buf = Buffer.from(str.charAt(i), 'utf8');
      for (const b of buf) bytes.push(b);
    }
  }
  
  if (!isMojibake) return str;
  try {
    const fixed = Buffer.from(bytes).toString('utf8');
    if (fixed.includes('\uFFFD')) return str; 
    return fixed;
  } catch (e) {
    return str;
  }
}

['e:/git/EcoFlow-Nexus/water_logging-main/frontend/index.html', 'e:/git/EcoFlow-Nexus/water_logging-main/frontend/map.html', 'e:/git/EcoFlow-Nexus/ecoflow_nexus.html', 'e:/git/EcoFlow-Nexus/water_logging-main/frontend/admin.html'].forEach(file => {
  if (fs.existsSync(file)) {
    const orig = fs.readFileSync(file, 'utf8');
    const fixed = fixMojibake(orig);
    if (orig !== fixed) {
      fs.writeFileSync(file, fixed, 'utf8');
      console.log('Fixed:', file);
    }
  }
});
