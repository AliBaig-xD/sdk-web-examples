<script setup lang="ts">
import { ref, onMounted } from "vue";
import { DiditSdk } from "@didit-protocol/sdk-web";
import type { DiditSdkState, VerificationEventData, VerificationResult } from "@didit-protocol/sdk-web";

const UNILINK_URL = "https://verify.didit.me/u/qmL8aoowSJu2HKgbmPfxOg";

interface EventLog {
  id: number;
  type: string;
  category: string;
  timestamp: string;
  data?: VerificationEventData;
}

const status = ref<DiditSdkState>("idle");
const events = ref<EventLog[]>([]);
const counters = ref({ flow: 0, media: 0, verification: 0, status: 0 });
const floatingVisible = ref(false);
const floatingBadge = ref(0);
const result = ref<VerificationResult | null>(null);

const workflowId = ref("7d260a07-58f7-4e10-a24c-580ec401e0cb");
const apiKey = ref("W_gHSbmpd_A6T_XFN4BT8p4jHEsIJ7dL82PXYKBGupA");

const advancedOpen = ref(false);
const vendorData = ref("");
const callbackUrl = ref("");
const callbackMethod = ref("");

const contactEmail = ref("");
const contactPhone = ref("");
const sendNotifications = ref(false);
const emailLang = ref("");

const expectedFirstname = ref("");
const expectedLastname = ref("");
const expectedDob = ref("");
const expectedGender = ref("");
const expectedNationality = ref("");
const expectedCountry = ref("");
const expectedAddress = ref("");
const expectedIdNumber = ref("");
const expectedIp = ref("");
const portraitImageBase64 = ref("");

const sessionMetadata = ref("");

const workflowLoading = ref(false);

// Button disabled flags (like vanilla's btn.disabled)
const unilinkBtnDisabled = ref(false);
const workflowBtnDisabled = ref(false);

const unilinkVendorData = ref("");

const embeddedModeUnilink = ref(false);
const embeddedModeWorkflow = ref(false);
const embeddedContainerRef = ref<HTMLDivElement | null>(null);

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

onMounted(() => {
  DiditSdk.shared.onStateChange = (newStatus: DiditSdkState) => {
    status.value = newStatus;
  };
  DiditSdk.shared.onEvent = (event) => {
    const category = getEventCategory(event.type);
    counters.value[category as keyof typeof counters.value]++;
    const newId = (events.value[0]?.id ?? 0) + 1;
    events.value = [{ id: newId, type: event.type, category, timestamp: new Date().toLocaleTimeString(), data: event.data }, ...events.value].slice(
      0,
      50
    );
    if (!floatingVisible.value) floatingBadge.value++;
  };
  DiditSdk.shared.onComplete = (res) => {
    console.log("[Vue Demo] onComplete called:", res);
    result.value = res;
    // Re-enable both buttons like vanilla's showResult() (lines 1896-1897)
    unilinkBtnDisabled.value = false;
    workflowBtnDisabled.value = false;
    workflowLoading.value = false;
  };
});

function prepareEmbeddedContainer() {
  if (embeddedContainerRef.value) {
    embeddedContainerRef.value.innerHTML = "";
  }
}

function startVerification() {
  unilinkBtnDisabled.value = true;
  result.value = null;
  const trimmed = unilinkVendorData.value.trim();
  const url = trimmed ? `${UNILINK_URL}?vendor_data=${encodeURIComponent(trimmed)}` : UNILINK_URL;
  const config: { loggingEnabled: boolean; showExitConfirmation: boolean; embedded?: boolean; embeddedContainerId?: string } = {
    loggingEnabled: true,
    showExitConfirmation: !embeddedModeUnilink.value
  };
  if (embeddedModeUnilink.value) {
    prepareEmbeddedContainer();
    config.embedded = true;
    config.embeddedContainerId = "embedded-container";
  }
  DiditSdk.shared.startVerification({ url, configuration: config });
}

function getContactDetails() {
  if (!contactEmail.value && !contactPhone.value && !sendNotifications.value) return undefined;
  return {
    email: contactEmail.value || undefined,
    phone: contactPhone.value || undefined,
    sendNotificationEmails: sendNotifications.value || undefined,
    emailLang: emailLang.value || undefined
  };
}

function getExpectedDetails() {
  if (
    !expectedFirstname.value &&
    !expectedLastname.value &&
    !expectedDob.value &&
    !expectedGender.value &&
    !expectedNationality.value &&
    !expectedCountry.value &&
    !expectedAddress.value &&
    !expectedIdNumber.value &&
    !expectedIp.value &&
    !portraitImageBase64.value
  ) {
    return undefined;
  }
  return {
    firstName: expectedFirstname.value || undefined,
    lastName: expectedLastname.value || undefined,
    dateOfBirth: expectedDob.value || undefined,
    gender: expectedGender.value || undefined,
    nationality: expectedNationality.value.toUpperCase() || undefined,
    country: expectedCountry.value.toUpperCase() || undefined,
    address: expectedAddress.value || undefined,
    identificationNumber: expectedIdNumber.value || undefined,
    ipAddress: expectedIp.value || undefined,
    portraitImage: portraitImageBase64.value || undefined
  };
}

function getMetadata(): string | undefined {
  if (!sessionMetadata.value.trim()) return undefined;
  try {
    JSON.parse(sessionMetadata.value);
    return sessionMetadata.value;
  } catch {
    console.warn("Invalid JSON metadata");
    return undefined;
  }
}

function handlePortraitUpload(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) {
    portraitImageBase64.value = "";
    return;
  }
  if (file.size > 1024 * 1024) {
    alert("Portrait image must be less than 1MB");
    input.value = "";
    portraitImageBase64.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    const result = ev.target?.result as string;
    const base64 = result.split(",")[1];
    portraitImageBase64.value = base64;
  };
  reader.readAsDataURL(file);
}

async function startWorkflow() {
  if (!workflowId.value.trim()) {
    alert("Please enter a Workflow ID");
    return;
  }
  if (!apiKey.value.trim()) {
    alert("Please enter an API Key");
    return;
  }

  // Like vanilla lines 2300-2302: btn.disabled = true + change text
  workflowBtnDisabled.value = true;
  workflowLoading.value = true;
  result.value = null;

  const contactDetails = getContactDetails();
  const expectedDetails = getExpectedDetails();
  const metadata = getMetadata();

  try {
    const proxyBody: Record<string, unknown> = {
      workflow_id: workflowId.value.trim(),
      api_key: apiKey.value.trim(),
      vendor_data: vendorData.value.trim() || undefined,
      metadata: metadata,
      callback: callbackUrl.value.trim() || undefined,
      callback_method: callbackMethod.value || undefined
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

    console.log("[Demo] Starting with Workflow via proxy:", workflowId.value);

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
      showExitConfirmation: !embeddedModeWorkflow.value
    };
    if (embeddedModeWorkflow.value) {
      prepareEmbeddedContainer();
      config.embedded = true;
      config.embeddedContainerId = "embedded-container";
    }
    DiditSdk.shared.startVerification({ url: verificationUrl, configuration: config });
  } catch (err) {
    console.error("[Demo] Error:", err);
    alert("Error: " + (err instanceof Error ? err.message : String(err)));
    // Like vanilla lines 2403-2405: re-enable button on error
    workflowBtnDisabled.value = false;
  }
  // Like vanilla line 2408-2409: ALWAYS reset text (outside try-catch)
  workflowLoading.value = false;
}

function clearEvents() {
  events.value = [];
  counters.value = { flow: 0, media: 0, verification: 0, status: 0 };
}

function toggleFloating() {
  floatingVisible.value = !floatingVisible.value;
  if (floatingVisible.value) floatingBadge.value = 0;
}

function formatEventData(data?: VerificationEventData) {
  if (!data) return null;
  const parts: string[] = [];
  if (data.step) parts.push(`step: ${data.step}`);
  if (data.sessionId) parts.push(`id: ${data.sessionId.substring(0, 8)}...`);
  if (data.status) parts.push(`status: ${data.status}`);
  if (data.documentType) parts.push(`doc: ${data.documentType}`);
  if (data.country) parts.push(data.country);
  if (data.error) parts.push(`⚠️ ${data.error}`);
  if (data.nextStep) parts.push(`next: ${data.nextStep}`);
  return parts.length > 0 ? parts.join(" | ") : null;
}
</script>

<template>
  <div class="bg-gradient"></div>
  <header>
    <a href="#" class="logo"
      ><span class="logo-icon"
        ><svg viewBox="0 0 32 39" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M27.3867 24.2521V14.7479C27.3867 8.59387 22.1096 3.60504 15.6 3.60504C9.09039 3.60504 3.81332 8.59387 3.81332 14.7479V24.2521C3.81332 30.4061 9.09039 35.395 15.6 35.395C22.1096 35.395 27.3867 30.4061 27.3867 24.2521ZM15.6 0C6.98435 0 0 6.60286 0 14.7479V24.2521C0 32.3971 6.98435 39 15.6 39C24.2156 39 31.2 32.3971 31.2 24.2521V14.7479C31.2 6.60286 24.2156 0 15.6 0Z"
            fill="url(#didit_gradient_vue)"
          />
          <defs>
            <linearGradient id="didit_gradient_vue" x1="15.6" y1="0" x2="1.43" y2="35.64" gradientUnits="userSpaceOnUse">
              <stop stop-color="#493dd1" />
              <stop offset="0.5" stop-color="#2667ff" />
              <stop offset="1" stop-color="#9ecffb" />
            </linearGradient>
          </defs></svg></span
      >Didit SDK Demo</a
    >
    <span class="badge">Vue 3 + Vite</span>
  </header>

  <main>
    <div class="hero">
      <h1>Identity Verification Demo</h1>
      <p>Test the Didit Web SDK with Vue 3. Showcases the SDK's granular event system.</p>
    </div>

    <div class="cards-grid">
      <div class="card">
        <div class="card-header">
          <div class="card-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </div>
          <h2>UniLink URL</h2>
        </div>
        <p>Start verification using a UniLink URL. No backend required - the simplest integration method.</p>

        <div class="info-box">Using test UniLink: <code>didit.me</code></div>

        <div class="form-group">
          <label for="unilink-vendor-data" style="display: flex; align-items: center; gap: 0.375rem">
            Vendor Data <span style="color: var(--text-muted); font-weight: 400">(optional)</span>
            <span class="vendor-data-hint" tabindex="0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" style="vertical-align: middle">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span class="vendor-data-tooltip"
                >Enable <strong>"Allow vendor data without API key"</strong> in your workflow settings on the
                <a href="https://business.didit.me" target="_blank" rel="noreferrer">Didit Console</a> to use this option.</span
              >
            </span>
          </label>
          <input type="text" id="unilink-vendor-data" v-model="unilinkVendorData" placeholder="e.g., user-123 or order-456" />
        </div>

        <button class="btn" @click="startVerification" :disabled="unilinkBtnDisabled || workflowBtnDisabled">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
          </svg>
          Start with UniLink
        </button>
        <div class="toggle-switch-container">
          <span class="toggle-switch-label">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            Embedded mode
          </span>
          <div :class="['toggle-switch', { active: embeddedModeUnilink }]" @click="embeddedModeUnilink = !embeddedModeUnilink"></div>
        </div>
        <div class="status-container">
          <div class="status-row">
            <span class="status-label">SDK State</span>
            <span class="status-value"><span :class="['status-dot', status]"></span>{{ status }}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="9" x2="15" y2="9" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </div>
          <h2>API Integration</h2>
        </div>
        <p>Create a verification session using the Didit API. Configure your workflow and session parameters below.</p>

        <div class="form-group">
          <label for="workflow-id">Workflow ID</label>
          <input type="text" id="workflow-id" v-model="workflowId" placeholder="e.g., d71d0b41-5da4-4ea8-9e84-0455ea477719" />
        </div>

        <div class="form-group">
          <label for="api-key"
            >API Key (from <a href="https://business.didit.me" target="_blank" style="color: var(--accent-hover)">Didit Console</a>)</label
          >
          <input type="text" id="api-key" v-model="apiKey" placeholder="Your API key" autocomplete="off" />
        </div>

        <button type="button" :class="['advanced-toggle', { active: advancedOpen }]" @click="advancedOpen = !advancedOpen">
          <svg class="toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9" /></svg>
          <span>Advanced Options</span>
          <span class="toggle-badge">Session Creation API</span>
        </button>

        <div v-if="advancedOpen" class="advanced-panel visible">
          <div class="advanced-section">
            <div class="section-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3" />
                <path
                  d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"
                />
              </svg>
              <span>Session Options</span>
              <span class="section-badge">Tracking</span>
            </div>
            <p class="section-desc">Configure session tracking and callback options for webhooks and redirects.</p>

            <div class="form-row">
              <div class="form-group">
                <label for="vendor-data">Vendor Data</label>
                <input type="text" id="vendor-data" v-model="vendorData" placeholder="e.g., user-123, order-456" />
              </div>
              <div class="form-group">
                <label for="callback-url">Callback URL</label>
                <input type="url" id="callback-url" v-model="callbackUrl" placeholder="https://your-site.com/callback" />
              </div>
            </div>

            <div class="form-group">
              <label for="callback-method">Callback Method</label>
              <select id="callback-method" v-model="callbackMethod">
                <option value="">Default (initiator)</option>
                <option value="initiator">Initiator - Device that started the flow</option>
                <option value="completer">Completer - Device that finishes the flow</option>
                <option value="both">Both - Either device can trigger callback</option>
              </select>
            </div>
          </div>

          <div class="advanced-section">
            <div class="section-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
                />
              </svg>
              <span>Contact Details</span>
              <span class="section-badge">Pre-fill verification</span>
            </div>
            <p class="section-desc">Pre-fill email and phone for Email/Phone verification steps.</p>

            <div class="form-row">
              <div class="form-group">
                <label for="contact-email">Email</label>
                <input type="email" id="contact-email" v-model="contactEmail" placeholder="user@example.com" />
              </div>
              <div class="form-group">
                <label for="contact-phone">Phone (E.164)</label>
                <input type="tel" id="contact-phone" v-model="contactPhone" placeholder="+14155552671" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group checkbox-group">
                <input type="checkbox" id="send-notifications" v-model="sendNotifications" />
                <label for="send-notifications">Send email notifications</label>
              </div>
              <div class="form-group">
                <label for="email-lang">Email Language</label>
                <select id="email-lang" v-model="emailLang">
                  <option value="">Auto-detect</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                </select>
              </div>
            </div>
          </div>

          <div class="advanced-section">
            <div class="section-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <polyline points="17 11 19 13 23 9" />
              </svg>
              <span>Expected Details</span>
              <span class="section-badge">Cross-validation</span>
            </div>
            <p class="section-desc">Provide expected user details for automatic cross-validation against document data.</p>

            <div class="form-row">
              <div class="form-group">
                <label for="expected-firstname">First Name</label>
                <input type="text" id="expected-firstname" v-model="expectedFirstname" placeholder="John" />
              </div>
              <div class="form-group">
                <label for="expected-lastname">Last Name</label>
                <input type="text" id="expected-lastname" v-model="expectedLastname" placeholder="Doe" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="expected-dob">Date of Birth</label>
                <input type="date" id="expected-dob" v-model="expectedDob" />
              </div>
              <div class="form-group">
                <label for="expected-gender">Gender</label>
                <select id="expected-gender" v-model="expectedGender">
                  <option value="">Not specified</option>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="expected-nationality">Nationality (ISO 3166-1 alpha-3)</label>
                <input type="text" id="expected-nationality" v-model="expectedNationality" placeholder="USA" maxlength="3" />
              </div>
              <div class="form-group">
                <label for="expected-country">Country (ISO 3166-1 alpha-3)</label>
                <input type="text" id="expected-country" v-model="expectedCountry" placeholder="USA" maxlength="3" />
              </div>
            </div>

            <div class="form-group">
              <label for="expected-address">Address</label>
              <input type="text" id="expected-address" v-model="expectedAddress" placeholder="123 Main St, City, State" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="expected-id-number">ID / Tax Number</label>
                <input type="text" id="expected-id-number" v-model="expectedIdNumber" placeholder="Document or tax ID" />
              </div>
              <div class="form-group">
                <label for="expected-ip">Expected IP Address</label>
                <input type="text" id="expected-ip" v-model="expectedIp" placeholder="e.g., 192.168.1.1" />
              </div>
            </div>

            <div class="form-group">
              <label for="portrait-image">Portrait Image (for Biometric Authentication)</label>
              <input type="file" id="portrait-image" accept="image/*" @change="handlePortraitUpload" />
              <p class="section-desc" style="margin-top: 0.25rem; margin-bottom: 0">Base64 encoded face image for facial matching. Max 1MB.</p>
            </div>
          </div>

          <div class="advanced-section">
            <div class="section-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>Custom Metadata</span>
              <span class="section-badge">JSON</span>
            </div>
            <p class="section-desc">Store custom JSON metadata with the session. This data is returned in webhooks and API responses.</p>

            <div class="form-group">
              <label for="session-metadata">Metadata (JSON)</label>
              <textarea id="session-metadata" v-model="sessionMetadata" placeholder='{"orderId": "12345", "plan": "premium"}'></textarea>
            </div>
          </div>
        </div>

        <button class="btn" @click="startWorkflow" :disabled="unilinkBtnDisabled || workflowBtnDisabled">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          {{ workflowLoading ? "Creating Session..." : "Start with API" }}
        </button>
        <div class="toggle-switch-container">
          <span class="toggle-switch-label">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            Embedded mode
          </span>
          <div :class="['toggle-switch', { active: embeddedModeWorkflow }]" @click="embeddedModeWorkflow = !embeddedModeWorkflow"></div>
        </div>
        <div class="status-container">
          <div class="status-row">
            <span class="status-label">SDK State</span>
            <span class="status-value"><span :class="['status-dot', status]"></span>{{ status }}</span>
          </div>
        </div>
      </div>
    </div>

    <div :class="['embedded-preview', { visible: embeddedModeUnilink || embeddedModeWorkflow }]">
      <div class="embedded-preview-header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
        <h3>Embedded Preview</h3>
      </div>
      <div class="embedded-frame">
        <div class="embedded-frame-content" id="embedded-container" ref="embeddedContainerRef">
          <div class="embedded-placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            <span>Start verification to see embedded mode</span>
          </div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom: 1.5rem">
      <div class="card-header">
        <div class="card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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

      <div class="event-counters">
        <div class="counter-item">
          <span class="counter-dot flow"></span>Flow: <span class="event-counter">{{ counters.flow }}</span>
        </div>
        <div class="counter-item">
          <span class="counter-dot media"></span>Media: <span class="event-counter">{{ counters.media }}</span>
        </div>
        <div class="counter-item">
          <span class="counter-dot verification"></span>Verification: <span class="event-counter">{{ counters.verification }}</span>
        </div>
        <div class="counter-item">
          <span class="counter-dot status"></span>Status: <span class="event-counter">{{ counters.status }}</span>
        </div>
      </div>

      <div class="event-reference">
        <div class="event-category flow">
          <div class="event-category-header"><span class="event-category-dot"></span>Flow Events</div>
          <div class="event-item"><span class="event-item-name">didit:ready</span><span class="event-item-desc">Iframe loaded and ready</span></div>
          <div class="event-item"><span class="event-item-name">didit:started</span><span class="event-item-desc">User clicked start</span></div>
          <div class="event-item">
            <span class="event-item-name">didit:step_started</span><span class="event-item-desc">A verification step began</span>
          </div>
          <div class="event-item">
            <span class="event-item-name">didit:step_completed</span><span class="event-item-desc">A step finished successfully</span>
          </div>
          <div class="event-item">
            <span class="event-item-name">didit:completed</span><span class="event-item-desc">Verification flow done</span>
          </div>
          <div class="event-item"><span class="event-item-name">didit:cancelled</span><span class="event-item-desc">User cancelled flow</span></div>
          <div class="event-item"><span class="event-item-name">didit:close_request</span><span class="event-item-desc">Close requested</span></div>
        </div>
        <div class="event-category media">
          <div class="event-category-header"><span class="event-category-dot"></span>Media Events</div>
          <div class="event-item">
            <span class="event-item-name">didit:media_started</span><span class="event-item-desc">Camera/mic access started</span>
          </div>
          <div class="event-item">
            <span class="event-item-name">didit:media_captured</span><span class="event-item-desc">Photo/video captured</span>
          </div>
          <div class="event-item">
            <span class="event-item-name">didit:document_selected</span><span class="event-item-desc">Document type & country chosen</span>
          </div>
        </div>
        <div class="event-category verification">
          <div class="event-category-header"><span class="event-category-dot"></span>Verification Events</div>
          <div class="event-item">
            <span class="event-item-name">didit:verification_submitted</span><span class="event-item-desc">Data sent to backend</span>
          </div>
          <div class="event-item">
            <span class="event-item-name">didit:code_sent</span><span class="event-item-desc">OTP code sent (SMS/Email)</span>
          </div>
          <div class="event-item"><span class="event-item-name">didit:code_verified</span><span class="event-item-desc">OTP code verified</span></div>
        </div>
        <div class="event-category status">
          <div class="event-category-header"><span class="event-category-dot"></span>Status Events</div>
          <div class="event-item">
            <span class="event-item-name">didit:status_updated</span><span class="event-item-desc">Session status changed</span>
          </div>
          <div class="event-item"><span class="event-item-name">didit:error</span><span class="event-item-desc">An error occurred</span></div>
        </div>
      </div>

      <div class="event-log-section">
        <div class="event-log-header">
          <span class="event-log-title">Live Event Stream</span>
          <button class="event-log-clear" @click="clearEvents">Clear</button>
        </div>
        <div class="event-log">
          <div v-if="events.length === 0" class="event-log-empty">No events yet. Start a verification to see events in real-time.</div>
          <div v-for="event in events" :key="event.id" class="event-entry">
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap">
              <span :class="['event-type', event.category]">{{ event.type }}</span>
              <span :class="['event-badge', event.category]">{{ event.category }}</span>
              <span class="event-time">{{ event.timestamp }}</span>
            </div>
            <div v-if="formatEventData(event.data)" class="event-data">{{ formatEventData(event.data) }}</div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="result" class="card" style="margin-bottom: 1.5rem">
      <div class="card-header">
        <div
          class="card-icon"
          :style="{
            background:
              result.type === 'completed'
                ? 'rgba(16, 185, 129, 0.2)'
                : result.type === 'cancelled'
                ? 'rgba(245, 158, 11, 0.2)'
                : 'rgba(239, 68, 68, 0.2)'
          }"
        >
          <svg v-if="result.type === 'completed'" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <svg v-else-if="result.type === 'cancelled'" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2>Verification {{ result.type.charAt(0).toUpperCase() + result.type.slice(1) }}</h2>
      </div>
      <pre style="background: var(--bg-secondary); border-radius: var(--radius); padding: 1rem; font-size: 0.8rem; color: #a5f3fc; overflow: auto">{{
        JSON.stringify(result, null, 2)
      }}</pre>
    </div>
  </main>

  <footer>Didit SDK Demo · Built with Vue 3 + Vite + @didit-protocol/sdk-web</footer>

  <button v-if="!floatingVisible" class="floating-toggle-btn" @click="toggleFloating">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
    <span v-if="floatingBadge > 0" class="floating-badge">{{ floatingBadge }}</span>
  </button>

  <div :class="['floating-event-panel', { visible: floatingVisible }]">
    <div class="floating-panel-header">
      <div class="floating-panel-title"><span class="live-dot"></span>Live Events</div>
      <div class="floating-panel-controls">
        <button class="floating-panel-btn" @click="clearEvents">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-2 14H7L5 6" />
          </svg>
        </button>
        <button class="floating-panel-btn" @click="toggleFloating">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
    <div class="floating-panel-counters">
      <div class="floating-counter"><span class="dot flow"></span>{{ counters.flow }}</div>
      <div class="floating-counter"><span class="dot media"></span>{{ counters.media }}</div>
      <div class="floating-counter"><span class="dot verification"></span>{{ counters.verification }}</div>
      <div class="floating-counter"><span class="dot status"></span>{{ counters.status }}</div>
    </div>
    <div class="floating-event-log">
      <div v-if="events.length === 0" class="event-log-empty">Events will appear here</div>
      <div v-for="event in events.slice(0, 30)" :key="event.id" class="floating-event-entry">
        <span :class="['event-type', event.category]">{{ event.type }}</span>
        <span :class="['event-badge', event.category]">{{ event.category }}</span>
        <div v-if="formatEventData(event.data)" class="event-data">{{ formatEventData(event.data) }}</div>
      </div>
    </div>
  </div>
</template>

<style>
@import url("https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000&display=swap");

:root {
  --bg-primary: #0f1120;
  --bg-secondary: #1a1d2e;
  --bg-card: #242838;
  --accent: #2667ff;
  --accent-hover: #4080ff;
  --accent-glow: rgba(38, 103, 255, 0.4);
  --success: #10b981;
  --warning: #f59e0b;
  --error: #ef4444;
  --text-primary: #fefefe;
  --text-secondary: #9da1a1;
  --text-muted: #6b7280;
  --border: #363a4d;
  --radius: 12px;
  --radius-lg: 20px;
}
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
body {
  font-family: "DM Sans", system-ui, sans-serif;
  background: var(--bg-primary);
  color: var(--text-primary);
  min-height: 100vh;
}
.bg-gradient {
  position: fixed;
  inset: 0;
  background: radial-gradient(ellipse 80% 50% at 50% -20%, rgba(38, 103, 255, 0.15), transparent),
    radial-gradient(ellipse 60% 40% at 100% 100%, rgba(73, 61, 209, 0.1), transparent);
  pointer-events: none;
  z-index: -1;
}
header {
  padding: 1.5rem 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
  background: rgba(15, 17, 32, 0.9);
  backdrop-filter: blur(12px);
  position: sticky;
  top: 0;
  z-index: 100;
}
.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  text-decoration: none;
}
.logo-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.logo-icon svg {
  width: 100%;
  height: 100%;
}
.badge {
  padding: 0.25rem 0.75rem;
  background: rgba(38, 103, 255, 0.15);
  border: 1px solid rgba(38, 103, 255, 0.3);
  border-radius: 20px;
  font-size: 0.75rem;
  color: var(--accent-hover);
}
main {
  max-width: 1000px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
}
.hero {
  text-align: center;
  margin-bottom: 3rem;
}
.hero h1 {
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  margin-bottom: 1rem;
  background: linear-gradient(135deg, var(--text-primary), var(--text-secondary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.hero p {
  font-size: 1.1rem;
  color: var(--text-secondary);
  max-width: 600px;
  margin: 0 auto;
}
.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 2rem;
  transition: all 0.3s;
}
.card:hover {
  border-color: var(--accent);
  box-shadow: 0 0 40px var(--accent-glow);
}
.card-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.card-icon {
  width: 48px;
  height: 48px;
  background: rgba(38, 103, 255, 0.1);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
}
.card-icon svg {
  width: 24px;
  height: 24px;
  stroke: var(--accent);
}
.card h2 {
  font-size: 1.25rem;
  font-weight: 600;
}
.card > p {
  color: var(--text-secondary);
  font-size: 0.95rem;
  margin-bottom: 1.5rem;
}
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.875rem 1.5rem;
  background: linear-gradient(135deg, #493dd1, #2667ff);
  border: none;
  border-radius: var(--radius);
  color: white;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
}
.btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px var(--accent-glow);
}
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}
.btn svg {
  width: 20px;
  height: 20px;
}
.status-container {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
}
.status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.status-label {
  font-size: 0.875rem;
  color: var(--text-secondary);
}
.status-value {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-muted);
}
.status-dot.idle {
  background: var(--text-muted);
}
.status-dot.loading,
.status-dot.creatingSession {
  background: var(--warning);
  animation: pulse 1s infinite;
}
.status-dot.ready {
  background: var(--success);
}
.status-dot.error {
  background: var(--error);
}
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
.event-counters {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin: 1rem 0;
}
.counter-item {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  color: var(--text-secondary);
}
.counter-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.counter-dot.flow {
  background: #60a5fa;
}
.counter-dot.media {
  background: #34d399;
}
.counter-dot.verification {
  background: #fbbf24;
}
.counter-dot.status {
  background: #f472b6;
}
.event-counter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: var(--accent);
  border-radius: 10px;
  font-size: 0.7rem;
  font-weight: 600;
  color: white;
}
.event-log-section {
  margin-top: 1rem;
}
.event-log-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}
.event-log-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.event-log-clear {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 0.75rem;
  font-family: inherit;
}
.event-log {
  max-height: 400px;
  overflow-y: auto;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  padding: 0.75rem;
}
.event-entry {
  padding: 0.75rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.8rem;
}
.event-entry:last-child {
  border-bottom: none;
}
.event-type {
  font-family: "Fira Code", Monaco, monospace;
  font-weight: 600;
}
.event-type.flow {
  color: #60a5fa;
}
.event-type.media {
  color: #34d399;
}
.event-type.verification {
  color: #fbbf24;
}
.event-type.status {
  color: #f472b6;
}
.event-badge {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  border-radius: 4px;
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  margin-left: 0.5rem;
}
.event-badge.flow {
  background: rgba(96, 165, 250, 0.15);
  color: #60a5fa;
}
.event-badge.media {
  background: rgba(52, 211, 153, 0.15);
  color: #34d399;
}
.event-badge.verification {
  background: rgba(251, 191, 36, 0.15);
  color: #fbbf24;
}
.event-badge.status {
  background: rgba(244, 114, 182, 0.15);
  color: #f472b6;
}
.event-time {
  color: var(--text-muted);
  font-size: 0.7rem;
  margin-left: 0.5rem;
}
.event-data {
  margin: 0.25rem 0 0 0;
  font-size: 0.7rem;
  color: var(--text-secondary);
  background: var(--bg-primary);
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-family: "Fira Code", Monaco, monospace;
}
.event-log-empty {
  color: var(--text-muted);
  text-align: center;
  padding: 1rem;
  font-size: 0.8rem;
}
.floating-toggle-btn {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, #493dd1, #2667ff);
  border: none;
  border-radius: 50%;
  color: white;
  cursor: pointer;
  z-index: 99998;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 20px var(--accent-glow);
}
.floating-toggle-btn .floating-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 20px;
  height: 20px;
  background: var(--error);
  border-radius: 10px;
  font-size: 0.7rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}
.floating-event-panel {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 380px;
  max-height: 400px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  z-index: 99999;
  display: none;
  flex-direction: column;
}
.floating-event-panel.visible {
  display: flex;
}
.floating-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}
.floating-panel-title {
  font-size: 0.875rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.live-dot {
  width: 8px;
  height: 8px;
  background: var(--success);
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}
.floating-panel-controls {
  display: flex;
  gap: 0.5rem;
}
.floating-panel-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
}
.floating-panel-counters {
  display: flex;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  background: var(--bg-primary);
  font-size: 0.7rem;
}
.floating-counter {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: var(--text-secondary);
}
.floating-counter .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.floating-counter .dot.flow {
  background: #60a5fa;
}
.floating-counter .dot.media {
  background: #34d399;
}
.floating-counter .dot.verification {
  background: #fbbf24;
}
.floating-counter .dot.status {
  background: #f472b6;
}
.floating-event-log {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
  max-height: 280px;
}
.floating-event-entry {
  padding: 0.5rem;
  margin-bottom: 0.25rem;
  background: var(--bg-secondary);
  border-radius: 6px;
  font-size: 0.75rem;
}
footer {
  text-align: center;
  padding: 2rem;
  color: var(--text-muted);
  font-size: 0.875rem;
}

.form-group {
  margin-bottom: 1rem;
}
.form-group label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}
.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem 1rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-primary);
  font-size: 0.95rem;
  font-family: inherit;
  transition: all 0.2s;
}
.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(38, 103, 255, 0.2);
}
.form-group input::placeholder,
.form-group textarea::placeholder {
  color: var(--text-muted);
}
.form-group select option {
  background: var(--bg-secondary);
}
.form-group textarea {
  min-height: 60px;
  resize: vertical;
  font-family: "Fira Code", Monaco, monospace;
  font-size: 0.85rem;
}

.info-box {
  background: rgba(38, 103, 255, 0.1);
  border: 1px solid rgba(38, 103, 255, 0.2);
  border-radius: var(--radius);
  padding: 1rem;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  color: var(--text-secondary);
}
.vendor-data-hint {
  position: relative;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  line-height: 1;
}
.vendor-data-tooltip {
  display: none;
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  background: #1a1a2e;
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  padding: 0.625rem 0.75rem;
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--text-secondary);
  white-space: normal;
  width: 260px;
  line-height: 1.5;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  z-index: 10;
  pointer-events: auto;
}
.vendor-data-tooltip::after {
  content: "";
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 6px solid transparent;
  border-top-color: rgba(245, 158, 11, 0.3);
}
.vendor-data-tooltip a {
  color: var(--accent);
  text-decoration: underline;
}
.vendor-data-tooltip strong {
  color: #f59e0b;
}
.vendor-data-hint:hover .vendor-data-tooltip,
.vendor-data-hint:focus .vendor-data-tooltip,
.vendor-data-hint:focus-within .vendor-data-tooltip {
  display: block;
}

.info-box code {
  background: rgba(0, 0, 0, 0.3);
  padding: 0.125rem 0.375rem;
  border-radius: 4px;
  font-family: "Fira Code", Monaco, monospace;
  font-size: 0.8rem;
  color: #a5f3fc;
}

.event-reference {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}
.event-category {
  background: var(--bg-secondary);
  border-radius: var(--radius);
  padding: 1rem;
}
.event-category-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.event-category-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.event-category.flow .event-category-dot {
  background: #60a5fa;
}
.event-category.flow .event-category-header {
  color: #60a5fa;
}
.event-category.media .event-category-dot {
  background: #34d399;
}
.event-category.media .event-category-header {
  color: #34d399;
}
.event-category.verification .event-category-dot {
  background: #fbbf24;
}
.event-category.verification .event-category-header {
  color: #fbbf24;
}
.event-category.status .event-category-dot {
  background: #f472b6;
}
.event-category.status .event-category-header {
  color: #f472b6;
}
.event-item {
  font-size: 0.75rem;
  padding: 0.375rem 0;
  border-bottom: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}
.event-item:last-child {
  border-bottom: none;
}
.event-item-name {
  font-family: "Fira Code", Monaco, monospace;
  font-weight: 500;
  color: var(--text-primary);
}
.event-item-desc {
  color: var(--text-muted);
  font-size: 0.7rem;
}

/* Advanced Options */
.advanced-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
}
.advanced-toggle:hover {
  border-color: var(--accent);
  color: var(--text-primary);
}
.advanced-toggle.active {
  border-color: var(--accent);
  background: rgba(38, 103, 255, 0.1);
  color: var(--text-primary);
}
.toggle-icon {
  width: 16px;
  height: 16px;
  transition: transform 0.3s ease;
}
.advanced-toggle.active .toggle-icon {
  transform: rotate(180deg);
}
.toggle-badge {
  margin-left: auto;
  padding: 0.125rem 0.5rem;
  background: rgba(38, 103, 255, 0.15);
  border-radius: 4px;
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.advanced-panel {
  display: none;
  margin-bottom: 1rem;
  padding: 1rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  animation: slideDown 0.3s ease;
}
.advanced-panel.visible {
  display: block;
}
@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.advanced-section {
  padding: 1rem;
  margin-bottom: 1rem;
  background: var(--bg-primary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.advanced-section:last-child {
  margin-bottom: 0;
}
.section-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
}
.section-header svg {
  width: 18px;
  height: 18px;
  stroke: var(--accent);
}
.section-badge {
  margin-left: auto;
  padding: 0.125rem 0.375rem;
  background: rgba(52, 211, 153, 0.15);
  border-radius: 4px;
  font-size: 0.6rem;
  font-weight: 600;
  color: #34d399;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.section-desc {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
  line-height: 1.5;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.form-row .form-group {
  margin-bottom: 0.5rem;
}

.checkbox-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.checkbox-group input[type="checkbox"] {
  width: auto;
  accent-color: var(--accent);
}
.checkbox-group label {
  margin-bottom: 0;
  font-size: 0.8rem;
  cursor: pointer;
}

.advanced-panel input,
.advanced-panel select,
.advanced-panel textarea {
  padding: 0.5rem 0.75rem;
  font-size: 0.85rem;
}
.advanced-panel label {
  font-size: 0.75rem;
  margin-bottom: 0.25rem;
}
.advanced-panel input[type="file"] {
  padding: 0.5rem;
  background: var(--bg-primary);
  border: 1px dashed var(--border);
  cursor: pointer;
}
.advanced-panel input[type="file"]:hover {
  border-color: var(--accent);
}

.toggle-switch-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  border: 1px solid var(--border);
}
.toggle-switch-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-secondary);
}
.toggle-switch-label svg {
  width: 18px;
  height: 18px;
  stroke: var(--text-muted);
}
.toggle-switch {
  position: relative;
  width: 48px;
  height: 26px;
  background: var(--border);
  border-radius: 13px;
  cursor: pointer;
  transition: all 0.3s;
}
.toggle-switch.active {
  background: var(--accent);
}
.toggle-switch::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  background: white;
  border-radius: 50%;
  transition: transform 0.3s;
}
.toggle-switch.active::after {
  transform: translateX(22px);
}

.embedded-preview {
  margin-top: 2rem;
  padding: 1.5rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  display: none;
}
.embedded-preview.visible {
  display: block;
}
.embedded-preview-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}
.embedded-preview-header svg {
  width: 24px;
  height: 24px;
  stroke: var(--accent);
}
.embedded-preview-header h3 {
  font-size: 1rem;
  font-weight: 600;
}
.embedded-frame {
  width: 500px;
  height: 700px;
  margin: 0 auto;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
}
.embedded-frame-content {
  width: 100%;
  height: 100%;
}
.embedded-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 1rem;
  color: var(--text-muted);
  font-size: 0.875rem;
}
.embedded-placeholder svg {
  width: 48px;
  height: 48px;
  stroke: var(--text-muted);
  opacity: 0.5;
}
</style>
