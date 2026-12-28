"use strict";

function formatError(requestId) {
  return {
    error: "Upstream unavailable",
    requestId,
  };
}

module.exports = { formatError };
