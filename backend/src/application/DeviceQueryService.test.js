// src/application/DeviceQueryService.test.js
const { DeviceQueryService, ValidationError } = require("./DeviceQueryService");

describe("DeviceQueryService", () => {
  let service;

  // Minimal mock data setup. We don't need 25,000 records to test logic.
  const mockDevices = [
    {
      id: "d1",
      name: "Sensor Alpha",
      serial: "S-001",
      status: "online",
      locationId: "loc1",
    },
    {
      id: "d2",
      name: "Sensor Beta",
      serial: "S-002",
      status: "offline",
      locationId: "loc2",
    },
    {
      id: "d3",
      name: "Alpha Gateway",
      serial: "G-003",
      status: "online",
      locationId: "loc1",
    },
  ];

  const mockLocations = [
    { id: "loc1", name: "Basement" },
    { id: "loc2", name: "Roof" },
  ];

  beforeEach(() => {
    // Instantiate a fresh service before each test to ensure test isolation
    service = new DeviceQueryService(mockDevices, mockLocations);
  });

  describe("Happy Path: Querying and Filtering", () => {
    it("should filter by search term, map the locationName correctly, and apply pagination", () => {
      // Act: Search for "alpha"
      const result = service.query({ q: "alpha", page: 1, pageSize: 10 });

      // Assert
      expect(result.total).toBe(2); // Sensor Alpha & Alpha Gateway
      expect(result.items).toHaveLength(2);

      // Verify O(1) location mapping worked
      expect(result.items[0].locationName).toBe("Basement");
    });
  });

  describe("Edge Cases & Error Handling (Ticket 9 & Ticket 4)", () => {
    it("should throw a ValidationError if an unknown sort field is provided", () => {
      // Act & Assert
      // We wrap the call in a function so Jest can catch the thrown error.
      // This fulfills the requirement to not crash or silently ignore bad inputs[cite: 1, 2].
      expect(() => {
        service.query({ sort: "unknown_field" });
      }).toThrow(ValidationError);

      try {
        service.query({ sort: "unknown_field" });
      } catch (error) {
        expect(error.code).toBe("invalid_query");
        expect(error.message).toContain("unknown sort field");
      }
    });

    it("should throw a ValidationError if page is less than 1", () => {
      expect(() => {
        service.query({ page: -1 });
      }).toThrow(ValidationError);
    });
  });
});
