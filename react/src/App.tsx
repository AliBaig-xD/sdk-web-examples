import { useEffect, useState, useCallback, useRef } from "react";
import { DiditSdk } from "@didit-protocol/sdk-web";
import type { DiditSdkState, VerificationEventData, VerificationResult } from "@didit-protocol/sdk-web";
import "./App.css";

const UNILINK_URL = "https://verify.didit.me/u/qmL8aoowSJu2HKgbmPfxOg";

interface EventLog {
  id: number;
  type: string;
  category: string;
  timestamp: string;
  data?: VerificationEventData;
}

interface EventCounters {
  flow: number;
  media: number;
  verification: number;
  status: number;
}

interface ContactDetails {
  email?: string;
  phone?: string;
  sendNotificationEmails?: boolean;
  emailLang?: string;
}

interface ExpectedDetails {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
  country?: string;
  address?: string;
  identificationNumber?: string;
  ipAddress?: string;
  portraitImage?: string;
}

function getEventCategory(eventType: string): string {
  const flowEvents = [
    "didit:ready",
    "didit:started",
    "didit:step_started",
    "didit:step_completed",
    "didit:completed",
    "didit:cancelled",
    "didit:close_request",
    "didit:step_changed"
  ];
  const mediaEvents = ["didit:media_started", "didit:media_captured", "didit:document_selected"];
  const verificationEvents = ["didit:verification_submitted", "didit:code_sent", "didit:code_verified"];

  if (flowEvents.includes(eventType)) return "flow";
  if (mediaEvents.includes(eventType)) return "media";
  if (verificationEvents.includes(eventType)) return "verification";
  return "status";
}

function App() {
  const [status, setStatus] = useState<DiditSdkState>("idle");
  const [events, setEvents] = useState<EventLog[]>([]);
  const [counters, setCounters] = useState<EventCounters>({ flow: 0, media: 0, verification: 0, status: 0 });
  const [floatingVisible, setFloatingVisible] = useState(false);
  const [floatingBadge, setFloatingBadge] = useState(0);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const [workflowId, setWorkflowId] = useState("7d260a07-58f7-4e10-a24c-580ec401e0cb");
  const [apiKey, setApiKey] = useState("W_gHSbmpd_A6T_XFN4BT8p4jHEsIJ7dL82PXYKBGupA");

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [vendorData, setVendorData] = useState("");
  const [callbackUrl, setCallbackUrl] = useState("");
  const [callbackMethod, setCallbackMethod] = useState("");

  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [sendNotifications, setSendNotifications] = useState(false);
  const [emailLang, setEmailLang] = useState("");

  const [expectedFirstname, setExpectedFirstname] = useState("");
  const [expectedLastname, setExpectedLastname] = useState("");
  const [expectedDob, setExpectedDob] = useState("");
  const [expectedGender, setExpectedGender] = useState("");
  const [expectedNationality, setExpectedNationality] = useState("");
  const [expectedCountry, setExpectedCountry] = useState("");
  const [expectedAddress, setExpectedAddress] = useState("");
  const [expectedIdNumber, setExpectedIdNumber] = useState("");
  const [expectedIp, setExpectedIp] = useState("");
  const [portraitImageBase64, setPortraitImageBase64] = useState("");

  const [sessionMetadata, setSessionMetadata] = useState("");

  const [workflowLoading, setWorkflowLoading] = useState(false);

  const [unilinkVendorData, setUnilinkVendorData] = useState("");

  const [embeddedModeUnilink, setEmbeddedModeUnilink] = useState(false);
  const [embeddedModeWorkflow, setEmbeddedModeWorkflow] = useState(false);
  const embeddedContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    DiditSdk.shared.onStateChange = (newStatus: DiditSdkState) => {
      setStatus(newStatus);
    };

    DiditSdk.shared.onEvent = (event) => {
      const category = getEventCategory(event.type);

      setCounters((prev) => ({ ...prev, [category]: prev[category as keyof EventCounters] + 1 }));

      setEvents((prev) => {
        const newId = (prev[0]?.id ?? 0) + 1;
        return [
          {
            id: newId,
            type: event.type,
            category,
            timestamp: new Date().toLocaleTimeString(),
            data: event.data
          },
          ...prev
        ].slice(0, 50);
      });

      if (!floatingVisible) {
        setFloatingBadge((prev) => prev + 1);
      }
    };

    DiditSdk.shared.onComplete = (res) => {
      setResult(res);
      setWorkflowLoading(false);
      setStatus("idle");
    };
  }, [floatingVisible]);

  const prepareEmbeddedContainer = useCallback(() => {
    if (embeddedContainerRef.current) {
      embeddedContainerRef.current.innerHTML = "";
    }
  }, []);

  const startVerification = useCallback(() => {
    setResult(null);
    const trimmed = unilinkVendorData.trim();
    const url = trimmed ? `${UNILINK_URL}?vendor_data=${encodeURIComponent(trimmed)}` : UNILINK_URL;
    const config: { loggingEnabled: boolean; showExitConfirmation: boolean; embedded?: boolean; embeddedContainerId?: string } = {
      loggingEnabled: true,
      showExitConfirmation: !embeddedModeUnilink
    };
    if (embeddedModeUnilink) {
      prepareEmbeddedContainer();
      config.embedded = true;
      config.embeddedContainerId = "embedded-container";
    }
    DiditSdk.shared.startVerification({ url, configuration: config });
  }, [embeddedModeUnilink, prepareEmbeddedContainer, unilinkVendorData]);

  const getContactDetails = useCallback((): ContactDetails | undefined => {
    if (!contactEmail && !contactPhone && !sendNotifications) return undefined;
    return {
      email: contactEmail || undefined,
      phone: contactPhone || undefined,
      sendNotificationEmails: sendNotifications || undefined,
      emailLang: emailLang || undefined
    };
  }, [contactEmail, contactPhone, sendNotifications, emailLang]);

  const getExpectedDetails = useCallback((): ExpectedDetails | undefined => {
    if (
      !expectedFirstname &&
      !expectedLastname &&
      !expectedDob &&
      !expectedGender &&
      !expectedNationality &&
      !expectedCountry &&
      !expectedAddress &&
      !expectedIdNumber &&
      !expectedIp &&
      !portraitImageBase64
    ) {
      return undefined;
    }
    return {
      firstName: expectedFirstname || undefined,
      lastName: expectedLastname || undefined,
      dateOfBirth: expectedDob || undefined,
      gender: expectedGender || undefined,
      nationality: expectedNationality.toUpperCase() || undefined,
      country: expectedCountry.toUpperCase() || undefined,
      address: expectedAddress || undefined,
      identificationNumber: expectedIdNumber || undefined,
      ipAddress: expectedIp || undefined,
      portraitImage: portraitImageBase64 || undefined
    };
  }, [
    expectedFirstname,
    expectedLastname,
    expectedDob,
    expectedGender,
    expectedNationality,
    expectedCountry,
    expectedAddress,
    expectedIdNumber,
    expectedIp,
    portraitImageBase64
  ]);

  const getMetadata = useCallback((): string | undefined => {
    if (!sessionMetadata.trim()) return undefined;
    try {
      JSON.parse(sessionMetadata);
      return sessionMetadata;
    } catch {
      console.warn("Invalid JSON metadata");
      return undefined;
    }
  }, [sessionMetadata]);

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPortraitImageBase64("");
      return;
    }
    if (file.size > 1024 * 1024) {
      alert("Portrait image must be less than 1MB");
      e.target.value = "";
      setPortraitImageBase64("");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      const base64 = result.split(",")[1];
      setPortraitImageBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const startWorkflow = useCallback(async () => {
    if (!workflowId.trim()) {
      alert("Please enter a Workflow ID");
      return;
    }
    if (!apiKey.trim()) {
      alert("Please enter an API Key");
      return;
    }

    setResult(null);
    setWorkflowLoading(true);

    const contactDetails = getContactDetails();
    const expectedDetails = getExpectedDetails();
    const metadata = getMetadata();

    try {
      const proxyBody: Record<string, unknown> = {
        workflow_id: workflowId.trim(),
        api_key: apiKey.trim(),
        vendor_data: vendorData.trim() || undefined,
        metadata: metadata,
        callback: callbackUrl.trim() || undefined,
        callback_method: callbackMethod || undefined
      };

      if (contactDetails) {
        proxyBody.contact_details = {
          email: contactDetails.email,
          phone: contactDetails.phone,
          send_notification_emails: contactDetails.sendNotificationEmails,
          email_lang: contactDetails.emailLang
        };
      }

      if (expectedDetails) {
        proxyBody.expected_details = {
          first_name: expectedDetails.firstName,
          last_name: expectedDetails.lastName,
          date_of_birth: expectedDetails.dateOfBirth,
          gender: expectedDetails.gender,
          nationality: expectedDetails.nationality,
          country: expectedDetails.country,
          address: expectedDetails.address,
          identification_number: expectedDetails.identificationNumber,
          ip_address: expectedDetails.ipAddress
        };
      }

      if (expectedDetails?.portraitImage) {
        proxyBody.portrait_image = expectedDetails.portraitImage;
      }

      console.log("[Demo] Starting with Workflow via proxy:", workflowId);

      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proxyBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error (${response.status}): ${errorText}`);
      }

      const sessionData = await response.json();
      console.log("[Demo] Session created:", sessionData);

      const webBaseUrl = "https://verify.didit.me";
      const verificationUrl = sessionData.url || `${webBaseUrl}/session/${sessionData.session_token}`;

      console.log("[Demo] Opening verification URL:", verificationUrl);

      const config: { loggingEnabled: boolean; showExitConfirmation: boolean; embedded?: boolean; embeddedContainerId?: string } = {
        loggingEnabled: true,
        showExitConfirmation: !embeddedModeWorkflow
      };
      if (embeddedModeWorkflow) {
        prepareEmbeddedContainer();
        config.embedded = true;
        config.embeddedContainerId = "embedded-container";
      }
      DiditSdk.shared.startVerification({ url: verificationUrl, configuration: config });
    } catch (err) {
      console.error("[Demo] Error:", err);
      alert("Error: " + (err instanceof Error ? err.message : String(err)));
      setWorkflowLoading(false);
    }
  }, [
    workflowId,
    apiKey,
    vendorData,
    callbackUrl,
    callbackMethod,
    getContactDetails,
    getExpectedDetails,
    getMetadata,
    embeddedModeWorkflow,
    prepareEmbeddedContainer
  ]);

  const clearEvents = () => {
    setEvents([]);
    setCounters({ flow: 0, media: 0, verification: 0, status: 0 });
  };

  const toggleFloating = () => {
    setFloatingVisible(!floatingVisible);
    if (!floatingVisible) setFloatingBadge(0);
  };

  const formatEventData = (data?: VerificationEventData) => {
    if (!data || Object.keys(data).length === 0) return null;
    const parts: string[] = [];
    if (data.step) parts.push(`step: ${data.step}`);
    if (data.sessionId) parts.push(`id: ${data.sessionId.substring(0, 8)}...`);
    if (data.status) parts.push(`status: ${data.status}`);
    if (data.documentType) parts.push(`doc: ${data.documentType}`);
    if (data.country) parts.push(data.country);
    if (data.error) parts.push(`⚠️ ${data.error}`);
    if (data.nextStep) parts.push(`next: ${data.nextStep}`);
    return parts.length > 0 ? parts.join(" | ") : null;
  };

  const isLoading = status === "loading" || workflowLoading;

  return (
    <>
      <div className="bg-gradient" />

      <header>
        <a href="#" className="logo">
          <span className="logo-icon">
            <svg viewBox="0 0 32 39" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M27.3867 24.2521V14.7479C27.3867 8.59387 22.1096 3.60504 15.6 3.60504C9.09039 3.60504 3.81332 8.59387 3.81332 14.7479V24.2521C3.81332 30.4061 9.09039 35.395 15.6 35.395C22.1096 35.395 27.3867 30.4061 27.3867 24.2521ZM15.6 0C6.98435 0 0 6.60286 0 14.7479V24.2521C0 32.3971 6.98435 39 15.6 39C24.2156 39 31.2 32.3971 31.2 24.2521V14.7479C31.2 6.60286 24.2156 0 15.6 0Z"
                fill="url(#didit_gradient_react)"
              />
              <defs>
                <linearGradient id="didit_gradient_react" x1="15.6" y1="0" x2="1.43" y2="35.64" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#493dd1" />
                  <stop offset="0.5" stopColor="#2667ff" />
                  <stop offset="1" stopColor="#9ecffb" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          Didit SDK Demo
        </a>
        <span className="badge">React + Vite</span>
      </header>

      <main>
        <div className="hero">
          <h1>Identity Verification Demo</h1>
          <p>Test the Didit Web SDK with React. This demo showcases the SDK's granular event system.</p>
        </div>

        <div className="cards-grid">
          <div className="card">
            <div className="card-header">
              <div className="card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              </div>
              <h2>UniLink URL</h2>
            </div>
            <p>Start verification using a UniLink URL. No backend required - the simplest integration method.</p>

            <div className="info-box">
              Using test UniLink: <code>didit.me</code>
            </div>

            <div className="form-group">
              <label htmlFor="unilink-vendor-data" style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                Vendor Data <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(optional)</span>
                <span className="vendor-data-hint" tabIndex={0}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" style={{ verticalAlign: "middle" }}>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span className="vendor-data-tooltip">
                    Enable <strong>&quot;Allow vendor data without API key&quot;</strong> in your workflow settings on the{" "}
                    <a href="https://business.didit.me" target="_blank" rel="noreferrer">
                      Didit Console
                    </a>{" "}
                    to use this option.
                  </span>
                </span>
              </label>
              <input
                type="text"
                id="unilink-vendor-data"
                placeholder="e.g., user-123 or order-456"
                value={unilinkVendorData}
                onChange={(e) => setUnilinkVendorData(e.target.value)}
              />
            </div>

            <button className="btn" onClick={startVerification} disabled={isLoading}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              {isLoading ? "Loading..." : "Start with UniLink"}
            </button>

            <div className="toggle-switch-container">
              <span className="toggle-switch-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                Embedded mode
              </span>
              <div className={`toggle-switch ${embeddedModeUnilink ? "active" : ""}`} onClick={() => setEmbeddedModeUnilink(!embeddedModeUnilink)} />
            </div>

            <div className="status-container">
              <div className="status-row">
                <span className="status-label">SDK State</span>
                <span className="status-value">
                  <span className={`status-dot ${status}`} />
                  <span>{status}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="9" y1="9" x2="15" y2="9" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
              </div>
              <h2>API Integration</h2>
            </div>
            <p>Create a verification session using the Didit API. Configure your workflow and session parameters below.</p>

            <div className="form-group">
              <label htmlFor="workflow-id">Workflow ID</label>
              <input
                type="text"
                id="workflow-id"
                placeholder="e.g., d71d0b41-5da4-4ea8-9e84-0455ea477719"
                value={workflowId}
                onChange={(e) => setWorkflowId(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="api-key">
                API Key (from{" "}
                <a href="https://business.didit.me" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent-hover)" }}>
                  Didit Console
                </a>
                )
              </label>
              <input
                type="text"
                id="api-key"
                placeholder="Your API key"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>

            <button type="button" className={`advanced-toggle ${advancedOpen ? "active" : ""}`} onClick={() => setAdvancedOpen(!advancedOpen)}>
              <svg className="toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 12 15 18 9" />
              </svg>
              <span>Advanced Options</span>
              <span className="toggle-badge">Session Creation API</span>
            </button>

            {advancedOpen && (
              <div className="advanced-panel visible">
                <div className="advanced-section">
                  <div className="section-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    <span>Session Options</span>
                    <span className="section-badge">Tracking</span>
                  </div>
                  <p className="section-desc">Configure session tracking and callback options for webhooks and redirects.</p>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="vendor-data">Vendor Data</label>
                      <input
                        type="text"
                        id="vendor-data"
                        placeholder="e.g., user-123, order-456"
                        value={vendorData}
                        onChange={(e) => setVendorData(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="callback-url">Callback URL</label>
                      <input
                        type="url"
                        id="callback-url"
                        placeholder="https://your-site.com/callback"
                        value={callbackUrl}
                        onChange={(e) => setCallbackUrl(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="callback-method">Callback Method</label>
                    <select id="callback-method" value={callbackMethod} onChange={(e) => setCallbackMethod(e.target.value)}>
                      <option value="">Default (initiator)</option>
                      <option value="initiator">Initiator - Device that started the flow</option>
                      <option value="completer">Completer - Device that finishes the flow</option>
                      <option value="both">Both - Either device can trigger callback</option>
                    </select>
                  </div>
                </div>

                <div className="advanced-section">
                  <div className="section-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <span>Contact Details</span>
                    <span className="section-badge">Pre-fill verification</span>
                  </div>
                  <p className="section-desc">Pre-fill email and phone for Email/Phone verification steps.</p>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="contact-email">Email</label>
                      <input
                        type="email"
                        id="contact-email"
                        placeholder="user@example.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="contact-phone">Phone (E.164)</label>
                      <input
                        type="tel"
                        id="contact-phone"
                        placeholder="+14155552671"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group checkbox-group">
                      <input
                        type="checkbox"
                        id="send-notifications"
                        checked={sendNotifications}
                        onChange={(e) => setSendNotifications(e.target.checked)}
                      />
                      <label htmlFor="send-notifications">Send email notifications</label>
                    </div>
                    <div className="form-group">
                      <label htmlFor="email-lang">Email Language</label>
                      <select id="email-lang" value={emailLang} onChange={(e) => setEmailLang(e.target.value)}>
                        <option value="">Auto-detect</option>
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="fr">Français</option>
                        <option value="de">Deutsch</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="advanced-section">
                  <div className="section-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="8.5" cy="7" r="4" />
                      <polyline points="17 11 19 13 23 9" />
                    </svg>
                    <span>Expected Details</span>
                    <span className="section-badge">Cross-validation</span>
                  </div>
                  <p className="section-desc">Provide expected user details for automatic cross-validation against document data.</p>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="expected-firstname">First Name</label>
                      <input
                        type="text"
                        id="expected-firstname"
                        placeholder="John"
                        value={expectedFirstname}
                        onChange={(e) => setExpectedFirstname(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="expected-lastname">Last Name</label>
                      <input
                        type="text"
                        id="expected-lastname"
                        placeholder="Doe"
                        value={expectedLastname}
                        onChange={(e) => setExpectedLastname(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="expected-dob">Date of Birth</label>
                      <input type="date" id="expected-dob" value={expectedDob} onChange={(e) => setExpectedDob(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="expected-gender">Gender</label>
                      <select id="expected-gender" value={expectedGender} onChange={(e) => setExpectedGender(e.target.value)}>
                        <option value="">Not specified</option>
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="expected-nationality">Nationality (ISO 3166-1 alpha-3)</label>
                      <input
                        type="text"
                        id="expected-nationality"
                        placeholder="USA"
                        maxLength={3}
                        value={expectedNationality}
                        onChange={(e) => setExpectedNationality(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="expected-country">Country (ISO 3166-1 alpha-3)</label>
                      <input
                        type="text"
                        id="expected-country"
                        placeholder="USA"
                        maxLength={3}
                        value={expectedCountry}
                        onChange={(e) => setExpectedCountry(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="expected-address">Address</label>
                    <input
                      type="text"
                      id="expected-address"
                      placeholder="123 Main St, City, State"
                      value={expectedAddress}
                      onChange={(e) => setExpectedAddress(e.target.value)}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="expected-id-number">ID / Tax Number</label>
                      <input
                        type="text"
                        id="expected-id-number"
                        placeholder="Document or tax ID"
                        value={expectedIdNumber}
                        onChange={(e) => setExpectedIdNumber(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="expected-ip">Expected IP Address</label>
                      <input
                        type="text"
                        id="expected-ip"
                        placeholder="e.g., 192.168.1.1"
                        value={expectedIp}
                        onChange={(e) => setExpectedIp(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="portrait-image">Portrait Image (for Biometric Authentication)</label>
                    <input type="file" id="portrait-image" accept="image/*" onChange={handlePortraitUpload} />
                    <p className="section-desc" style={{ marginTop: "0.25rem", marginBottom: 0 }}>
                      Base64 encoded face image for facial matching. Max 1MB.
                    </p>
                  </div>
                </div>

                <div className="advanced-section">
                  <div className="section-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                    </svg>
                    <span>Custom Metadata</span>
                    <span className="section-badge">JSON</span>
                  </div>
                  <p className="section-desc">Store custom JSON metadata with the session. This data is returned in webhooks and API responses.</p>

                  <div className="form-group">
                    <label htmlFor="session-metadata">Metadata (JSON)</label>
                    <textarea
                      id="session-metadata"
                      placeholder='{"orderId": "12345", "plan": "premium"}'
                      value={sessionMetadata}
                      onChange={(e) => setSessionMetadata(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            <button className="btn" onClick={startWorkflow} disabled={isLoading}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              {isLoading ? "Creating Session..." : "Start with API"}
            </button>

            <div className="toggle-switch-container">
              <span className="toggle-switch-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                Embedded mode
              </span>
              <div
                className={`toggle-switch ${embeddedModeWorkflow ? "active" : ""}`}
                onClick={() => setEmbeddedModeWorkflow(!embeddedModeWorkflow)}
              />
            </div>

            <div className="status-container">
              <div className="status-row">
                <span className="status-label">SDK State</span>
                <span className="status-value">
                  <span className={`status-dot ${status}`} />
                  <span>{status}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={`embedded-preview ${embeddedModeUnilink || embeddedModeWorkflow ? "visible" : ""}`}>
          <div className="embedded-preview-header">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            <h3>Embedded Preview</h3>
          </div>
          <div className="embedded-frame">
            <div className="embedded-frame-content" id="embedded-container" ref={embeddedContainerRef}>
              <div className="embedded-placeholder">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                <span>Start verification to see embedded mode</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <div className="card-header">
            <div className="card-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <line x1="10" y1="9" x2="8" y2="9" />
              </svg>
            </div>
            <h2>Granular Events</h2>
          </div>
          <p>Track real-time progress with 16 different event types. These events let you monitor every step of the verification flow.</p>

          <div className="event-counters">
            <div className="counter-item">
              <span className="counter-dot flow" />
              Flow: <span className="event-counter">{counters.flow}</span>
            </div>
            <div className="counter-item">
              <span className="counter-dot media" />
              Media: <span className="event-counter">{counters.media}</span>
            </div>
            <div className="counter-item">
              <span className="counter-dot verification" />
              Verification: <span className="event-counter">{counters.verification}</span>
            </div>
            <div className="counter-item">
              <span className="counter-dot status" />
              Status: <span className="event-counter">{counters.status}</span>
            </div>
          </div>

          <div className="event-reference">
            <div className="event-category flow">
              <div className="event-category-header">
                <span className="event-category-dot" />
                Flow Events
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:ready</span>
                <span className="event-item-desc">Iframe loaded and ready</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:started</span>
                <span className="event-item-desc">User clicked start</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:step_started</span>
                <span className="event-item-desc">A verification step began</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:step_completed</span>
                <span className="event-item-desc">A step finished successfully</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:completed</span>
                <span className="event-item-desc">Verification flow done</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:cancelled</span>
                <span className="event-item-desc">User cancelled flow</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:close_request</span>
                <span className="event-item-desc">Close requested</span>
              </div>
            </div>

            <div className="event-category media">
              <div className="event-category-header">
                <span className="event-category-dot" />
                Media Events
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:media_started</span>
                <span className="event-item-desc">Camera/mic access started</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:media_captured</span>
                <span className="event-item-desc">Photo/video captured</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:document_selected</span>
                <span className="event-item-desc">Document type & country chosen</span>
              </div>
            </div>

            <div className="event-category verification">
              <div className="event-category-header">
                <span className="event-category-dot" />
                Verification Events
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:verification_submitted</span>
                <span className="event-item-desc">Data sent to backend</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:code_sent</span>
                <span className="event-item-desc">OTP code sent (SMS/Email)</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:code_verified</span>
                <span className="event-item-desc">OTP code verified</span>
              </div>
            </div>

            <div className="event-category status">
              <div className="event-category-header">
                <span className="event-category-dot" />
                Status Events
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:status_updated</span>
                <span className="event-item-desc">Session status changed</span>
              </div>
              <div className="event-item">
                <span className="event-item-name">didit:error</span>
                <span className="event-item-desc">An error occurred</span>
              </div>
            </div>
          </div>

          <div className="event-log-section">
            <div className="event-log-header">
              <span className="event-log-title">Live Event Stream</span>
              <button className="event-log-clear" onClick={clearEvents}>
                Clear
              </button>
            </div>
            <div className="event-log">
              {events.length === 0 ? (
                <div className="event-log-empty">No events yet. Start a verification to see events in real-time.</div>
              ) : (
                events.map((event) => (
                  <div key={event.id} className="event-entry">
                    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <span className={`event-type ${event.category}`}>{event.type}</span>
                      <span className={`event-badge ${event.category}`}>{event.category}</span>
                      <span className="event-time">{event.timestamp}</span>
                    </div>
                    {formatEventData(event.data) && <div className="event-data">{formatEventData(event.data)}</div>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {result && (
          <div className="card" style={{ marginBottom: "1.5rem" }}>
            <div className="card-header">
              <div
                className="card-icon"
                style={{
                  background:
                    result.type === "completed"
                      ? "rgba(16, 185, 129, 0.2)"
                      : result.type === "cancelled"
                      ? "rgba(245, 158, 11, 0.2)"
                      : "rgba(239, 68, 68, 0.2)"
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={result.type === "completed" ? "#10b981" : result.type === "cancelled" ? "#f59e0b" : "#ef4444"}
                  strokeWidth="2"
                >
                  {result.type === "completed" ? (
                    <polyline points="20 6 9 17 4 12" />
                  ) : result.type === "cancelled" ? (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </>
                  ) : (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </>
                  )}
                </svg>
              </div>
              <h2>Verification {result.type.charAt(0).toUpperCase() + result.type.slice(1)}</h2>
            </div>
            <pre
              style={{
                background: "var(--bg-secondary)",
                borderRadius: "var(--radius)",
                padding: "1rem",
                overflow: "auto",
                fontSize: "0.8rem",
                color: "#a5f3fc"
              }}
            >
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </main>

      <footer>
        <p>Didit SDK Web Demo · Built with React + Vite + @didit-protocol/sdk-web</p>
      </footer>

      {!floatingVisible && (
        <button className="floating-toggle-btn" onClick={toggleFloating} title="Show Event Log">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          {floatingBadge > 0 && <span className="floating-badge">{floatingBadge}</span>}
        </button>
      )}

      <div className={`floating-event-panel ${floatingVisible ? "visible" : ""}`}>
        <div className="floating-panel-header">
          <div className="floating-panel-title">
            <span className="live-dot" />
            Live Events
          </div>
          <div className="floating-panel-controls">
            <button className="floating-panel-btn" onClick={clearEvents} title="Clear">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-2 14H7L5 6" />
              </svg>
            </button>
            <button className="floating-panel-btn" onClick={toggleFloating} title="Close">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
        <div className="floating-panel-counters">
          <div className="floating-counter">
            <span className="dot flow" /> {counters.flow}
          </div>
          <div className="floating-counter">
            <span className="dot media" /> {counters.media}
          </div>
          <div className="floating-counter">
            <span className="dot verification" /> {counters.verification}
          </div>
          <div className="floating-counter">
            <span className="dot status" /> {counters.status}
          </div>
        </div>
        <div className="floating-event-log">
          {events.length === 0 ? (
            <div className="event-log-empty">Events will appear here during verification</div>
          ) : (
            events.slice(0, 30).map((event) => (
              <div key={event.id} className="floating-event-entry">
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span className={`event-type ${event.category}`}>{event.type}</span>
                  <span className={`event-badge ${event.category}`}>{event.category}</span>
                </div>
                {formatEventData(event.data) && <div className="event-data">{formatEventData(event.data)}</div>}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

export default App;
