const puppeteer = require("puppeteer");

const DEMO_URL = "http://localhost:3000";

async function runTests() {
  console.log("\n🧪 Starting Browser Tests for Didit SDK Demo\n");
  console.log("=".repeat(60));

  let browser;
  let passed = 0;
  let failed = 0;

  try {
    console.log("\n📦 Launching browser...");
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();

    const consoleLogs = [];
    page.on("console", (msg) => {
      consoleLogs.push({ type: msg.type(), text: msg.text() });
    });

    console.log("\n📋 Test 1: Page loads successfully");
    await page.goto(DEMO_URL, { waitUntil: "networkidle0", timeout: 30000 });
    const title = await page.title();
    if (title.includes("Didit SDK Demo")) {
      console.log("   ✅ Page title correct:", title);
      passed++;
    } else {
      console.log("   ❌ Unexpected title:", title);
      failed++;
    }

    console.log("\n📋 Test 2: SDK is loaded");
    const sdkLoaded = await page.evaluate(() => {
      return typeof window.DiditSDK !== "undefined" && typeof window.DiditSDK.DiditSdk !== "undefined";
    });
    if (sdkLoaded) {
      console.log("   ✅ DiditSDK is available on window");
      passed++;
    } else {
      console.log("   ❌ DiditSDK not found");
      failed++;
    }

    console.log("\n📋 Test 3: SDK version");
    const sdkVersion = await page.evaluate(() => {
      return window.DiditSDK.SDK_VERSION;
    });
    if (sdkVersion) {
      console.log("   ✅ SDK Version:", sdkVersion);
      passed++;
    } else {
      console.log("   ❌ SDK version not found");
      failed++;
    }

    console.log("\n📋 Test 4: Event reference panel");
    const eventCategories = await page.evaluate(() => {
      const categories = document.querySelectorAll(".event-category");
      return categories.length;
    });
    if (eventCategories === 4) {
      console.log("   ✅ All 4 event categories displayed (Flow, Media, Verification, Status)");
      passed++;
    } else {
      console.log("   ❌ Expected 4 categories, found:", eventCategories);
      failed++;
    }

    console.log("\n📋 Test 5: Event items listed");
    const eventItems = await page.evaluate(() => {
      const items = document.querySelectorAll(".event-item");
      return items.length;
    });
    if (eventItems >= 15) {
      console.log("   ✅ Found", eventItems, "event items in reference panel");
      passed++;
    } else {
      console.log("   ❌ Expected at least 15 event items, found:", eventItems);
      failed++;
    }

    console.log("\n📋 Test 6: Event counters initialized");
    const counters = await page.evaluate(() => {
      return {
        flow: document.getElementById("counter-flow")?.textContent,
        media: document.getElementById("counter-media")?.textContent,
        verification: document.getElementById("counter-verification")?.textContent,
        status: document.getElementById("counter-status")?.textContent
      };
    });
    if (counters.flow === "0" && counters.media === "0" && counters.verification === "0" && counters.status === "0") {
      console.log("   ✅ All counters initialized to 0");
      passed++;
    } else {
      console.log("   ❌ Unexpected counter values:", counters);
      failed++;
    }

    console.log("\n📋 Test 7: Start button present");
    const btnUnilink = await page.evaluate(() => {
      const btn = document.getElementById("btn-unilink");
      return btn && !btn.disabled;
    });
    if (btnUnilink) {
      console.log("   ✅ UniLink start button is present and enabled");
      passed++;
    } else {
      console.log("   ❌ UniLink start button not found or disabled");
      failed++;
    }

    console.log("\n📋 Test 8: Integration example present");
    const codeExample = await page.evaluate(() => {
      const h2s = Array.from(document.querySelectorAll("h2"));
      return h2s.some((h) => h.textContent.includes("Integration Example"));
    });
    if (codeExample) {
      console.log("   ✅ Integration code example is displayed");
      passed++;
    } else {
      console.log("   ❌ Integration example not found");
      failed++;
    }

    console.log("\n📋 Test 9: Event log section");
    const eventLog = await page.evaluate(() => {
      const log = document.getElementById("event-log");
      return log !== null;
    });
    if (eventLog) {
      console.log("   ✅ Event log section present");
      passed++;
    } else {
      console.log("   ❌ Event log not found");
      failed++;
    }

    console.log("\n📋 Test 10: JavaScript functions defined");
    const functionsExist = await page.evaluate(() => {
      return {
        getEventCategory: typeof window.getEventCategory === "function",
        getEventDescription: typeof window.getEventDescription === "function",
        updateCounters: typeof window.updateCounters === "function",
        clearEventLog: typeof window.clearEventLog === "function",
        startUnilink: typeof window.startUnilink === "function",
        startWorkflow: typeof window.startWorkflow === "function"
      };
    });
    const allFunctionsExist = Object.values(functionsExist).every((v) => v);
    if (allFunctionsExist) {
      console.log("   ✅ All required functions defined");
      passed++;
    } else {
      console.log(
        "   ❌ Missing functions:",
        Object.entries(functionsExist)
          .filter(([k, v]) => !v)
          .map(([k]) => k)
      );
      failed++;
    }

    console.log("\n📋 Test 11: SDK onEvent callback configured");
    const onEventSet = await page.evaluate(() => {
      return typeof window.DiditSDK.DiditSdk.shared.onEvent === "function";
    });
    if (onEventSet) {
      console.log("   ✅ onEvent callback is configured");
      passed++;
    } else {
      console.log("   ❌ onEvent callback not set");
      failed++;
    }

    console.log("\n📋 Test 12: SDK onComplete callback configured");
    const onCompleteSet = await page.evaluate(() => {
      return typeof window.DiditSDK.DiditSdk.shared.onComplete === "function";
    });
    if (onCompleteSet) {
      console.log("   ✅ onComplete callback is configured");
      passed++;
    } else {
      console.log("   ❌ onComplete callback not set");
      failed++;
    }

    console.log("\n📋 Test 13: Event handling works");
    const eventHandlingWorks = await page.evaluate(() => {
      const initialFlow = parseInt(document.getElementById("counter-flow").textContent);

      const sdk = window.DiditSDK.DiditSdk.shared;
      if (sdk.onEvent) {
        sdk.onEvent({
          type: "didit:ready",
          timestamp: Date.now()
        });
      }

      const newFlow = parseInt(document.getElementById("counter-flow").textContent);
      return newFlow === initialFlow + 1;
    });
    if (eventHandlingWorks) {
      console.log("   ✅ Event handler updates counters correctly");
      passed++;
    } else {
      console.log("   ❌ Event handler did not update counters");
      failed++;
    }

    console.log("\n📋 Test 14: Event appears in log");
    const eventInLog = await page.evaluate(() => {
      const log = document.getElementById("event-log");
      return log.innerHTML.includes("didit:ready");
    });
    if (eventInLog) {
      console.log("   ✅ Event appears in the event log");
      passed++;
    } else {
      console.log("   ❌ Event not found in log");
      failed++;
    }

    console.log("\n📋 Test 15: Multiple event types work");
    const multipleEventsWork = await page.evaluate(() => {
      const sdk = window.DiditSDK.DiditSdk.shared;
      const events = [
        { type: "didit:started", data: { sessionId: "test-123" }, timestamp: Date.now() },
        { type: "didit:step_started", data: { step: "DOCUMENT" }, timestamp: Date.now() },
        { type: "didit:media_started", data: { step: "FACE", mediaType: "camera" }, timestamp: Date.now() },
        { type: "didit:document_selected", data: { documentType: "PASSPORT", country: "USA" }, timestamp: Date.now() },
        { type: "didit:verification_submitted", data: { step: "DOCUMENT" }, timestamp: Date.now() },
        { type: "didit:status_updated", data: { status: "IN_PROGRESS" }, timestamp: Date.now() }
      ];

      events.forEach((event) => sdk.onEvent(event));

      return {
        flow: parseInt(document.getElementById("counter-flow").textContent),
        media: parseInt(document.getElementById("counter-media").textContent),
        verification: parseInt(document.getElementById("counter-verification").textContent),
        status: parseInt(document.getElementById("counter-status").textContent)
      };
    });

    if (multipleEventsWork.flow >= 3 && multipleEventsWork.media >= 2 && multipleEventsWork.verification >= 1 && multipleEventsWork.status >= 1) {
      console.log("   ✅ All event categories count correctly");
      console.log(
        "      Flow:",
        multipleEventsWork.flow,
        "| Media:",
        multipleEventsWork.media,
        "| Verification:",
        multipleEventsWork.verification,
        "| Status:",
        multipleEventsWork.status
      );
      passed++;
    } else {
      console.log("   ❌ Event counting incorrect:", multipleEventsWork);
      failed++;
    }

    console.log("\n📋 Test 16: Clear event log works");
    const clearWorks = await page.evaluate(() => {
      window.clearEventLog();
      const counters = {
        flow: parseInt(document.getElementById("counter-flow").textContent),
        media: parseInt(document.getElementById("counter-media").textContent),
        verification: parseInt(document.getElementById("counter-verification").textContent),
        status: parseInt(document.getElementById("counter-status").textContent)
      };
      const log = document.getElementById("event-log");
      const hasEmptyMessage = log.innerHTML.includes("No events yet");
      return counters.flow === 0 && counters.media === 0 && counters.verification === 0 && counters.status === 0 && hasEmptyMessage;
    });
    if (clearWorks) {
      console.log("   ✅ Clear button resets counters and log");
      passed++;
    } else {
      console.log("   ❌ Clear button did not reset properly");
      failed++;
    }

    console.log("\n" + "=".repeat(60));
    console.log("\n📊 Test Summary");
    console.log("   ✅ Passed:", passed);
    console.log("   ❌ Failed:", failed);
    console.log("   Total:", passed + failed);
    console.log("\n" + "=".repeat(60));

    if (failed === 0) {
      console.log("\n🎉 All tests passed! The demo is working correctly.\n");
    } else {
      console.log("\n⚠️  Some tests failed. Please review the output above.\n");
      process.exit(1);
    }
  } catch (error) {
    console.error("\n❌ Test error:", error.message);
    process.exit(1);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

runTests();
