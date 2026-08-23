// server.js
const express = require("express");
const { createDeviceRouter } = require("./src/infrastructure/device.routes");
const { DeviceQueryService } = require("./src/application/DeviceQueryService");

/**
 * Synchronous data loading on startup.
 *
 * For a dataset of this size (25,000 records), loading into RAM is highly efficient
 * and avoids asynchronous I/O overhead on every request. If this were a real database,
 * we would inject a Repository pattern here instead of raw JSON arrays.
 */
const devicesData = require("./data/devices.json");
const locationsData = require("./data/locations.json");

const app = express();
const PORT = process.env.PORT || 3000;

// Read the FLAKY environment variable to simulate network instability[cite: 1, 2].
const FLAKY = process.env.FLAKY === "1";

// Instantiate the domain service once (Singleton approach for the lifespan of the Node process).
const deviceQueryService = new DeviceQueryService(devicesData, locationsData);

app.use(express.json());

/**
 * Artificial Latency & Flaky Middleware[cite: 1, 2].
 *
 * This simulates real-world conditions (400ms delay and a 15% failure rate if FLAKY=1).
 * It is deliberately placed before our routes so that all incoming requests are subjected
 * to these conditions, forcing us to handle race conditions and retry-logic cleanly in the Angular frontend.
 */
app.use((req, res, next) => {
  setTimeout(() => {
    if (FLAKY && Math.random() < 0.15) {
      return res.status(500).json({
        error: { code: "flaky_error", message: "Simulated server crash" },
      });
    }
    next();
  }, 400);
});

// Mount the router
const deviceRouter = createDeviceRouter(deviceQueryService);
app.use("/api/devices", deviceRouter);

app.listen(PORT, () => {
  console.log(`🚀 FleetBoard API running on http://localhost:${PORT}`);
  if (FLAKY) {
    console.warn("⚠️  FLAKY mode enabled (15% simulated 500 errors)");
  }
});
