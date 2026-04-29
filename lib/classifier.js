const GENDERIZE_URL = "https://api.genderize.io";
const UPSTREAM_TIMEOUT_MS = 10000;

function jsonResponse(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.end(JSON.stringify(payload));
}

function getNameFromQuery(query) {
  if (!Object.prototype.hasOwnProperty.call(query, "name")) {
    return { ok: false, statusCode: 400, message: "Missing or empty name parameter" };
  }

  if (Array.isArray(query.name)) {
    return { ok: false, statusCode: 422, message: "name is not a string" };
  }

  if (typeof query.name !== "string") {
    return { ok: false, statusCode: 422, message: "name is not a string" };
  }

  const name = query.name.trim();
  if (!name) {
    return { ok: false, statusCode: 400, message: "Missing or empty name parameter" };
  }

  return { ok: true, name };
}

async function fetchGenderizePrediction(name) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const url = new URL(GENDERIZE_URL);
    url.searchParams.set("name", name);

    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      const error = new Error("Genderize API request failed");
      error.statusCode = 502;
      throw error;
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function processPrediction(raw) {
  const sampleSize = Number(raw.count ?? 0);

  if (raw.gender === null || sampleSize === 0) {
    return {
      ok: false,
      statusCode: 422,
      message: "No prediction available for the provided name"
    };
  }

  const probability = Number(raw.probability);
  return {
    ok: true,
    data: {
      name: raw.name,
      gender: raw.gender,
      probability,
      sample_size: sampleSize,
      is_confident: probability >= 0.7 && sampleSize >= 100,
      processed_at: `${new Date().toISOString().split(".")[0]}Z`
    }
  };
}

async function classifyName(query) {
  const parsed = getNameFromQuery(query);
  if (!parsed.ok) {
    return parsed;
  }

  const rawPrediction = await fetchGenderizePrediction(parsed.name);
  return processPrediction(rawPrediction);
}

function handleOptions(req, res) {
  res.statusCode = 204;
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.end();
}

async function handleClassifyRequest(req, res, query) {
  if (req.method === "OPTIONS") {
    handleOptions(req, res);
    return;
  }

  if (req.method !== "GET") {
    jsonResponse(res, 405, { status: "error", message: "Method not allowed" });
    return;
  }

  try {
    const result = await classifyName(query);
    if (!result.ok) {
      jsonResponse(res, result.statusCode, { status: "error", message: result.message });
      return;
    }

    jsonResponse(res, 200, { status: "success", data: result.data });
  } catch (error) {
    const isAbort = error && error.name === "AbortError";
    const statusCode = isAbort ? 502 : error.statusCode || 500;
    const message = statusCode === 502 ? "Upstream service failure" : "Internal server error";
    jsonResponse(res, statusCode, { status: "error", message });
  }
}

module.exports = {
  classifyName,
  handleClassifyRequest,
  processPrediction
};
