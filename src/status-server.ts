import cors from "cors";
import dotenv from "dotenv";
import express from "express";

import { prisma } from "@/database/prisma.js";
import { runScraperScript } from "@/workers/scraper-cron.js";

dotenv.config();

const app = express();
const PORT = process.env.STATUS_PORT || 5002;

app.use(cors());
app.use(express.json());

// API Endpoint to fetch scraper logs
app.get("/api/logs", async (_req, res) => {
  try {
    const logs = await prisma.scraperLog.findMany({
      orderBy: { startedAt: "desc" },
      take: 50,
    });
    res.json({ success: true, logs });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch scraper logs";
    res.status(500).json({ success: false, error: message });
  }
});

// API Endpoint to trigger scraper manually
app.post("/api/trigger", async (_req, res) => {
  try {
    // Check if there's already a pending scraping task running
    const existingPending = await prisma.scraperLog.findFirst({
      where: { status: "PENDING" },
    });

    if (existingPending) {
      res.status(409).json({
        success: false,
        message: "A scraping task is already running in the background.",
      });
      return;
    }

    // Run scraper in background (non-blocking)
    runScraperScript().catch((err: Error) => {
      console.error("❌ Manual scraper execution failed:", err.message);
    });

    res.json({
      success: true,
      message: "Scraper triggered successfully in the background.",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to trigger scraper";
    res.status(500).json({ success: false, error: message });
  }
});

// Serve beautiful Admin Status Dashboard Page
app.get("/", (_req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Internship Scraper Monitor</title>
  <!-- Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800;900&family=Plus+Jakarta+Sans:wght@300;400;500;700&display=swap" rel="stylesheet">
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'sans-serif'],
            heading: ['Outfit', 'sans-serif'],
          }
        }
      }
    }
  </script>
  <style>
    body {
      background-color: #030712;
      background-image: 
        radial-gradient(at 0% 0%, rgba(168, 85, 247, 0.15) 0, transparent 50%),
        radial-gradient(at 100% 100%, rgba(59, 130, 246, 0.15) 0, transparent 50%);
      background-attachment: fixed;
    }
    .glass-panel {
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .pulse-green {
      box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7);
      animation: pulse-green 2s infinite;
    }
    @keyframes pulse-green {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(34, 197, 94, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
    }
    .pulse-amber {
      box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.7);
      animation: pulse-amber 2s infinite;
    }
    @keyframes pulse-amber {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(245, 158, 11, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }
    }
    .pulse-red {
      box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
      animation: pulse-red 2s infinite;
    }
    @keyframes pulse-red {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
    }
  </style>
</head>
<body class="text-slate-200 min-h-screen py-12 px-4 sm:px-6 lg:px-8 font-sans">
  <div class="max-w-6xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between mb-10 pb-6 border-b border-white/10 gap-4">
      <div class="flex items-center gap-4">
        <div id="healthPulse" class="w-4.5 h-4.5 rounded-full pulse-green"></div>
        <div>
          <h1 class="text-3xl font-black font-heading text-white tracking-tight">Scraping Health Control Center</h1>
          <p class="text-slate-400 text-sm mt-0.5">Standalone diagnostic monitor serving on <code class="text-purple-400">localhost:5002</code></p>
        </div>
      </div>
      <div>
        <button id="triggerBtn" onclick="triggerScraper()" class="px-6 h-[46px] rounded-xl font-bold text-sm bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white transition-all shadow-[0_4px_20px_rgba(168,85,247,0.3)] border-none cursor-pointer flex items-center justify-center gap-2">
          <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white hidden" id="spinner" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span id="btnText">Trigger Scraper Now</span>
        </button>
      </div>
    </div>

    <!-- Status Info Boxes -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
      <div class="glass-panel rounded-2xl p-6 flex flex-col justify-between">
        <span class="text-slate-400 font-bold uppercase tracking-wider text-xs">Overall Success Rate</span>
        <div class="mt-4 flex items-baseline gap-2">
          <span id="successRate" class="text-4xl font-extrabold font-heading text-white">0%</span>
          <span class="text-xs text-slate-400">completed runs</span>
        </div>
      </div>
      <div class="glass-panel rounded-2xl p-6 flex flex-col justify-between">
        <span class="text-slate-400 font-bold uppercase tracking-wider text-xs">Total Executions</span>
        <div class="mt-4 flex items-baseline gap-2">
          <span id="totalRuns" class="text-4xl font-extrabold font-heading text-white">0</span>
          <span class="text-xs text-slate-400">runs logged</span>
        </div>
      </div>
      <div class="glass-panel rounded-2xl p-6 flex flex-col justify-between">
        <span class="text-slate-400 font-bold uppercase tracking-wider text-xs">Jobs Scraped to Date</span>
        <div class="mt-4 flex items-baseline gap-2">
          <span id="totalJobs" class="text-4xl font-extrabold font-heading text-white">0</span>
          <span class="text-xs text-slate-400">internships ingested</span>
        </div>
      </div>
    </div>

    <!-- Log Table -->
    <div class="glass-panel rounded-2xl p-6 shadow-2xl">
      <h2 class="text-xl font-bold font-heading text-white mb-6">Recent Executions History</h2>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-white/10 text-slate-400 uppercase text-xs tracking-wider">
              <th class="py-4 px-4 font-bold">Start Time</th>
              <th class="py-4 px-4 font-bold">Status</th>
              <th class="py-4 px-4 font-bold">Duration</th>
              <th class="py-4 px-4 font-bold">Jobs Ingested</th>
              <th class="py-4 px-4 font-bold">Failure / Diagnostic Logs</th>
            </tr>
          </thead>
          <tbody id="logsTable" class="divide-y divide-white/5 text-sm">
            <tr>
              <td colspan="5" class="py-8 text-center text-slate-500">Loading diagnostic history...</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <script>
    async function loadStats() {
      try {
        const res = await fetch('/api/logs');
        const data = await res.json();
        if (!data.success) return;

        const logs = data.logs;
        const total = logs.length;
        const successRuns = logs.filter(l => l.status === 'SUCCESS').length;
        const rate = total > 0 ? Math.round((successRuns / total) * 100) : 0;
        const totalJobs = logs.reduce((acc, curr) => acc + (curr.jobsIngestedCount || 0), 0);

        document.getElementById('totalRuns').innerText = total;
        document.getElementById('successRate').innerText = rate + '%';
        document.getElementById('totalJobs').innerText = totalJobs;

        // Update top pulse indicator state based on the most recent run
        const healthPulse = document.getElementById('healthPulse');
        if (total > 0) {
          const latest = logs[0];
          healthPulse.className = 'w-4 h-4 rounded-full';
          if (latest.status === 'SUCCESS') {
            healthPulse.classList.add('pulse-green', 'bg-green-500');
          } else if (latest.status === 'PENDING') {
            healthPulse.classList.add('pulse-amber', 'bg-amber-500');
          } else {
            healthPulse.classList.add('pulse-red', 'bg-red-500');
          }
        }

        // Render Table Rows
        const tbody = document.getElementById('logsTable');
        if (total === 0) {
          tbody.innerHTML = '<tr><td colspan="5" class="py-8 text-center text-slate-500">No scraper execution history found. Click trigger to start.</td></tr>';
          return;
        }

        tbody.innerHTML = logs.map(log => {
          const start = new Date(log.startedAt).toLocaleString();
          const duration = log.completedAt 
            ? Math.round((new Date(log.completedAt) - new Date(log.startedAt)) / 1000) + 's'
            : '-';
          
          let badge = '';
          if (log.status === 'SUCCESS') {
            badge = '<span class="px-2.5 py-1 rounded-md text-xs font-bold bg-green-500/10 text-green-400 border border-green-500/20">SUCCESS</span>';
          } else if (log.status === 'PENDING') {
            badge = '<span class="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">PENDING</span>';
          } else {
            badge = '<span class="px-2.5 py-1 rounded-md text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20">FAILED</span>';
          }

          const diagnosticMsg = log.errorMessage 
            ? \`<div class="max-w-md truncate text-red-300 font-mono text-[11px] bg-red-950/20 border border-red-500/10 rounded px-2 py-1 select-all" title="\${log.errorMessage.replace(/"/g, '&quot;')}">\${log.errorMessage}</div>\`
            : '<span class="text-slate-500">-</span>';

          return \`
            <tr class="hover:bg-white/5 transition-colors">
              <td class="py-4 px-4 text-white font-medium">\${start}</td>
              <td class="py-4 px-4">\${badge}</td>
              <td class="py-4 px-4 font-mono">\${duration}</td>
              <td class="py-4 px-4 font-bold text-slate-300">\${log.jobsIngestedCount}</td>
              <td class="py-4 px-4">\${diagnosticMsg}</td>
            </tr>
          \`;
        }).join('');

        // Update Trigger Button state
        const isPending = logs.some(l => l.status === 'PENDING');
        const triggerBtn = document.getElementById('triggerBtn');
        const spinner = document.getElementById('spinner');
        const btnText = document.getElementById('btnText');

        if (isPending) {
          triggerBtn.disabled = true;
          triggerBtn.classList.add('opacity-50', 'cursor-not-allowed');
          spinner.classList.remove('hidden');
          btnText.innerText = 'Scraping...';
        } else {
          triggerBtn.disabled = false;
          triggerBtn.classList.remove('opacity-50', 'cursor-not-allowed');
          spinner.classList.add('hidden');
          btnText.innerText = 'Trigger Scraper Now';
        }
      } catch (err) {
        console.error('Failed to poll stats:', err);
      }
    }

    async function triggerScraper() {
      try {
        const triggerBtn = document.getElementById('triggerBtn');
        const spinner = document.getElementById('spinner');
        const btnText = document.getElementById('btnText');

        triggerBtn.disabled = true;
        spinner.classList.remove('hidden');
        btnText.innerText = 'Requesting...';

        const res = await fetch('/api/trigger', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
          loadStats();
        } else {
          alert(data.message || 'Failed to trigger scraper.');
          loadStats();
        }
      } catch (err) {
        alert('Failed to contact monitor API: ' + err.message);
        loadStats();
      }
    }

    // Load initial logs and poll every 2.5 seconds
    loadStats();
    setInterval(loadStats, 2500);
  </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
  console.log(`📡 Scraper Diagnostic Dashboard listening on http://localhost:${PORT}`);
});
