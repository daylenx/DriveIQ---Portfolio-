// server/index.ts
import express from "express";

// server/routes.ts
import { createServer } from "node:http";

// server/lib/googleSheets.ts
async function exportFleetToGoogleSheets(data) {
  const fakeId = "demo-spreadsheet-" + Date.now();
  console.log(`[Demo Mode] Would export fleet "${data.fleetName}" to Google Sheets`);
  return `https://docs.google.com/spreadsheets/d/${fakeId}`;
}

// server/lib/placesApi.ts
async function searchNearbyPlaces(lat, lng, query) {
  console.log(`[Demo Mode] Returning sample places for query "${query}" near ${lat},${lng}`);
  return getSamplePlaces(query);
}
function getSamplePlaces(query) {
  const queryLower = query.toLowerCase();
  const isTow = queryLower.includes("tow");
  const isHeavyDuty = queryLower.includes("semi") || queryLower.includes("heavy duty") || queryLower.includes("commercial");
  const isDiesel = queryLower.includes("diesel") || queryLower.includes("truck repair");
  if (isTow) {
    if (isHeavyDuty) {
      return [
        {
          id: "sample-hd-1",
          name: "Big Rig Towing & Recovery",
          address: "500 Truckers Way",
          phone: "(555) 800-SEMI",
          rating: 4.7,
          distance: "3.5 mi",
          isOpen: true
        },
        {
          id: "sample-hd-2",
          name: "Commercial Fleet Towing",
          address: "750 Highway 66",
          phone: "(555) 700-8888",
          rating: 4.9,
          distance: "5.2 mi",
          isOpen: true
        },
        {
          id: "sample-hd-3",
          name: "Heavy Duty Recovery Services",
          address: "1200 Industrial Blvd",
          phone: "(555) 600-HAUL",
          rating: 4.6,
          distance: "7.1 mi",
          isOpen: true
        }
      ];
    }
    return [
      {
        id: "sample-1",
        name: "Quick Tow Service",
        address: "123 Main St",
        phone: "(555) 123-4567",
        rating: 4.5,
        distance: "2.3 mi",
        isOpen: true
      },
      {
        id: "sample-2",
        name: "24/7 Emergency Towing",
        address: "456 Oak Ave",
        phone: "(555) 987-6543",
        rating: 4.8,
        distance: "3.1 mi",
        isOpen: true
      },
      {
        id: "sample-3",
        name: "City Tow & Recovery",
        address: "789 Pine Blvd",
        phone: "(555) 456-7890",
        rating: 4.2,
        distance: "4.7 mi",
        isOpen: false
      }
    ];
  }
  if (isDiesel || isHeavyDuty) {
    return [
      {
        id: "sample-diesel-1",
        name: "Diesel Truck Center",
        address: "800 Trucker Lane",
        phone: "(555) 900-DSEL",
        rating: 4.8,
        distance: "4.2 mi",
        isOpen: true
      },
      {
        id: "sample-diesel-2",
        name: "Commercial Truck Repair",
        address: "950 Fleet Service Rd",
        phone: "(555) 850-TRUK",
        rating: 4.6,
        distance: "5.8 mi",
        isOpen: true
      },
      {
        id: "sample-diesel-3",
        name: "Big Rig Mechanics",
        address: "1100 Highway Service Center",
        phone: "(555) 777-SEMI",
        rating: 4.9,
        distance: "6.5 mi",
        isOpen: false
      }
    ];
  }
  return [
    {
      id: "sample-1",
      name: "AutoCare Express",
      address: "100 Mechanic Way",
      phone: "(555) 111-2222",
      rating: 4.7,
      distance: "1.8 mi",
      isOpen: true
    },
    {
      id: "sample-2",
      name: "Precision Auto Repair",
      address: "200 Service Road",
      phone: "(555) 333-4444",
      rating: 4.4,
      distance: "2.5 mi",
      isOpen: true
    },
    {
      id: "sample-3",
      name: "Hometown Garage",
      address: "300 Repair Lane",
      phone: "(555) 555-6666",
      rating: 4.9,
      distance: "3.9 mi",
      isOpen: false
    }
  ];
}

// server/lib/googleCalendar.ts
async function createMaintenanceReminder(reminder) {
  const fakeId = "demo-event-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  console.log(`[Demo Mode] Would create calendar reminder: ${reminder.serviceType} for ${reminder.vehicleName}`);
  return fakeId;
}
async function syncMaintenanceReminders(reminders) {
  console.log(`[Demo Mode] Would sync ${reminders.length} reminders to Google Calendar`);
  return {
    created: reminders.length,
    errors: []
  };
}
async function listDriveIQEvents() {
  console.log("[Demo Mode] Would list DriveIQ calendar events");
  return [
    {
      id: "demo-event-001",
      summary: "[DriveIQ] Oil Change - Daily Driver",
      date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1e3).toISOString().split("T")[0]
    },
    {
      id: "demo-event-002",
      summary: "[DriveIQ] Tire Rotation - Weekend Warrior",
      date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1e3).toISOString().split("T")[0]
    }
  ];
}
async function deleteMaintenanceReminder(eventId) {
  console.log(`[Demo Mode] Would delete calendar event: ${eventId}`);
}

// server/routes.ts
async function registerRoutes(app2) {
  app2.get("/api/places/nearby", async (req, res) => {
    try {
      const { lat, lng, query } = req.query;
      if (!lat || !lng || !query) {
        return res.status(400).json({ error: "lat, lng, and query are required" });
      }
      const places = await searchNearbyPlaces(
        parseFloat(lat),
        parseFloat(lng),
        query
      );
      res.json({ places });
    } catch (error) {
      console.error("Error searching places:", error);
      res.status(500).json({
        error: error.message || "Failed to search nearby places"
      });
    }
  });
  app2.post("/api/fleet/export-to-sheets", async (req, res) => {
    try {
      const data = req.body;
      if (!data.fleetName) {
        return res.status(400).json({ error: "Fleet name is required" });
      }
      const spreadsheetUrl = await exportFleetToGoogleSheets(data);
      res.json({ success: true, url: spreadsheetUrl });
    } catch (error) {
      console.error("Error exporting to Google Sheets:", error);
      res.status(500).json({
        error: error.message || "Failed to export to Google Sheets"
      });
    }
  });
  app2.post("/api/calendar/sync-reminders", async (req, res) => {
    try {
      const { reminders } = req.body;
      if (!reminders || !Array.isArray(reminders)) {
        return res.status(400).json({ error: "reminders array is required" });
      }
      const parsedReminders = reminders.map((r) => ({
        ...r,
        dueDate: new Date(r.dueDate)
      }));
      const result = await syncMaintenanceReminders(parsedReminders);
      res.json({ success: true, ...result });
    } catch (error) {
      console.error("Error syncing to Google Calendar:", error);
      res.status(500).json({
        error: error.message || "Failed to sync to Google Calendar"
      });
    }
  });
  app2.post("/api/calendar/create-reminder", async (req, res) => {
    try {
      const reminder = req.body;
      if (!reminder.vehicleName || !reminder.serviceType || !reminder.dueDate) {
        return res.status(400).json({ error: "vehicleName, serviceType, and dueDate are required" });
      }
      const eventId = await createMaintenanceReminder({
        ...reminder,
        dueDate: new Date(reminder.dueDate)
      });
      res.json({ success: true, eventId });
    } catch (error) {
      console.error("Error creating calendar reminder:", error);
      res.status(500).json({
        error: error.message || "Failed to create calendar reminder"
      });
    }
  });
  app2.get("/api/calendar/events", async (_req, res) => {
    try {
      const events = await listDriveIQEvents();
      res.json({ events });
    } catch (error) {
      console.error("Error listing calendar events:", error);
      res.status(500).json({
        error: error.message || "Failed to list calendar events"
      });
    }
  });
  app2.delete("/api/calendar/events/:eventId", async (req, res) => {
    try {
      const { eventId } = req.params;
      if (!eventId) {
        return res.status(400).json({ error: "eventId is required" });
      }
      await deleteMaintenanceReminder(eventId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting calendar event:", error);
      res.status(500).json({
        error: error.message || "Failed to delete calendar event"
      });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/index.ts
import * as fs from "fs";
import * as path from "path";
var app = express();
var log = console.log;
function setupCors(app2) {
  app2.use((req, res, next) => {
    const origins = /* @__PURE__ */ new Set();
    if (process.env.REPLIT_DEV_DOMAIN) {
      origins.add(`https://${process.env.REPLIT_DEV_DOMAIN}`);
    }
    if (process.env.REPLIT_DOMAINS) {
      process.env.REPLIT_DOMAINS.split(",").forEach((d) => {
        origins.add(`https://${d.trim()}`);
      });
    }
    const origin = req.header("origin");
    if (origin && origins.has(origin)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
      );
      res.header("Access-Control-Allow-Headers", "Content-Type");
      res.header("Access-Control-Allow-Credentials", "true");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });
}
function setupBodyParsing(app2) {
  app2.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(express.urlencoded({ extended: false }));
}
function setupRequestLogging(app2) {
  app2.use((req, res, next) => {
    const start = Date.now();
    const path2 = req.path;
    let capturedJsonResponse = void 0;
    const originalResJson = res.json;
    res.json = function(bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
    res.on("finish", () => {
      if (!path2.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path2} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    });
    next();
  });
}
function getAppName() {
  try {
    const appJsonPath = path.resolve(process.cwd(), "app.json");
    const appJsonContent = fs.readFileSync(appJsonPath, "utf-8");
    const appJson = JSON.parse(appJsonContent);
    return appJson.expo?.name || "App Landing Page";
  } catch {
    return "App Landing Page";
  }
}
function serveExpoManifest(platform, res) {
  const manifestPath = path.resolve(
    process.cwd(),
    "static-build",
    platform,
    "manifest.json"
  );
  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: `Manifest not found for platform: ${platform}` });
  }
  res.setHeader("expo-protocol-version", "1");
  res.setHeader("expo-sfv-version", "0");
  res.setHeader("content-type", "application/json");
  const manifest = fs.readFileSync(manifestPath, "utf-8");
  res.send(manifest);
}
function serveLandingPage({
  req,
  res,
  landingPageTemplate,
  appName
}) {
  const forwardedProto = req.header("x-forwarded-proto");
  const protocol = forwardedProto || req.protocol || "https";
  const forwardedHost = req.header("x-forwarded-host");
  const host = forwardedHost || req.get("host");
  const baseUrl = `${protocol}://${host}`;
  const expsUrl = `${host}`;
  log(`baseUrl`, baseUrl);
  log(`expsUrl`, expsUrl);
  const html = landingPageTemplate.replace(/BASE_URL_PLACEHOLDER/g, baseUrl).replace(/EXPS_URL_PLACEHOLDER/g, expsUrl).replace(/APP_NAME_PLACEHOLDER/g, appName);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
function configureExpoAndLanding(app2) {
  const templatePath = path.resolve(
    process.cwd(),
    "server",
    "templates",
    "landing-page.html"
  );
  const landingPageTemplate = fs.readFileSync(templatePath, "utf-8");
  const appName = getAppName();
  const supportPath = path.resolve(process.cwd(), "server", "templates", "support.html");
  const supportPage = fs.readFileSync(supportPath, "utf-8");
  app2.get("/support", (_req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.send(supportPage);
  });
  const webDistPath = path.resolve(process.cwd(), "dist", "web");
  const hasWebBuild = fs.existsSync(path.join(webDistPath, "index.html"));
  log("Serving static Expo files with dynamic manifest routing");
  if (hasWebBuild) {
    log("Web build detected at dist/web - serving web app to browsers");
  }
  app2.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    const platform = req.header("expo-platform");
    if (platform && (platform === "ios" || platform === "android")) {
      if (req.path === "/" || req.path === "/manifest") {
        return serveExpoManifest(platform, res);
      }
    }
    if (req.path === "/manifest") {
      return next();
    }
    next();
  });
  const faviconFiles = {
    "/favicon.ico": { file: "favicon.ico", type: "image/x-icon" },
    "/favicon-32x32.png": { file: "favicon-32x32.png", type: "image/png" },
    "/favicon-16x16.png": { file: "favicon-16x16.png", type: "image/png" },
    "/apple-touch-icon.png": { file: "apple-touch-icon.png", type: "image/png" },
    "/android-chrome-192x192.png": { file: "android-chrome-192x192.png", type: "image/png" },
    "/android-chrome-512x512.png": { file: "android-chrome-512x512.png", type: "image/png" },
    "/site.webmanifest": { file: "site.webmanifest", type: "application/manifest+json" }
  };
  for (const [route, info] of Object.entries(faviconFiles)) {
    app2.get(route, (_req, res) => {
      const filePath = path.resolve(process.cwd(), "assets", "images", info.file);
      if (fs.existsSync(filePath)) {
        res.setHeader("Content-Type", info.type);
        res.setHeader("Cache-Control", "public, max-age=86400");
        res.sendFile(filePath);
      } else {
        res.status(404).end();
      }
    });
  }
  app2.use("/assets", express.static(path.resolve(process.cwd(), "assets")));
  app2.use(express.static(path.resolve(process.cwd(), "static-build")));
  if (hasWebBuild) {
    app2.use(express.static(webDistPath));
    app2.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      const platform = req.header("expo-platform");
      if (platform && (platform === "ios" || platform === "android")) {
        return next();
      }
      const webIndexPath = path.join(webDistPath, "index.html");
      if (fs.existsSync(webIndexPath)) {
        let html = fs.readFileSync(webIndexPath, "utf-8");
        const faviconTags = `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
    <link rel="manifest" href="/site.webmanifest">`;
        html = html.replace(
          /<link rel="icon" href="\/favicon\.ico" \/>/,
          faviconTags
        );
        res.setHeader("Content-Type", "text/html");
        return res.send(html);
      }
      next();
    });
  } else {
    app2.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      const platform = req.header("expo-platform");
      if (platform && (platform === "ios" || platform === "android")) {
        return next();
      }
      return serveLandingPage({
        req,
        res,
        landingPageTemplate,
        appName
      });
    });
  }
  log("Expo routing: Checking expo-platform header on / and /manifest");
}
function setupErrorHandler(app2) {
  app2.use((err, _req, res, _next) => {
    const error = err;
    const status = error.status || error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
}
(async () => {
  setupCors(app);
  setupBodyParsing(app);
  setupRequestLogging(app);
  configureExpoAndLanding(app);
  const server = await registerRoutes(app);
  setupErrorHandler(app);
  const PORT = process.env.PORT || 5e3;
  app.listen(PORT, "0.0.0.0", () => {
    log(`express server serving on port ${PORT}`);
  });
})();
