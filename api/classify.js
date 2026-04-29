const { handleClassifyRequest } = require("../lib/classifier");

module.exports = async function handler(req, res) {
  await handleClassifyRequest(req, res, req.query || {});
};
