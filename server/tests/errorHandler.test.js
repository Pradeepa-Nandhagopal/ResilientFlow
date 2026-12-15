const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const errorHandler = require("../middleware/errorHandler");

async function withTestServer(configure, run) {
    const app = express();
    app.use(express.json());
    configure(app);
    app.use(errorHandler);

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

test("Malformed JSON returns a consistent 400 JSON response", async () => {
    await withTestServer(
        (app) => {
            app.post("/test", (req, res) => res.status(200).json(req.body));
        },
        async (baseUrl) => {
            const response = await fetch(`${baseUrl}/test`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{invalid"
            });

            assert.equal(response.status, 400);
            assert.deepEqual(await response.json(), {
                success: false,
                message: "Malformed JSON payload"
            });
        }
    );
});

test("Unexpected errors return a generic 500 response without stack details", async () => {
    const originalConsoleError = console.error;
    console.error = () => {};

    try {
        await withTestServer(
            (app) => {
                app.get("/test", () => {
                    throw new Error("Sensitive internal failure");
                });
            },
            async (baseUrl) => {
                const response = await fetch(`${baseUrl}/test`);
                const body = await response.text();

                assert.equal(response.status, 500);
                assert.deepEqual(JSON.parse(body), {
                    success: false,
                    message: "An unexpected server error occurred"
                });
                assert.equal(body.includes("Sensitive internal failure"), false);
                assert.equal(body.includes("at "), false);
            }
        );
    } finally {
        console.error = originalConsoleError;
    }
});

test("Database-like errors do not expose MongoDB details", async () => {
    const originalConsoleError = console.error;
    console.error = () => {};

    try {
        await withTestServer(
            (app) => {
                app.get("/test", (req, res, next) => {
                    const error = new Error("MongoServerError: mongodb://secret-host");
                    error.name = "MongoServerError";
                    next(error);
                });
            },
            async (baseUrl) => {
                const response = await fetch(`${baseUrl}/test`);
                const body = await response.text();

                assert.equal(response.status, 500);
                assert.equal(body.includes("MongoServerError"), false);
                assert.equal(body.includes("mongodb://"), false);
                assert.deepEqual(JSON.parse(body), {
                    success: false,
                    message: "An unexpected server error occurred"
                });
            }
        );
    } finally {
        console.error = originalConsoleError;
    }
});

test("Exposed 4xx errors preserve their safe public message", async () => {
    await withTestServer(
        (app) => {
            app.get("/test", (req, res, next) => {
                const error = new Error("Invalid request identifier");
                error.status = 400;
                error.expose = true;
                next(error);
            });
        },
        async (baseUrl) => {
            const response = await fetch(`${baseUrl}/test`);

            assert.equal(response.status, 400);
            assert.deepEqual(await response.json(), {
                success: false,
                message: "Invalid request identifier"
            });
        }
    );
});

test("Non-exposed 4xx errors use a generic public message", async () => {
    await withTestServer(
        (app) => {
            app.get("/test", (req, res, next) => {
                const error = new Error("Internal constraint detail");
                error.statusCode = 422;
                next(error);
            });
        },
        async (baseUrl) => {
            const response = await fetch(`${baseUrl}/test`);

            assert.equal(response.status, 422);
            assert.deepEqual(await response.json(), {
                success: false,
                message: "The request could not be processed"
            });
        }
    );
});
