function createValidationError(message) {
    const error = new Error(message);
    error.statusCode = 400;
    error.expose = true;
    return error;
}

function noQueryParameters(req, res, next) {
    if (Object.keys(req.query).length > 0) {
        return next(createValidationError("Query parameters are not supported"));
    }

    return next();
}

function noRequestBody(req, res, next) {
    const body = req.body;
    const hasBody = body !== undefined
        && body !== null
        && (
            typeof body !== "object"
            || (Array.isArray(body) ? body.length > 0 : Object.keys(body).length > 0)
        );

    if (hasBody) {
        return next(createValidationError("Request body is not supported"));
    }

    return next();
}

module.exports = {
    noQueryParameters,
    noRequestBody
};
