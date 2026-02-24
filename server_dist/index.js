// server/index.ts
import express from "express";

// server/routes.ts
import { createServer } from "node:http";

// server/lib/googleSheets.ts
import { google } from "googleapis";
var connectionSettings;
async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY ? "repl " + process.env.REPL_IDENTITY : process.env.WEB_REPL_RENEWAL ? "depl " + process.env.WEB_REPL_RENEWAL : null;
  if (!xReplitToken) {
    throw new Error("X_REPLIT_TOKEN not found for repl/depl");
  }
  connectionSettings = await fetch(
    "https://" + hostname + "/api/v2/connection?include_secrets=true&connector_names=google-sheet",
    {
      headers: {
        "Accept": "application/json",
        "X_REPLIT_TOKEN": xReplitToken
      }
    }
  ).then((res) => res.json()).then((data) => data.items?.[0]);
  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;
  if (!connectionSettings || !accessToken) {
    throw new Error("Google Sheet not connected");
  }
  return accessToken;
}
async function getUncachableGoogleSheetClient() {
  const accessToken = await getAccessToken();
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });
  return google.sheets({ version: "v4", auth: oauth2Client });
}
async function exportFleetToGoogleSheets(data) {
  const sheets = await getUncachableGoogleSheetClient();
  const spreadsheet = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: `${data.fleetName} - Fleet Report - ${(/* @__PURE__ */ new Date()).toLocaleDateString()}`
      },
      sheets: [
        { properties: { title: "Vehicles" } },
        { properties: { title: "Service Logs" } },
        { properties: { title: "Members" } },
        { properties: { title: "Cost Summary" } }
      ]
    }
  });
  const spreadsheetId = spreadsheet.data.spreadsheetId;
  const createdSheets = spreadsheet.data.sheets || [];
  const vehiclesSheetId = createdSheets[0]?.properties?.sheetId ?? 0;
  const serviceLogsSheetId = createdSheets[1]?.properties?.sheetId ?? 1;
  const membersSheetId = createdSheets[2]?.properties?.sheetId ?? 2;
  const vehicleHeaders = ["Name", "Year", "Make", "Model", "VIN", "Type", "Odometer", "Unit", "Status", "Assigned Driver", "Last Updated"];
  const vehicleRows = data.vehicles.map((v) => [
    v.name,
    v.year,
    v.make,
    v.model,
    v.vin,
    v.type,
    v.odometer,
    v.odometerUnit,
    v.isActive ? "Active" : "Inactive",
    v.assignedDriver || "",
    v.lastUpdated
  ]);
  const logHeaders = ["Vehicle", "Service Type", "Date", "Odometer", "Unit", "Cost", "Vendor", "Category", "Notes"];
  const logRows = data.serviceLogs.map((l) => [
    l.vehicleName,
    l.serviceType,
    l.date,
    l.odometer,
    l.odometerUnit,
    l.cost,
    l.vendor || "",
    l.category || "",
    l.notes || ""
  ]);
  const memberHeaders = ["Name", "Email", "Role", "Joined", "Assigned Vehicles"];
  const memberRows = data.members.map((m) => [
    m.name,
    m.email,
    m.role,
    m.joinedAt,
    m.assignedVehicles
  ]);
  const costRows = [
    ["Cost Summary"],
    [""],
    ["Monthly Total", `$${data.costSummary.monthlyTotal.toFixed(2)}`],
    ["YTD Total", `$${data.costSummary.ytdTotal.toFixed(2)}`],
    [""],
    ["Category Breakdown"],
    ...Object.entries(data.costSummary.categoryBreakdown).map(([cat, amount]) => [cat, `$${amount.toFixed(2)}`])
  ];
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: [
        {
          range: "Vehicles!A1",
          values: [vehicleHeaders, ...vehicleRows]
        },
        {
          range: "Service Logs!A1",
          values: [logHeaders, ...logRows]
        },
        {
          range: "Members!A1",
          values: [memberHeaders, ...memberRows]
        },
        {
          range: "Cost Summary!A1",
          values: costRows
        }
      ]
    }
  });
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          repeatCell: {
            range: { sheetId: vehiclesSheetId, startRowIndex: 0, endRowIndex: 1 },
            cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.9, blue: 0.9 } } },
            fields: "userEnteredFormat(textFormat,backgroundColor)"
          }
        },
        {
          repeatCell: {
            range: { sheetId: serviceLogsSheetId, startRowIndex: 0, endRowIndex: 1 },
            cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.9, blue: 0.9 } } },
            fields: "userEnteredFormat(textFormat,backgroundColor)"
          }
        },
        {
          repeatCell: {
            range: { sheetId: membersSheetId, startRowIndex: 0, endRowIndex: 1 },
            cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.9, blue: 0.9 } } },
            fields: "userEnteredFormat(textFormat,backgroundColor)"
          }
        }
      ]
    }
  });
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
}

// server/lib/placesApi.ts
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  if (distance < 0.1) {
    return `${Math.round(distance * 5280)} ft`;
  }
  return `${distance.toFixed(1)} mi`;
}
async function searchNearbyPlaces(lat, lng, query) {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.log("Google API key not configured, returning sample data");
    return getSamplePlaces(query);
  }
  try {
    const radius = 16093;
    const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&location=${lat},${lng}&radius=${radius}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      console.error("Google Places API error:", data.status, data.error_message);
      return getSamplePlaces(query);
    }
    const places = [];
    for (const place of data.results?.slice(0, 10) || []) {
      const placeDetails = await getPlaceDetails(place.place_id, apiKey);
      places.push({
        id: place.place_id,
        name: place.name,
        address: place.formatted_address,
        phone: placeDetails?.phone,
        rating: place.rating,
        distance: place.geometry?.location ? calculateDistance(lat, lng, place.geometry.location.lat, place.geometry.location.lng) : void 0,
        isOpen: place.opening_hours?.open_now
      });
    }
    return places.length > 0 ? places : getSamplePlaces(query);
  } catch (error) {
    console.error("Error fetching places:", error);
    return getSamplePlaces(query);
  }
}
async function getPlaceDetails(placeId, apiKey) {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=formatted_phone_number&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.status === "OK" && data.result) {
      return {
        phone: data.result.formatted_phone_number
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching place details:", error);
    return null;
  }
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
import { google as google2 } from "googleapis";
var connectionSettings2;
async function getAccessToken2() {
  if (connectionSettings2 && connectionSettings2.settings.expires_at && new Date(connectionSettings2.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings2.settings.access_token;
  }
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY ? "repl " + process.env.REPL_IDENTITY : process.env.WEB_REPL_RENEWAL ? "depl " + process.env.WEB_REPL_RENEWAL : null;
  if (!xReplitToken) {
    throw new Error("X_REPLIT_TOKEN not found for repl/depl");
  }
  connectionSettings2 = await fetch(
    "https://" + hostname + "/api/v2/connection?include_secrets=true&connector_names=google-calendar",
    {
      headers: {
        "Accept": "application/json",
        "X_REPLIT_TOKEN": xReplitToken
      }
    }
  ).then((res) => res.json()).then((data) => data.items?.[0]);
  const accessToken = connectionSettings2?.settings?.access_token || connectionSettings2.settings?.oauth?.credentials?.access_token;
  if (!connectionSettings2 || !accessToken) {
    throw new Error("Google Calendar not connected");
  }
  return accessToken;
}
async function getUncachableGoogleCalendarClient() {
  const accessToken = await getAccessToken2();
  const oauth2Client = new google2.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });
  return google2.calendar({ version: "v3", auth: oauth2Client });
}
async function createMaintenanceReminder(reminder) {
  const calendar = await getUncachableGoogleCalendarClient();
  const dateStr = reminder.dueDate.toISOString().split("T")[0];
  let description = `Vehicle: ${reminder.vehicleName}
Service: ${reminder.serviceType}`;
  if (reminder.dueMileage) {
    description += `
Due at: ${reminder.dueMileage.toLocaleString()} ${reminder.odometerUnit || "mi"}`;
  }
  if (reminder.notes) {
    description += `

Notes: ${reminder.notes}`;
  }
  description += "\n\n-- Created by DriveIQ";
  const event = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: `[DriveIQ] ${reminder.serviceType} - ${reminder.vehicleName}`,
      description,
      start: {
        date: dateStr
      },
      end: {
        date: dateStr
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: "popup", minutes: 1440 },
          // 1 day before
          { method: "popup", minutes: 10080 }
          // 1 week before
        ]
      }
    }
  });
  return event.data.id || "";
}
async function syncMaintenanceReminders(reminders) {
  const results = {
    created: 0,
    errors: []
  };
  for (const reminder of reminders) {
    try {
      await createMaintenanceReminder(reminder);
      results.created++;
    } catch (error) {
      results.errors.push(`Failed to create reminder for ${reminder.vehicleName} - ${reminder.serviceType}: ${error.message}`);
    }
  }
  return results;
}
async function listDriveIQEvents() {
  const calendar = await getUncachableGoogleCalendarClient();
  const now = /* @__PURE__ */ new Date();
  const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1e3);
  const sixMonthsFromNow = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1e3);
  const response = await calendar.events.list({
    calendarId: "primary",
    timeMin: oneMonthAgo.toISOString(),
    timeMax: sixMonthsFromNow.toISOString(),
    q: "[DriveIQ]",
    singleEvents: true,
    orderBy: "startTime"
  });
  return (response.data.items || []).map((event) => ({
    id: event.id || "",
    summary: event.summary || "",
    date: event.start?.date || event.start?.dateTime || ""
  }));
}
async function deleteMaintenanceReminder(eventId) {
  const calendar = await getUncachableGoogleCalendarClient();
  await calendar.events.delete({
    calendarId: "primary",
    eventId
  });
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
        return res.sendFile(webIndexPath);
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
