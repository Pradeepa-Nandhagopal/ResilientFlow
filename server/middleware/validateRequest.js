
function createValidationError(message) {
    const error = new Error(message);
    error.statusCode = 400;
    error.expose = true;
    return error;
}

function noQueryParameters(req, res, next) {
    if (Object.keys(req.query).length > 0) {
        return next(
            createValidationError("Query parameters are not supported")
        );
    }

    return next();
}

function noRequestBody(req, res, next) {
    const body = req.body;

    const hasBody = body !== undefined
        && body !== null
        && (
            typeof body !== "object"
            || (Array.isArray(body)
                ? body.length > 0
                : Object.keys(body).length > 0)
        );

    if (hasBody) {
        return next(
            createValidationError("Request body is not supported")
        );
    }

    return next();
}

// Validate simulation configuration
function validateSimulationConfig(req, res, next) {
    const { enabled, failureRate, responseDelay } = req.body || {};

    if (
        typeof enabled !== "boolean" ||
        !Number.isFinite(failureRate) ||
        failureRate < 0 ||
        failureRate > 100 ||
        !Number.isInteger(responseDelay) ||
        responseDelay < 0 ||
        responseDelay > 4000
    ) {
        return next(
            createValidationError(
                "Invalid simulation configuration"
            )
        );
    }

    const allowedFields = ["enabled", "failureRate", "responseDelay"];

    if (
        Object.keys(req.body).length !== allowedFields.length ||
        Object.keys(req.body).some(field => !allowedFields.includes(field))
    ) {
        return next(
            createValidationError(
                "Only enabled, failureRate and responseDelay are allowed"
            )
        );
    }

    return next();
}

module.exports = {
    noQueryParameters,
    noRequestBody,
    validateSimulationConfig
};
