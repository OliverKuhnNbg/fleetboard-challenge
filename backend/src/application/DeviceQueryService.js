/**
 * Custom error class to distinguish validation errors from internal server errors.
 * This ensures we can return a clean 400 Bad Request instead of crashing.
 */
class ValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ValidationError";
    this.code = code;
  }
}

class DeviceQueryService {
  /**
   * @param {Array} devices - Raw device data
   * @param {Array} locations - Raw location data
   */
  constructor(devices, locations) {
    this.devices = devices;

    // Optimization: Pre-compute a lookup map for O(1) location resolution.
    // This is crucial for maintaining predictable memory usage and latency
    // when paginating or sorting large datasets under load.
    this.locationMap = new Map(locations.map((loc) => [loc.id, loc.name]));

    this.validSortFields = ["name", "battery", "lastSeen", "status"];
  }

  /**
   * Executes the query logic completely decoupled from the Express/HTTP layer.
   */
  query(params = {}) {
    // 1. Parse & Validate Inputs
    const page = parseInt(params.page, 10) || 1;
    const pageSize = parseInt(params.pageSize, 10) || 25;
    const sortField = params.sort || "name";
    const sortDir = (params.dir || "asc").toLowerCase();

    if (page < 1) {
      throw new ValidationError("invalid_query", "page must be >= 1");
    }
    if (pageSize < 1 || pageSize > 100) {
      throw new ValidationError(
        "invalid_query",
        "pageSize must be between 1 and 100",
      );
    }
    if (!this.validSortFields.includes(sortField)) {
      throw new ValidationError(
        "invalid_query",
        `unknown sort field: ${sortField}`,
      );
    }

    // 2. Filter & Search
    let result = this.devices;

    if (params.q) {
      const searchTerm = params.q.toLowerCase();
      result = result.filter((d) => {
        // Defensive check: Falls name oder serial fehlen, fallen wir auf einen leeren String zurück
        const nameMatch = (d.name || "").toLowerCase().includes(searchTerm);
        const serialMatch = (d.serial || "").toLowerCase().includes(searchTerm);
        return nameMatch || serialMatch;
      });
    }

    if (params.status) {
      // Ensure array to support multiple status filters
      const statuses = Array.isArray(params.status)
        ? params.status
        : [params.status];
      result = result.filter((d) => statuses.includes(d.status));
    }

    if (params.locationId) {
      // Ensure array to support multiple location filters as requested
      const locIds = Array.isArray(params.locationId)
        ? params.locationId
        : [params.locationId];
      result = result.filter((d) => locIds.includes(d.locationId));
    }

    // 3. Sort (Avoid mutating the original array by spreading into a new one)
    result = [...result].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (typeof valA === "string") {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }

      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    // 4. Paginate
    const total = result.length;
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = result.slice(startIndex, startIndex + pageSize);

    // 5. Map Data (Inject locationName into the final DTO)
    const items = paginatedItems.map((device) => ({
      ...device,
      locationName: this.locationMap.get(device.locationId) || "Unknown",
    }));

    return {
      items,
      page,
      pageSize,
      total,
    };
  }

  /**
   * Retrieves a single device by ID and maps the location.
   */
  getById(id) {
    const device = this.devices.find((d) => d.id === id);
    if (!device) return null;

    return {
      ...device,
      locationName: this.locationMap.get(device.locationId) || "Unknown",
    };
  }
}

module.exports = { DeviceQueryService, ValidationError };
