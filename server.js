const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const INQUIRIES_FILE = path.join(DATA_DIR, "inquiries.json");
const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY_BYTES = 16 * 1024;
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request body is too large"), { status: 413 }));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON"), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

async function saveInquiry(inquiry) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let inquiries = [];
  try {
    inquiries = JSON.parse(await fs.readFile(INQUIRIES_FILE, "utf8"));
    if (!Array.isArray(inquiries)) {
      throw new Error("Inquiry data must be an array");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  inquiries.push(inquiry);
  await fs.writeFile(INQUIRIES_FILE, `${JSON.stringify(inquiries, null, 2)}\n`, "utf8");
}

async function serveStatic(pathname, response) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: "Invalid URL path" });
    return;
  }

  const routePages = {
    "/": "/index.html",
    "/story": "/story.html",
    "/wines": "/wines.html",
    "/visit": "/visit.html",
  };
  const requestedPath = routePages[decodedPath] || decodedPath;
  const filePath = path.resolve(PUBLIC_DIR, `.${requestedPath}`);
  if (!filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  try {
    const contents = await fs.readFile(filePath);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(contents);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "EISDIR") {
      sendJson(response, 404, { error: "Not found" });
      return;
    }
    throw error;
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/inquiries") {
      const body = await readJsonBody(request);
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        sendJson(response, 400, { error: "A JSON object is required" });
        return;
      }
      if (body.website) {
        sendJson(response, 201, { message: "Thank you. Your visit request is on its way." });
        return;
      }

      const name = typeof body.name === "string" ? body.name.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const date = typeof body.date === "string" ? body.date.trim() : "";
      const guests = Number(body.guests);
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const errors = {};

      if (name.length < 2 || name.length > 100) errors.name = "Please enter your name.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        errors.email = "Please enter a valid email address.";
      }
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = "Please choose a valid date.";
      if (!Number.isInteger(guests) || guests < 1 || guests > 12) {
        errors.guests = "Choose between 1 and 12 guests.";
      }
      if (message.length > 1000) errors.message = "Your note must be 1,000 characters or fewer.";

      if (Object.keys(errors).length) {
        sendJson(response, 422, { error: "Please check the form and try again.", fields: errors });
        return;
      }

      await saveInquiry({
        id: crypto.randomUUID(),
        name,
        email,
        date: date || null,
        guests,
        message,
        createdAt: new Date().toISOString(),
      });
      sendJson(response, 201, { message: "Thank you. Your visit request is on its way." });
      return;
    }

    if (request.method === "GET" && !url.pathname.startsWith("/api/")) {
      await serveStatic(url.pathname, response);
      return;
    }

    sendJson(response, 404, { error: "Not found" });
  } catch (error) {
    if (response.headersSent || response.destroyed) return;
    if (error.status) {
      sendJson(response, error.status, { error: error.message });
      return;
    }
    console.error("Request failed:", error);
    sendJson(response, 500, { error: "Something went wrong. Please try again later." });
  }
});

server.listen(PORT, () => {
  console.log(`Klino Wine Palace is running at http://localhost:${PORT}`);
});
