
const Request = require("../models/Request");

// Get recent request history
const getRequestHistory = async (req, res) => {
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
        res.status(500).json({
            success: false,
            message: "Unable to fetch request history",
            error: error.message
        });
    }
};

module.exports = { getRequestHistory };
