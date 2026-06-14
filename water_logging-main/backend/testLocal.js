import http from "http";

function makeRequest(method, path, body = null, token = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: "localhost",
            port: 5001,
            path: path,
            method: method,
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (token) {
            options.headers["Authorization"] = `Bearer ${token}`;
        }

        const req = http.request(options, (res) => {
            let data = "";
            res.on("data", (chunk) => {
                data += chunk;
            });
            res.on("end", () => {
                try {
                    // Try parsing JSON, but fallback to text if it's an error page
                    const parsed = JSON.parse(data);
                    resolve({
                        status: res.statusCode,
                        data: parsed
                    });
                } catch {
                    resolve({
                        status: res.statusCode,
                        data: data
                    });
                }
            });
        });

        req.on("error", reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

async function testLocalLogin() {
    console.log("🔵 Testing Local Login (localhost:5001)...");

    try {
        const res = await makeRequest("POST", "/api/auth/login", {
            email: "admin@test.com",
            password: "admin123"
        });

        console.log(`Status: ${res.status}`);
        console.log("Response:", JSON.stringify(res.data, null, 2));

    } catch (err) {
        console.error("❌ Request Failed:", err.message);
    }
}

testLocalLogin();
