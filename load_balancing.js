const express = require('express');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Random IP generator (Provided Code Component 1)
function generateRandomIP() {
   return Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join(".");
}

// Identify which node received the request (Provided Code Component 2)
function identifyNode(ip, selectedNode) {
   console.log(`Incoming IP: ${ip} -> Routed to: ${selectedNode}`);
}

// --- Load Balancer System Setup ---

// List of nodes with initial configurations (Bonus: Weighted routing & Health)
let nodes = [
   { name: "Node-A", weight: 1, healthy: true },
   { name: "Node-B", weight: 2, healthy: true }, // Node-B gets more traffic due to higher weight
   { name: "Node-C", weight: 1, healthy: true }
];

// Metrics (Bonus: Simple metrics dashboard)
const metrics = {
   totalRequests: 0,
   requestsPerNode: {
      "Node-A": 0,
      "Node-B": 0,
      "Node-C": 0
   },
   rateLimitedRequests: 0
};

// Rate Limiting Logic (Bonus: Rate Limiting)
const rateLimits = {};
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute window
const MAX_REQUESTS_PER_IP = 10;

function isRateLimited(ip) {
   const now = Date.now();
   if (!rateLimits[ip]) {
      rateLimits[ip] = { count: 1, firstRequest: now };
      return false;
   }

   if (now - rateLimits[ip].firstRequest > RATE_LIMIT_WINDOW_MS) {
      rateLimits[ip] = { count: 1, firstRequest: now }; // reset window
      return false;
   }

   rateLimits[ip].count++;
   return rateLimits[ip].count > MAX_REQUESTS_PER_IP;
}

// --- Core Feature: Proper Required Algorithm (Consistent Hashing) ---
// Ensures an IP always reaches the same node even if nodes change
const VIRTUAL_NODES_MULTIPLIER = 100;
let hashRing = [];

function hashString(str) {
   return crypto.createHash('md5').update(str).digest('hex');
}

function buildHashRing() {
   hashRing = [];
   for (const node of nodes) {
      if (!node.healthy) continue;

      // Virtual nodes based on weight
      const virtualNodes = VIRTUAL_NODES_MULTIPLIER * node.weight;
      for (let i = 0; i < virtualNodes; i++) {
         const virtualNodeIdentifier = `${node.name}-VN-${i}`;
         const hash = hashString(virtualNodeIdentifier);
         hashRing.push({ hash, name: node.name });
      }
   }
   // Sort the ring to allow binary-search-like traversal
   hashRing.sort((a, b) => a.hash.localeCompare(b.hash));
}

// Initial ring build
buildHashRing();

// Core Feature: Redesigned Load Balancer Function
function LoadBalancer(ip) {
   if (hashRing.length === 0) {
      console.error("No healthy nodes available!");
      return null;
   }

   const ipHash = hashString(ip);

   // Find the first virtual node with a hash >= ipHash
   let selectedNode = hashRing[0].name; // Default to first (wrap-around)
   for (let i = 0; i < hashRing.length; i++) {
      if (hashRing[i].hash >= ipHash) {
         selectedNode = hashRing[i].name;
         break;
      }
   }

   // Keep this code to identify which node received the request
   identifyNode(ip, selectedNode);
   return selectedNode;
}

// Simulate incoming traffic (from provided code, modified for testing)
function simulateTraffic(requestCount = 5) {
   console.log(`\n--- Running Internal Simulation for ${requestCount} requests ---`);
   for (let i = 0; i < requestCount; i++) {
      const ip = generateRandomIP();
      LoadBalancer(ip);
   }
   console.log(`--- Simulation Complete ---\n`);
}

// --- Express App Configuration ---
app.use(express.json());

// Routes

// 1. Request Endpoint (Acts as the entry point for the load balancer)
app.get('/api/request', (req, res) => {
   // Allows sending a specific IP via query parameter or generates a random one
   const ip = req.query.ip || generateRandomIP();

   // Rate Limiting Check
   if (isRateLimited(ip)) {
      metrics.rateLimitedRequests++;
      console.log(`Rate limit exceeded for IP: ${ip}`);
      return res.status(429).json({ error: "Too Many Requests", message: "Rate limit exceeded for this IP", ip });
   }

   const targetNode = LoadBalancer(ip);

   if (!targetNode) {
      return res.status(503).json({ error: "Service Unavailable", message: "No healthy nodes to handle the request" });
   }

   // Update Metrics
   metrics.totalRequests++;
   metrics.requestsPerNode[targetNode] = (metrics.requestsPerNode[targetNode] || 0) + 1;

   res.json({
      message: "Request successfully routed",
      ip: ip,
      routedTo: targetNode
   });
});

// 2. Metrics Endpoint
app.get('/api/metrics', (req, res) => {
   res.json(metrics);
});

// 3. Node Management (Health check updates, weights)
app.get('/api/nodes', (req, res) => {
   res.json(nodes);
});

app.post('/api/nodes', (req, res) => {
   const { name, weight, healthy } = req.body;
   const node = nodes.find(n => n.name === name);

   if (node) {
      if (weight !== undefined) node.weight = weight;
      if (healthy !== undefined) node.healthy = healthy;

      // Rebuild hash ring if node properties change
      buildHashRing();
      res.json({ message: "Node updated successfully", node });
   } else {
      res.status(404).json({ error: "Node not found" });
   }
});

// 4. Simple Dashboard Page
app.get('/', (req, res) => {
   res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Load Balancer Dashboard</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; background-color: #f0f2f5; color: #333; }
                .container { max-width: 800px; margin: 0 auto; }
                h1 { text-align: center; color: #2c3e50; }
                .card { background: white; padding: 20px; margin-bottom: 20px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
                button { background-color: #3498db; color: white; border: none; padding: 10px 15px; border-radius: 5px; cursor: pointer; font-size: 14px; margin-right: 10px; margin-top: 10px;}
                button:hover { background-color: #2980b9; }
                .btn-fixed { background-color: #2ecc71; }
                .btn-fixed:hover { background-color: #27ae60; }
                pre { background: #2c3e50; color: #ecf0f1; padding: 15px; border-radius: 5px; overflow-x: auto; }
                .flex-row { display: flex; justify-content: space-between; align-items: center; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Load Balancer Control Panel</h1>
                
                <div class="card">
                    <div class="flex-row">
                        <h2>Traffic Simulator</h2>
                    </div>
                    <p>Send requests to test the load balancer routing logic. Consistent hashing ensures the same IP maps to the same node!</p>
                    <button onclick="sendRequest()">Send Random Request</button>
                    <button class="btn-fixed" onclick="sendRequest('192.168.1.50')">Send from Fixed IP (192.168.1.50)</button>
                    <pre id="requestResult">Awaiting request...</pre>
                </div>
                
                <div class="card">
                    <div class="flex-row">
                        <h2>System Metrics</h2>
                        <button onclick="fetchMetrics()">Refresh Metrics</button>
                    </div>
                    <pre id="metricsDisplay">Loading...</pre>
                </div>
                
                <div class="card">
                    <h2>Node Status (Health & Weights)</h2>
                    <pre id="nodesDisplay">Loading...</pre>
                </div>
            </div>

            <script>
                async function sendRequest(ip) {
                    let url = '/api/request';
                    if (ip) url += '?ip=' + ip;
                    try {
                        const res = await fetch(url);
                        const data = await res.json();
                        document.getElementById('requestResult').innerText = JSON.stringify(data, null, 2);
                        fetchMetrics();
                    } catch (e) {
                        document.getElementById('requestResult').innerText = 'Error: ' + e.message;
                    }
                }
                
                async function fetchMetrics() {
                    try {
                        const resMetrics = await fetch('/api/metrics');
                        const metrics = await resMetrics.json();
                        document.getElementById('metricsDisplay').innerText = JSON.stringify(metrics, null, 2);
                        
                        const resNodes = await fetch('/api/nodes');
                        const nodes = await resNodes.json();
                        document.getElementById('nodesDisplay').innerText = JSON.stringify(nodes, null, 2);
                    } catch (e) {
                        console.error('Error fetching data', e);
                    }
                }
                
                // Initial load
                fetchMetrics();
            </script>
        </body>
        </html>
    `);
});

// Run the initial requested simulation locally in console before server starts
simulateTraffic(10);

// Start the server
app.listen(PORT, () => {
   console.log(`Load Balancer Server running at http://localhost:${PORT}`);
   console.log(`Access the Dashboard at http://localhost:${PORT}/`);
});
