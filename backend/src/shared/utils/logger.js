function createLogger(sink = console) {
  function write(level, event, meta = {}) {
    const payload =
      typeof event === "string" ? JSON.stringify({ event, ...meta }) : JSON.stringify(event);

    if (typeof sink[level] === "function") {
      sink[level](payload);
    }
  }

  return {
    info: (event, meta) => write("info", event, meta),
    error: (event, meta) => write("error", event, meta),
  };
}

module.exports = { createLogger };
