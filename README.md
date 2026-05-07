# Load Balancer Project
Submitted by - Angad aheer (NIT Delhi)
This repository contains a backend project implementing a load balancer in Node.js/Express. It replaces a simple random selection algorithm with a **Consistent Hashing** algorithm. This ensures that an incoming IP address always routes to the same node, even if the node configuration changes.

## Features & Requirements Met

### Core Features:
1. **Consistent Hashing Algorithm:** Replaces random selection with a robust consistent hashing ring, ensuring IP affinity (the same IP hits the same node reliably).
2. **IP Affinity Even Upon Node Changes:** The use of consistent hashing ensures minimal disruption when nodes are added or removed.
3. **Request Logging:** Each routed request is logged to the console (as provided in the initial requirement) and handled by the Express routing logic.
4. **Simple & Beginner-friendly:** Uses pure JavaScript features with basic Express routes, keeping the codebase easily understandable.
5. **In-memory Structures Only:** No external databases are used.
6. **No Concurrency Handling Required:** Handled natively by Node.js event loop design.

### Bonus Challenges Implemented:
1. **Node Health Checks:** Nodes can be dynamically marked healthy or unhealthy. The hash ring will ignore unhealthy nodes, re-routing traffic effectively.
2. **Weighted Routing:** Some nodes (like `Node-B`) are configured with a higher weight, meaning they own more virtual nodes on the hash ring and thus receive proportionally more traffic.
3. **Simple Metrics Dashboard:** A built-in web dashboard provides real-time visibility into traffic distribution, rate limiting, and node health.
4. **Rate Limiting Logic:** Basic in-memory rate limiting rejects requests if an IP exceeds a set threshold (e.g., 10 requests per minute).

## Prerequisites
- **Node.js** (v14 or higher recommended)
- **npm** (Node Package Manager)

## Setup Instructions

1. **Initialize the project & install dependencies:**
   Open a terminal in the project directory and run:
   ```bash
   npm install
   ```
   *(This will install the required `express` package).*

2. **Run the Server:**
   ```bash
   node load_balancing.js
   ```

## Demonstration

### 1. View the Web Dashboard
Open your browser and navigate to:
**http://localhost:3000/**
From the dashboard, you can click buttons to simulate requests from a random IP or a fixed IP, and view real-time metrics showing how requests distribute among the nodes based on their weights.

### 2. Postman / CLI Demonstration
You can also interact directly with the REST APIs.

**Send a Random Request:**
```bash
curl http://localhost:3000/api/request
```

**Send a Request from a Fixed IP:**
```bash
curl "http://localhost:3000/api/request?ip=192.168.1.50"
```
*(Notice that sending the same fixed IP will repeatedly route to the identical node).*

**View Metrics:**
```bash
curl http://localhost:3000/api/metrics
```

**View Node Status:**
```bash
curl http://localhost:3000/api/nodes
```

**Update Node Status (e.g., mark Node-A as unhealthy):**
```bash
curl -X POST -H "Content-Type: application/json" -d '{"name":"Node-A", "healthy":false}' http://localhost:3000/api/nodes
```
*(After this, all traffic destined for Node-A will seamlessly fail over to the next available nodes on the hash ring).*
