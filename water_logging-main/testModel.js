async function main() {
  const DETECTOR_URL = "http://localhost:8000/detect_url";
  const testImageUrl = "https://images.unsplash.com/photo-1547683905-f686c993aae5?w=640";

  console.log("Sending request to detector...");
  const res = await fetch(DETECTOR_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image_url: testImageUrl })
  });

  console.log("Status:", res.status);
  const data = await res.json();
  console.log("Response data:", JSON.stringify(data, null, 2));
}

main().catch(console.error);
