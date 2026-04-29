const http = require("http");
const { URL } = require("url");
const { handleClassifyRequest } = require("./lib/classifier");

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  if (requestUrl.pathname !== "/api/classify") {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.end(JSON.stringify({ status: "error", message: "Route not found" }));
    return;
  }

  const query = {};
  for (const [key, value] of requestUrl.searchParams.entries()) {
    if (Object.prototype.hasOwnProperty.call(query, key)) {
      query[key] = Array.isArray(query[key]) ? [...query[key], value] : [query[key], value];
    } else {
      query[key] = value;
    }
  }

  await handleClassifyRequest(req, res, query);
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
