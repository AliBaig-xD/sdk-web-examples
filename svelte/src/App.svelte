<script lang="ts">
  import { onMount } from "svelte";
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

  let status: DiditSdkState = $state("idle");
  let events: EventLog[] = $state([]);
  let counters = $state({ flow: 0, media: 0, verification: 0, status: 0 });
  let floatingVisible = $state(false);
  let floatingBadge = $state(0);
  let result: VerificationResult | null = $state(null);

  let workflowId = $state("7d260a07-58f7-4e10-a24c-580ec401e0cb");
  let apiKey = $state("W_gHSbmpd_A6T_XFN4BT8p4jHEsIJ7dL82PXYKBGupA");

  let advancedOpen = $state(false);
  let vendorData = $state("");
  let callbackUrl = $state("");
  let callbackMethod = $state("");

  let contactEmail = $state("");
  let contactPhone = $state("");
  let sendNotifications = $state(false);
  let emailLang = $state("");

  let expectedFirstname = $state("");
  let expectedLastname = $state("");
  let expectedDob = $state("");
  let expectedGender = $state("");
  let expectedNationality = $state("");
  let expectedCountry = $state("");
  let expectedAddress = $state("");
  let expectedIdNumber = $state("");
  let expectedIp = $state("");
  let portraitImageBase64 = $state("");

  let sessionMetadata = $state("");

  let workflowLoading = $state(false);
  let unilinkLoading = $state(false);

  let unilinkVendorData = $state("");

  let embeddedModeUnilink = $state(false);
  let embeddedModeWorkflow = $state(false);
  let embeddedContainerEl: HTMLDivElement;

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

  onMount(() => {
    DiditSdk.shared.onStateChange = (newStatus: DiditSdkState) => {
      status = newStatus;
    };
    DiditSdk.shared.onEvent = (event) => {
      const category = getEventCategory(event.type);
      counters[category as keyof typeof counters]++;
      const newId = (events[0]?.id ?? 0) + 1;
      events = [{ id: newId, type: event.type, category, timestamp: new Date().toLocaleTimeString(), data: event.data }, ...events].slice(0, 50);
      if (!floatingVisible) floatingBadge++;
    };
    DiditSdk.shared.onComplete = (res) => {
      result = res;
      workflowLoading = false;
      unilinkLoading = false;
      status = "idle";
    };
  });

  function prepareEmbeddedContainer() {
    if (embeddedContainerEl) {
      embeddedContainerEl.innerHTML = "";
    }
  }

  function startVerification() {
    result = null;
    unilinkLoading = true;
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
  }

  function getContactDetails() {
    if (!contactEmail && !contactPhone && !sendNotifications) return undefined;
    return {
      email: contactEmail || undefined,
      phone: contactPhone || undefined,
      sendNotificationEmails: sendNotifications || undefined,
      emailLang: emailLang || undefined
    };
  }

  function getExpectedDetails() {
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
    )
      return undefined;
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
  }

  function getMetadata(): string | undefined {
    if (!sessionMetadata.trim()) return undefined;
    try {
      JSON.parse(sessionMetadata);
      return sessionMetadata;
    } catch {
      return undefined;
    }
  }

  function handlePortraitUpload(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      portraitImageBase64 = "";
      return;
    }
    if (file.size > 1024 * 1024) {
      alert("Portrait image must be less than 1MB");
      input.value = "";
      portraitImageBase64 = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      portraitImageBase64 = (ev.target?.result as string).split(",")[1];
    };
    reader.readAsDataURL(file);
  }

  async function startWorkflow() {
    if (!workflowId.trim()) {
      alert("Please enter a Workflow ID");
      return;
    }
    if (!apiKey.trim()) {
      alert("Please enter an API Key");
      return;
    }

    result = null;
    workflowLoading = true;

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

      if (expectedDetails?.portraitImage) proxyBody.portrait_image = expectedDetails.portraitImage;

      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proxyBody)
      });

      if (!response.ok) throw new Error(`API error (${response.status}): ${await response.text()}`);

      const sessionData = await response.json();
      const verificationUrl = sessionData.url || `https://verify.didit.me/session/${sessionData.session_token}`;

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
      alert("Error: " + (err instanceof Error ? err.message : String(err)));
      workflowLoading = false;
    }
  }

  function clearEvents() {
    events = [];
    counters = { flow: 0, media: 0, verification: 0, status: 0 };
  }
  function toggleFloating() {
    floatingVisible = !floatingVisible;
    if (floatingVisible) floatingBadge = 0;
  }

  function formatEventData(data?: VerificationEventData): string | null {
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

  function isUnilinkLoading() {
    return unilinkLoading;
  }
  function isWorkflowLoading() {
    return workflowLoading;
  }
  function isAnyLoading() {
    return unilinkLoading || workflowLoading;
  }
</script>

<div class="bg-gradient"></div>
<header>
  <a href="#" class="logo"
    ><span class="logo-icon"
      ><svg viewBox="0 0 32 39" fill="none" xmlns="http://www.w3.org/2000/svg"
        ><path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M27.3867 24.2521V14.7479C27.3867 8.59387 22.1096 3.60504 15.6 3.60504C9.09039 3.60504 3.81332 8.59387 3.81332 14.7479V24.2521C3.81332 30.4061 9.09039 35.395 15.6 35.395C22.1096 35.395 27.3867 30.4061 27.3867 24.2521ZM15.6 0C6.98435 0 0 6.60286 0 14.7479V24.2521C0 32.3971 6.98435 39 15.6 39C24.2156 39 31.2 32.3971 31.2 24.2521V14.7479C31.2 6.60286 24.2156 0 15.6 0Z"
          fill="url(#didit_gradient_svelte)"
        /><defs
          ><linearGradient id="didit_gradient_svelte" x1="15.6" y1="0" x2="1.43" y2="35.64" gradientUnits="userSpaceOnUse"
            ><stop stop-color="#493dd1" /><stop offset="0.5" stop-color="#2667ff" /><stop offset="1" stop-color="#9ecffb" /></linearGradient
          ></defs
        ></svg
      ></span
    >Didit SDK Demo</a
  >
  <span class="badge">Svelte 5 + Vite</span>
</header>

<main>
  <div class="hero">
    <h1>Identity Verification Demo</h1>
    <p>Test the Didit Web SDK with Svelte 5. Showcases the SDK's granular event system.</p>
  </div>

  <div class="cards-grid">
    <section class="card">
      <div class="card-header">
        <div class="card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            ><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path
              d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
            /></svg
          >
        </div>
        <h2>UniLink URL</h2>
      </div>
      <p>Start verification using a UniLink URL. No backend required - the simplest integration method.</p>

      <div class="info-box">Using test UniLink: <code>didit.me</code></div>

      <div class="form-group">
        <label for="unilink-vendor-data" style="display: flex; align-items: center; gap: 0.375rem;">
          Vendor Data <span style="color: var(--text-muted); font-weight: 400;">(optional)</span>
          <span class="vendor-data-hint" tabindex="0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" style="vertical-align: middle;">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line
                x1="12"
                y1="9"
                x2="12"
                y2="13"
              /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span class="vendor-data-tooltip"
              >Enable <strong>"Allow vendor data without API key"</strong> in your workflow settings on the
              <a href="https://business.didit.me" target="_blank" rel="noreferrer">Didit Console</a> to use this option.</span
            >
          </span>
        </label>
        <input type="text" id="unilink-vendor-data" bind:value={unilinkVendorData} placeholder="e.g., user-123 or order-456" />
      </div>

      <button class="btn" onclick={startVerification} disabled={isAnyLoading()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          ><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></svg
        >
        {isUnilinkLoading() ? "Loading..." : "Start with UniLink"}
      </button>
      <div class="toggle-switch-container">
        <span class="toggle-switch-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            ><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line
              x1="12"
              y1="17"
              x2="12"
              y2="21"
            /></svg
          >
          Embedded mode
        </span>
        <div class="toggle-switch" class:active={embeddedModeUnilink} onclick={() => (embeddedModeUnilink = !embeddedModeUnilink)}></div>
      </div>
      <div class="status-container">
        <div class="status-row">
          <span class="status-label">SDK State</span>
          <span class="status-value"><span class="status-dot {status}"></span>{status}</span>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div class="card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            ><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="9" y1="9" x2="15" y2="9" /><line
              x1="9"
              y1="15"
              x2="15"
              y2="15"
            /></svg
          >
        </div>
        <h2>API Integration</h2>
      </div>
      <p>Create a verification session using the Didit API. Configure your workflow and session parameters below.</p>

      <div class="form-group">
        <label for="workflow-id">Workflow ID</label>
        <input type="text" id="workflow-id" bind:value={workflowId} placeholder="e.g., d71d0b41-5da4-4ea8-9e84-0455ea477719" />
      </div>

      <div class="form-group">
        <label for="api-key">API Key (from <a href="https://business.didit.me" target="_blank" class="link">Didit Console</a>)</label>
        <input type="text" id="api-key" bind:value={apiKey} placeholder="Your API key" autocomplete="off" />
      </div>

      <button type="button" class="advanced-toggle" class:active={advancedOpen} onclick={() => (advancedOpen = !advancedOpen)}>
        <svg class="toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9" /></svg>
        <span>Advanced Options</span>
        <span class="toggle-badge">Session Creation API</span>
      </button>

      {#if advancedOpen}
        <div class="advanced-panel visible">
          <div class="advanced-section">
            <div class="section-header"><span>Session Options</span><span class="section-badge">Tracking</span></div>
            <div class="form-row">
              <div class="form-group">
                <label for="vendor-data">Vendor Data</label><input
                  type="text"
                  id="vendor-data"
                  bind:value={vendorData}
                  placeholder="e.g., user-123"
                />
              </div>
              <div class="form-group">
                <label for="callback-url">Callback URL</label><input
                  type="url"
                  id="callback-url"
                  bind:value={callbackUrl}
                  placeholder="https://your-site.com/callback"
                />
              </div>
            </div>
            <div class="form-group">
              <label for="callback-method">Callback Method</label>
              <select id="callback-method" bind:value={callbackMethod}>
                <option value="">Default (initiator)</option>
                <option value="initiator">Initiator</option>
                <option value="completer">Completer</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div class="advanced-section">
            <div class="section-header"><span>Contact Details</span><span class="section-badge">Pre-fill</span></div>
            <div class="form-row">
              <div class="form-group">
                <label for="contact-email">Email</label><input
                  type="email"
                  id="contact-email"
                  bind:value={contactEmail}
                  placeholder="user@example.com"
                />
              </div>
              <div class="form-group">
                <label for="contact-phone">Phone (E.164)</label><input
                  type="tel"
                  id="contact-phone"
                  bind:value={contactPhone}
                  placeholder="+14155552671"
                />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group checkbox-group">
                <input type="checkbox" id="send-notifications" bind:checked={sendNotifications} /><label for="send-notifications"
                  >Send email notifications</label
                >
              </div>
              <div class="form-group">
                <label for="email-lang">Email Language</label><select id="email-lang" bind:value={emailLang}
                  ><option value="">Auto-detect</option><option value="en">English</option><option value="es">Español</option></select
                >
              </div>
            </div>
          </div>

          <div class="advanced-section">
            <div class="section-header"><span>Expected Details</span><span class="section-badge">Cross-validation</span></div>
            <div class="form-row">
              <div class="form-group">
                <label for="expected-firstname">First Name</label><input
                  type="text"
                  id="expected-firstname"
                  bind:value={expectedFirstname}
                  placeholder="John"
                />
              </div>
              <div class="form-group">
                <label for="expected-lastname">Last Name</label><input
                  type="text"
                  id="expected-lastname"
                  bind:value={expectedLastname}
                  placeholder="Doe"
                />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="expected-dob">Date of Birth</label><input type="date" id="expected-dob" bind:value={expectedDob} />
              </div>
              <div class="form-group">
                <label for="expected-gender">Gender</label><select id="expected-gender" bind:value={expectedGender}
                  ><option value="">Not specified</option><option value="M">Male</option><option value="F">Female</option></select
                >
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="expected-nationality">Nationality (ISO)</label><input
                  type="text"
                  id="expected-nationality"
                  bind:value={expectedNationality}
                  placeholder="USA"
                  maxlength="3"
                />
              </div>
              <div class="form-group">
                <label for="expected-country">Country (ISO)</label><input
                  type="text"
                  id="expected-country"
                  bind:value={expectedCountry}
                  placeholder="USA"
                  maxlength="3"
                />
              </div>
            </div>
            <div class="form-group">
              <label for="expected-address">Address</label><input
                type="text"
                id="expected-address"
                bind:value={expectedAddress}
                placeholder="123 Main St, City"
              />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="expected-id-number">ID / Tax Number</label><input
                  type="text"
                  id="expected-id-number"
                  bind:value={expectedIdNumber}
                  placeholder="Document ID"
                />
              </div>
              <div class="form-group">
                <label for="expected-ip">Expected IP</label><input type="text" id="expected-ip" bind:value={expectedIp} placeholder="192.168.1.1" />
              </div>
            </div>
            <div class="form-group">
              <label for="portrait-image">Portrait Image</label><input
                type="file"
                id="portrait-image"
                accept="image/*"
                onchange={handlePortraitUpload}
              />
            </div>
          </div>

          <div class="advanced-section">
            <div class="section-header"><span>Custom Metadata</span><span class="section-badge">JSON</span></div>
            <div class="form-group">
              <label for="session-metadata">Metadata (JSON)</label><textarea
                id="session-metadata"
                bind:value={sessionMetadata}
                placeholder="Example: orderId, plan"
              ></textarea>
            </div>
          </div>
        </div>
      {/if}

      <button class="btn" onclick={startWorkflow} disabled={isAnyLoading()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          ><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg
        >
        {isWorkflowLoading() ? "Creating Session..." : "Start with API"}
      </button>
      <div class="toggle-switch-container">
        <span class="toggle-switch-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            ><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line
              x1="12"
              y1="17"
              x2="12"
              y2="21"
            /></svg
          >
          Embedded mode
        </span>
        <div class="toggle-switch" class:active={embeddedModeWorkflow} onclick={() => (embeddedModeWorkflow = !embeddedModeWorkflow)}></div>
      </div>
      <div class="status-container">
        <div class="status-row">
          <span class="status-label">SDK State</span>
          <span class="status-value"><span class="status-dot {status}"></span>{status}</span>
        </div>
      </div>
    </section>
  </div>

  <div class="embedded-preview" class:visible={embeddedModeUnilink || embeddedModeWorkflow}>
    <div class="embedded-preview-header">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
        ><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg
      >
      <h3>Embedded Preview</h3>
    </div>
    <div class="embedded-frame">
      <div class="embedded-frame-content" id="embedded-container" bind:this={embeddedContainerEl}>
        <div class="embedded-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            ><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line
              x1="12"
              y1="17"
              x2="12"
              y2="21"
            /></svg
          >
          <span>Start verification to see embedded mode</span>
        </div>
      </div>
    </div>
  </div>

  <section class="card" style="margin-bottom: 1.5rem;">
    <div class="card-header">
      <div class="card-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          ><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /></svg
        >
      </div>
      <h2>Granular Events</h2>
    </div>
    <p>Track real-time progress with 16 different event types.</p>

    <div class="event-counters">
      <div class="counter-item"><span class="counter-dot flow"></span>Flow: <span class="event-counter">{counters.flow}</span></div>
      <div class="counter-item"><span class="counter-dot media"></span>Media: <span class="event-counter">{counters.media}</span></div>
      <div class="counter-item">
        <span class="counter-dot verification"></span>Verification: <span class="event-counter">{counters.verification}</span>
      </div>
      <div class="counter-item"><span class="counter-dot status"></span>Status: <span class="event-counter">{counters.status}</span></div>
    </div>

    <div class="event-log-section">
      <div class="event-log-header">
        <span class="event-log-title">Live Event Stream</span>
        <button class="event-log-clear" onclick={clearEvents}>Clear</button>
      </div>
      <div class="event-log">
        {#if events.length === 0}
          <p class="event-log-empty">No events yet. Start a verification to see events.</p>
        {:else}
          {#each events as event (event.id)}
            <div class="event-entry">
              <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                <span class="event-type {event.category}">{event.type}</span>
                <span class="event-badge {event.category}">{event.category}</span>
                <span class="event-time">{event.timestamp}</span>
              </div>
              {#if formatEventData(event.data)}
                <div class="event-data">{formatEventData(event.data)}</div>
              {/if}
            </div>
          {/each}
        {/if}
      </div>
    </div>
  </section>

  {#if result}
    <section class="card" style="margin-bottom: 1.5rem;">
      <div class="card-header">
        <div
          class="card-icon"
          style="background: {result.type === 'completed'
            ? 'rgba(16, 185, 129, 0.2)'
            : result.type === 'cancelled'
              ? 'rgba(245, 158, 11, 0.2)'
              : 'rgba(239, 68, 68, 0.2)'}"
        >
          {#if result.type === "completed"}<svg viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"
              ><polyline points="20 6 9 17 4 12" /></svg
            >
          {:else}<svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10" /></svg>{/if}
        </div>
        <h2>Verification {result.type.charAt(0).toUpperCase() + result.type.slice(1)}</h2>
      </div>
      <pre
        style="background: var(--bg-secondary); border-radius: var(--radius); padding: 1rem; font-size: 0.8rem; color: #a5f3fc; overflow: auto;">{JSON.stringify(
          result,
          null,
          2
        )}</pre>
    </section>
  {/if}
</main>

<footer>Didit SDK Demo · Built with Svelte 5 + Vite + @didit-protocol/sdk-web</footer>

{#if !floatingVisible}
  <button class="floating-toggle-btn" onclick={toggleFloating}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      ><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /></svg
    >
    {#if floatingBadge > 0}<span class="floating-badge">{floatingBadge}</span>{/if}
  </button>
{/if}

<div class="floating-event-panel" class:visible={floatingVisible}>
  <div class="floating-panel-header">
    <div class="floating-panel-title"><span class="live-dot"></span>Live Events</div>
    <div class="floating-panel-controls">
      <button class="floating-panel-btn" onclick={clearEvents}
        ><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          ><polyline points="3 6 5 6 21 6" /><path d="M19 6l-2 14H7L5 6" /></svg
        ></button
      >
      <button class="floating-panel-btn" onclick={toggleFloating}
        ><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          ><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg
        ></button
      >
    </div>
  </div>
  <div class="floating-panel-counters">
    <div class="floating-counter"><span class="dot flow"></span>{counters.flow}</div>
    <div class="floating-counter"><span class="dot media"></span>{counters.media}</div>
    <div class="floating-counter"><span class="dot verification"></span>{counters.verification}</div>
    <div class="floating-counter"><span class="dot status"></span>{counters.status}</div>
  </div>
  <div class="floating-event-log">
    {#if events.length === 0}<div class="event-log-empty">Events will appear here</div>
    {:else}{#each events.slice(0, 30) as event (event.id)}<div class="floating-event-entry">
          <span class="event-type {event.category}">{event.type}</span><span class="event-badge {event.category}">{event.category}</span>
        </div>{/each}{/if}
  </div>
</div>

<style>
  @import url("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap");
  :global(:root) {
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
  :global(*) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  :global(body) {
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
  .logo-icon :global(svg) {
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
  .card-icon :global(svg) {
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
  .btn :global(svg) {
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
    font-family: monospace;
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
  .info-box code {
    background: rgba(0, 0, 0, 0.3);
    padding: 0.125rem 0.375rem;
    border-radius: 4px;
    font-family: monospace;
    font-size: 0.8rem;
    color: #a5f3fc;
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
  .link {
    color: var(--accent-hover);
  }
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
    margin-bottom: 1rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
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
  }
  .form-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 0.75rem;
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
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    background: var(--accent);
    border-radius: 10px;
    font-size: 0.7rem;
    font-weight: 600;
    color: white;
    display: inline-flex;
    align-items: center;
    justify-content: center;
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
    font-family: monospace;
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
    margin-top: 0.25rem;
    font-size: 0.7rem;
    color: var(--text-secondary);
    background: var(--bg-primary);
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    font-family: monospace;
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
  .floating-badge {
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
