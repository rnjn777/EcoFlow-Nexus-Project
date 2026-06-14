async function main() {
  const API_BASE_URL = "http://localhost:5002";
  const uniqueEmail = `testuser_${Date.now()}@test.com`;

  // 1. Fetch the flooded street image from Unsplash and convert to base64
  console.log("Downloading flooded image from Unsplash...");
  const imageUrl = "https://images.unsplash.com/photo-1547683905-f686c993aae5?w=640";
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) {
    console.error("Failed to download image");
    return;
  }
  const arrayBuffer = await imgRes.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64Image = `data:image/jpeg;base64,${buffer.toString("base64")}`;
  console.log("Image successfully converted to base64.");

  // 2. Register new user
  console.log(`Registering new user: ${uniqueEmail}`);
  let res = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Flooded Test User",
      email: uniqueEmail,
      password: "user123",
      role: "USER"
    })
  });

  if (!res.ok) {
    console.error("Registration failed:", res.status, await res.text());
    return;
  }

  // 3. Login
  console.log("Logging in...");
  res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: uniqueEmail,
      password: "user123",
      role: "USER"
    })
  });

  const { token } = await res.json();
  console.log("Logged in successfully. Token obtained.");

  // 4. Submit report
  console.log("Submitting waterlogging report with flooded image...");
  res = await fetch(`${API_BASE_URL}/api/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({
      latitude: 28.6139,
      longitude: 77.2090,
      location: "Integration Test Flooded Location",
      severity: "HIGH",
      rainIntensity: "heavy",
      imageBase64: base64Image
    })
  });

  console.log("Status:", res.status);
  const data = await res.json();
  
  // Truncate base64 image data in console output for readability
  const displayData = { ...data };
  if (displayData.image && displayData.image.startsWith('data:')) {
    displayData.image = displayData.image.substring(0, 100) + '...[truncated]';
  }
  if (displayData.processed_image && displayData.processed_image.startsWith('data:')) {
    displayData.processed_image = displayData.processed_image.substring(0, 100) + '...[truncated]';
  }
  console.log("Response data (summarized):", JSON.stringify(displayData, null, 2));
}

main().catch(console.error);
