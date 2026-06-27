import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini AI safely
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return null;
  }
  if (!ai) {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return ai;
}

// 1. API: Portfolio Insights proxying to Gemini
app.post("/api/ai/insights", async (req, res) => {
  try {
    const { portfolio, riskScore, goals, customPrompt } = req.body;
    const client = getGeminiClient();

    // Context formatting for SEBI/RBI compliance-aligned advisor persona
    const contextPrompt = `
You are "Nivesha AI", a premier, highly experienced SEBI-registered-style automated Investment Portfolio strategist representing a next-generation Indian wealth management platform.
The platform works strictly using broker partner API integrations (Zerodha Kite Connect, Upstox API, Angel One SmartAPI).
It does NOT act as a bank, does NOT hold customer funds, and does NOT guarantee returns.

Review the user's current Indian context data:
- Risk Category: ${riskScore?.category || "Moderate"} (Score: ${riskScore?.score || 55}/100)
- Current Portfolio Total Invested: ₹${portfolio?.totalInvested?.toLocaleString('en-IN') || "0"}
- Asset Allocation: Equity: ${portfolio?.equity || 60}%, Debt: ${portfolio?.debt || 30}%, Gold: ${portfolio?.gold || 10}%, Cash: ${portfolio?.cash || 0}%
- Linked Brokers: ${portfolio?.brokers?.join(", ") || "None"}
- Financial Goals Set: ${goals?.map((g: any) => `${g.name} (Target: ₹${g.target?.toLocaleString('en-IN')}, Target Year: ${g.year})`).join("; ") || "None Set"}

User query/prompt: "${customPrompt || "Provide a comprehensive health checkup on my portfolio asset allocation and give tactical rebalancing advice."}"

Guidelines for Nivesha AI response:
1. Provide highly professional, objective wealth analytics feedback.
2. Maintain STRICT SEBI and RBI compliance. DO NOT guarantee specific percentage returns. Always state that investments are subject to market risks.
3. Suggest tactical rebalancing if the user's current equity/debt split deviates significantly from the ideal allocation for their risk class.
4. Keep the tone friendly, expert, and trustworthy, with custom breakdowns formatted in clean Markdown.
5. Refer to Indian investment vehicles (e.g., Nifty 50 Index funds, Liquid mutual funds, Sovereign Gold Bonds (SGB), conservative hybrid funds) appropriate for beginners and intermediate investors.
`;

    if (!client) {
      // High-fidelity Mock Response if GEMINI_API_KEY is not configured yet
      const mockInsights = `### 🌟 Tactical Asset Allocation Review (Mock Analysis Mode)

*Your system is running in offline/secure mock mode as the Gemini API Key is during configuration. Here is a baseline structural review:*

Based on your **${riskScore?.category || "Moderate"} Risk Profile** (${riskScore?.score || 55}/100), your portfolio asset allocation is currently styled as:
- **Equity:** ${portfolio?.equity || 60}% (Recommended: 65% for wealth accumulation)
- **Debt:** ${portfolio?.debt || 30}% (Recommended: 25% for stability)
- **Gold:** ${portfolio?.gold || 10}% (Recommended: 10% as inflation hedge)

#### 📋 Compliance & Rebalancing Checklist (SEBI Guidelines)
1. **Equity Buffer**: Your current equity exposure is healthy but can be adjusted to defensive index-tracking funds (e.g., Nifty 50 Index Funds or Nifty LargeMidcap 250 Index Mutual Funds) given your profile.
2. **Rebalancing Suggestion**: No major deviation from asset bounds. We recommend setting up automatic **Systematic Transfer Plans (STPs)** to incrementally build equity buffers during Nifty pullbacks rather than lump-sum exposures.
3. **Emergency Liquid Fund**: Ensure at least ₹${Math.round((portfolio?.totalInvested || 100000) * 0.15).toLocaleString('en-IN')} is parked in an RBI-regulated liquid or overnight scheme representing a cash reserve of 15% before scaling higher risk assets.
4. **Broker Connection**: Seamless broker synchronization via secure KYC/Consent flow enables automated portfolio downloads directly from your linked accounts (*${portfolio?.brokers?.join(", ") || "No brokers connected yet. Link Zerodha, Upstox, or Angel One on the dashboard to populate automated feeds"}*).

*Standard SEBI Disclaimer: Mutual fund investments are subject to market risks, read all scheme related documents carefully before investing. Past performance is not indicative of future returns.*`;

      return res.json({ text: mockInsights, isSandboxMock: true });
    }

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contextPrompt,
    });

    res.json({ text: response.text || "I was unable to analyze your portfolio. Please try again." });
  } catch (error: any) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: "Failed to generate AI insights.", details: error.message });
  }
});

// 2. API: Live Indian Market Indices simulation
let cachedNifty = 22850.50;
let cachedSensex = 75120.20;
let cachedBankNifty = 49210.40;
let cachedNiftyMid = 15340.60;

app.get("/api/market-feed", (req, res) => {
  // Simulate small real-time market oscillations like a live ticker
  const oscillation = () => (Math.random() - 0.5) * 15;
  cachedNifty += oscillation();
  cachedSensex += oscillation() * 3.2;
  cachedBankNifty += oscillation() * 2.1;
  cachedNiftyMid += oscillation() * 0.8;

  res.json({
    timestamp: new Date().toISOString(),
    indices: {
      "NIFTY 50": { value: cachedNifty, change: oscillation() > 0 ? "+" : "-", pct: (0.15 + Math.random() * 0.4).toFixed(2) },
      "SENSEX": { value: cachedSensex, change: oscillation() > 0 ? "+" : "-", pct: (0.12 + Math.random() * 0.35).toFixed(2) },
      "BANK NIFTY": { value: cachedBankNifty, change: oscillation() > 0 ? "+" : "-", pct: (0.20 + Math.random() * 0.6).toFixed(2) },
      "NIFTY MIDCAP 100": { value: cachedNiftyMid, change: oscillation() > 0 ? "+" : "-", pct: (0.30 + Math.random() * 0.5).toFixed(2) }
    }
  });
});

// 3. API: Mock indian regulatory KYC simulation
app.post("/api/kyc/verify", (req, res) => {
  const { pan, aadhaar, fullname } = req.body;
  
  if (!pan || !fullname) {
    return res.status(400).json({ status: "FAILED", error: "PAN number and full legal name are required." });
  }

  // Basic formal checks for Indian regulatory compliance
  const panRegex = /[A-Z]{5}[0-9]{4}[A-Z]{1}/;
  const isPanValid = panRegex.test(pan.toUpperCase());

  if (!isPanValid) {
    return res.json({
      status: "REJECTED",
      panVerified: false,
      aadhaarVerified: false,
      reason: "PAN format validation failed. Format must match standard PAN structure (e.g., ABCDE1234F).",
      timestamp: new Date().toISOString()
    });
  }

  // Simulating an active KRA (KYC Registration Agency) verification query against NDML/CVL database
  res.json({
    status: "APPROVED",
    panVerified: true,
    aadhaarVerified: aadhaar ? aadhaar.length === 12 : false,
    kraStatus: "VERIFIED_ACTIVE",
    regulatoryAgency: "SEBI/CERSAI CVL-KRA",
    kraRefNumber: `KRA-${Math.floor(100000 + Math.random() * 900000)}`,
    investorClass: "RETAIL_INDIVIDUAL",
    timestamp: new Date().toISOString()
  });
});

// Serve frontend assets cleanly in production, mount Vite in development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving statically built production folder...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Indian Wealth platform server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
