function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err && err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Malformed JSON payload"
        });
    }

    const statusCode = Number.isInteger(err && err.statusCode)
        ? err.statusCode
        : Number.isInteger(err && err.status)
            ? err.status
            : 500;

    if (statusCode >= 400 && statusCode < 500) {
        const publicMessage = err && err.expose && typeof err.message === "string"
            ? err.message
            : "The request could not be processed";

        return res.status(statusCode).json({
            success: false,
            message: publicMessage
        });
    }

    console.error("Unhandled application error:", err);

    return res.status(500).json({
        success: false,
        message: "An unexpected server error occurred"
    });
}

module.exports = errorHandler;
