const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../server");

async function withTestServer(run) {
    const server = await new Promise((resolve) => {
        const listeningServer = app.listen(0, "127.0.0.1", () => {
            resolve(listeningServer);
        });
    });

    const address = server.address();

    try {
        await run(`http://127.0.0.1:${address.port}`);
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    }
}

test("API routes reject unsupported query parameters consistently", async () => {
    await withTestServer(async (baseUrl) => {
        const invalidRequests = [
            ["GET", "/api/circuit/execute?unexpected=value"],
            ["GET", "/api/circuit/status?unexpected=value"],
            ["POST", "/api/circuit/failure/on?unexpected=value"],
            ["POST", "/api/circuit/failure/off?unexpected=value"],
            ["GET", "/api/history?unexpected=value"],
            ["GET", "/api/analytics?unexpected=value"]
        ];

        for (const [method, path] of invalidRequests) {
            const response = await fetch(`${baseUrl}${path}`, { method });

            assert.equal(response.status, 400, `${method} ${path}`);
            assert.deepEqual(await response.json(), {
                success: false,
                message: "Query parameters are not supported"
            });
        }
    });
});

test("Failure-toggle routes reject non-empty request bodies", async () => {
    await withTestServer(async (baseUrl) => {
        for (const path of ["/api/circuit/failure/on", "/api/circuit/failure/off"]) {
            const requests = [
                {
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ enabled: true })
                },
                {
                    headers: { "Content-Type": "text/plain" },
                    body: "enabled=true"
                }
            ];

            for (const request of requests) {
                const response = await fetch(`${baseUrl}${path}`, {
                    method: "POST",
                    ...request
                });

                assert.equal(response.status, 400);
                assert.deepEqual(await response.json(), {
                    success: false,
                    message: "Request body is not supported"
                });
            }
        }
    });
});

test("Routes preserve valid calls without unsupported inputs", async () => {
    await withTestServer(async (baseUrl) => {
        const statusResponse = await fetch(`${baseUrl}/api/circuit/status`);
        assert.equal(statusResponse.status, 200);
        assert.equal(typeof (await statusResponse.json()).state, "string");

        const enableResponse = await fetch(`${baseUrl}/api/circuit/failure/on`, {
            method: "POST"
        });
        assert.equal(enableResponse.status, 200);
        assert.equal((await enableResponse.json()).success, true);

        const disableResponse = await fetch(`${baseUrl}/api/circuit/failure/off`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}"
        });
        assert.equal(disableResponse.status, 200);
        assert.equal((await disableResponse.json()).success, true);
    });
});
