
const Request = require("../models/Request");
const breaker = require("../services/circuitBreaker");
const bulkhead = require("../services/bulkhead");

const getAnalytics = async (req, res) => {
    try {
        const totalRequests = await Request.countDocuments();

        const successfulRequests = await Request.countDocuments({
            status: "SUCCESS"
        });

        const failedRequests = await Request.countDocuments({
            status: "FAILED"
        });

        const responseStats = await Request.aggregate([
            {
                $group: {
                    _id: null,
                    averageResponseTime: {
                        $avg: "$responseTime"
                    }
                }
            }
        ]);

        const successRate = totalRequests > 0
            ? Number(
                ((successfulRequests / totalRequests) * 100).toFixed(2)
            )
            : 0;

        const averageResponseTime = responseStats.length > 0
            ? Number(responseStats[0].averageResponseTime.toFixed(2))
            : 0;

        const circuitState = breaker.opened
            ? "OPEN"
            : breaker.halfOpen
                ? "HALF-OPEN"
                : "CLOSED";

        res.status(200).json({
            success: true,
            analytics: {
                totalRequests,
                successfulRequests,
                failedRequests,
                successRate,
                averageResponseTime
            },
            circuitState,
            failureSimulationEnabled: breaker.getFailureMode(),
            bulkhead: bulkhead.getStats()
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve analytics",
            error: error.message
        });
    }
};

module.exports = { getAnalytics };
