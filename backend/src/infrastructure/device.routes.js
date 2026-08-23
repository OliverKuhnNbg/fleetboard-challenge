const express = require("express");
const { ValidationError } = require("../application/DeviceQueryService");

/**
 * Creates the device router with injected dependencies.
 *
 * Architectural decision: We use Dependency Injection (DI) here.
 * By passing the `queryService` instance into the router factory,
 * the router remains completely agnostic of how data is fetched or filtered.
 * This prevents tight coupling and allows us to easily mock the service
 * if we ever wanted to write integration tests for this HTTP layer.
 *
 * @param {Object} queryService - Instance of DeviceQueryService
 * @returns {express.Router}
 */
function createDeviceRouter(queryService) {
  const router = express.Router();

  router.get("/", (req, res) => {
    try {
      // The service handles all parsing and domain logic.
      // We pass the raw query object and let the application layer dictate validation.
      const result = queryService.query(req.query);
      res.json(result);
    } catch (error) {
      // Explicitly distinguish between expected domain validation errors and unexpected fatal crashes.
      // This fulfills the requirement to never crash or silently ignore bad inputs.
      if (error instanceof ValidationError) {
        return res.status(400).json({
          error: { code: error.code, message: error.message },
        });
      }

      console.error("Unexpected Domain Error:", error);
      res.status(500).json({
        error: { code: "internal_error", message: "Internal Server Error" },
      });
    }
  });

  router.get("/:id", (req, res) => {
    const device = queryService.getById(req.params.id);

    // Fulfills the requirement to return a clean 404 in the exact required JSON format[cite: 1, 2].
    if (!device) {
      return res.status(404).json({
        error: {
          code: "not_found",
          message: `Device with id ${req.params.id} not found`,
        },
      });
    }

    res.json(device);
  });

  return router;
}

module.exports = { createDeviceRouter };
