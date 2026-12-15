
const Request = require("../models/Request");

// Get recent request history
const getRequestHistory = async (req, res, next) => {
    try {
        const requests = await Request.find()
            .sort({ createdAt: -1 })
            .limit(100);

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });

    } catch (error) {
        next(error);
    }
};

module.exports = { getRequestHistory };
