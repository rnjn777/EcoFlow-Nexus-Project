async function main() {
  const API_BASE_URL = "http://localhost:5002";
  const uniqueEmail = `testuser_${Date.now()}@test.com`;

  console.log(`1. Registering new user: ${uniqueEmail}`);
  let res = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Integration Test User",
      email: uniqueEmail,
      password: "user123",
      role: "USER"
    })
  });

  if (!res.ok) {
    console.error("Registration failed:", res.status, await res.text());
    return;
  }

  console.log("2. Logging in...");
  res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: uniqueEmail,
      password: "user123",
      role: "USER"
    })
  });

  if (!res.ok) {
    console.error("Login failed:", res.status, await res.text());
    return;
  }

  const { token } = await res.json();
  console.log("Logged in successfully. Token obtained.");

  // A tiny valid 1x1 red PNG base64 image data URI
  const tinyPngBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

  console.log("3. Submitting report with image...");
  res = await fetch(`${API_BASE_URL}/api/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({
      latitude: 28.6139,
      longitude: 77.2090,
      location: "Integration Test Location",
      severity: "MEDIUM",
      rainIntensity: "medium",
      imageBase64: tinyPngBase64
    })
  });

  console.log("Status:", res.status);
  const data = await res.json();
  console.log("Response data:", JSON.stringify(data, null, 2));
}

main().catch(console.error);
