
const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
    {
        endpoint: {
            type: String,
            required: true
        },

        method: {
            type: String,
            default: "GET"
        },

        status: {
            type: String,
            enum: ["SUCCESS", "FAILED"],
            required: true
        },

        statusCode: {
            type: Number,
            required: true
        },

        responseTime: {
            type: Number,
            required: true
        },

        circuitState: {
            type: String,
            enum: ["CLOSED", "OPEN", "HALF-OPEN"],
            required: true
        },

        errorMessage: {
            type: String,
            default: null

        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Request", requestSchema);
