import {
  Component,
  OnInit,
  NgZone,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DiditSdk } from '@didit-protocol/sdk-web';
import type {
  DiditSdkState,
  VerificationEventData,
  VerificationResult,
} from '@didit-protocol/sdk-web';

const UNILINK_URL = 'https://verify.didit.me/u/bmL8aoowSJu2HKgbmPfxOg';

interface EventLog {
  id: number;
  type: string;
  category: string;
  timestamp: string;
  data?: VerificationEventData;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
})
export class App implements OnInit, AfterViewInit {
  @ViewChild('embeddedContainer')
  embeddedContainerElRef!: ElementRef<HTMLDivElement>;

  status: DiditSdkState = 'idle';
  events: EventLog[] = [];
  counters = { flow: 0, media: 0, verification: 0, status: 0 };
  floatingVisible = false;
  floatingBadge = 0;
  result: VerificationResult | null = null;

  workflowId = '7d260a07-58f7-4e10-a24c-580ec401e0cb';
  apiKey = 'W_gHSbmpd_A6T_XFN4BT8p4jHEsIJ7dL82PXYKBGupA';
  workflowLoading = false;

  // Button disabled flags (like vanilla's btn.disabled)
  unilinkBtnDisabled = false;
  workflowBtnDisabled = false;

  advancedOpen = false;
  vendorData = '';
  callbackUrl = '';
  callbackMethod = '';

  contactEmail = '';
  contactPhone = '';
  sendNotifications = false;
  emailLang = '';

  expectedFirstname = '';
  expectedLastname = '';
  expectedDob = '';
  expectedGender = '';
  expectedNationality = '';
  expectedCountry = '';
  expectedAddress = '';
  expectedIdNumber = '';
  expectedIp = '';
  portraitImageBase64 = '';

  sessionMetadata = '';

  unilinkVendorData = '';

  embeddedModeUnilink = false;
  embeddedModeWorkflow = false;

  constructor(private ngZone: NgZone, private cdr: ChangeDetectorRef) {}

  ngAfterViewInit() {
    // ViewChild is available after view init
  }

  ngOnInit() {
    DiditSdk.shared.onStateChange = (newStatus: DiditSdkState) => {
      this.ngZone.run(() => {
        this.status = newStatus;
      });
    };

    DiditSdk.shared.onEvent = (event) => {
      this.ngZone.run(() => {
        const category = this.getEventCategory(event.type);
        (this.counters as Record<string, number>)[category]++;
        const newId = (this.events[0]?.id ?? 0) + 1;
        this.events = [
          {
            id: newId,
            type: event.type,
            category,
            timestamp: new Date().toLocaleTimeString(),
            data: event.data,
          },
          ...this.events,
        ].slice(0, 50);
        if (!this.floatingVisible) this.floatingBadge++;
      });
    };

    DiditSdk.shared.onComplete = (res) => {
      this.ngZone.run(() => {
        console.log('[Angular Demo] onComplete called:', res);
        this.result = res;
        // Re-enable both buttons like vanilla's showResult() (lines 1896-1897)
        this.unilinkBtnDisabled = false;
        this.workflowBtnDisabled = false;
        this.workflowLoading = false;
        // Force change detection
        this.cdr.detectChanges();
      });
    };
  }

  getEventCategory(eventType: string): string {
    const flowEvents = [
      'didit:ready',
      'didit:started',
      'didit:step_started',
      'didit:step_completed',
      'didit:completed',
      'didit:cancelled',
      'didit:close_request',
      'didit:step_changed',
    ];
    const mediaEvents = [
      'didit:media_started',
      'didit:media_captured',
      'didit:document_selected',
    ];
    const verificationEvents = [
      'didit:verification_submitted',
      'didit:code_sent',
      'didit:code_verified',
    ];
    if (flowEvents.includes(eventType)) return 'flow';
    if (mediaEvents.includes(eventType)) return 'media';
    if (verificationEvents.includes(eventType)) return 'verification';
    return 'status';
  }

  prepareEmbeddedContainer() {
    if (this.embeddedContainerElRef?.nativeElement) {
      this.embeddedContainerElRef.nativeElement.innerHTML = '';
    }
  }

  startVerification() {
    this.unilinkBtnDisabled = true;
    this.result = null;
    const trimmed = this.unilinkVendorData.trim();
    const url = trimmed
      ? `${UNILINK_URL}?vendor_data=${encodeURIComponent(trimmed)}`
      : UNILINK_URL;
    const config: {
      loggingEnabled: boolean;
      showExitConfirmation: boolean;
      embedded?: boolean;
      embeddedContainerId?: string;
    } = {
      loggingEnabled: true,
      showExitConfirmation: !this.embeddedModeUnilink,
    };
    if (this.embeddedModeUnilink) {
      this.prepareEmbeddedContainer();
      config.embedded = true;
      config.embeddedContainerId = 'embedded-container';
    }
    DiditSdk.shared.startVerification({
      url,
      configuration: config,
    });
  }

  toggleAdvancedOptions() {
    this.advancedOpen = !this.advancedOpen;
  }

  handlePortraitUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.portraitImageBase64 = '';
      return;
    }
    if (file.size > 1024 * 1024) {
      alert('Portrait image must be less than 1MB');
      input.value = '';
      this.portraitImageBase64 = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      this.ngZone.run(() => {
        this.portraitImageBase64 = (e.target?.result as string).split(',')[1];
      });
    };
    reader.readAsDataURL(file);
  }

  getContactDetails() {
    if (!this.contactEmail && !this.contactPhone && !this.sendNotifications)
      return undefined;
    return {
      email: this.contactEmail || undefined,
      phone: this.contactPhone || undefined,
      sendNotificationEmails: this.sendNotifications || undefined,
      emailLang: this.emailLang || undefined,
    };
  }

  getExpectedDetails() {
    if (
      !this.expectedFirstname &&
      !this.expectedLastname &&
      !this.expectedDob &&
      !this.expectedGender &&
      !this.expectedNationality &&
      !this.expectedCountry &&
      !this.expectedAddress &&
      !this.expectedIdNumber &&
      !this.expectedIp &&
      !this.portraitImageBase64
    )
      return undefined;
    return {
      firstName: this.expectedFirstname || undefined,
      lastName: this.expectedLastname || undefined,
      dateOfBirth: this.expectedDob || undefined,
      gender: this.expectedGender || undefined,
      nationality: this.expectedNationality.toUpperCase() || undefined,
      country: this.expectedCountry.toUpperCase() || undefined,
      address: this.expectedAddress || undefined,
      identificationNumber: this.expectedIdNumber || undefined,
      ipAddress: this.expectedIp || undefined,
      portraitImage: this.portraitImageBase64 || undefined,
    };
  }

  getMetadata(): string | undefined {
    if (!this.sessionMetadata.trim()) return undefined;
    try {
      JSON.parse(this.sessionMetadata);
      return this.sessionMetadata;
    } catch {
      return undefined;
    }
  }

  async startWorkflow() {
    if (!this.workflowId.trim()) {
      alert('Please enter a Workflow ID');
      return;
    }
    if (!this.apiKey.trim()) {
      alert('Please enter an API Key');
      return;
    }

    // Like vanilla lines 2300-2302: btn.disabled = true + change text
    this.workflowBtnDisabled = true;
    this.workflowLoading = true;
    this.result = null;

    const contactDetails = this.getContactDetails();
    const expectedDetails = this.getExpectedDetails();
    const metadata = this.getMetadata();

    try {
      const proxyBody: Record<string, unknown> = {
        workflow_id: this.workflowId.trim(),
        api_key: this.apiKey.trim(),
        vendor_data: this.vendorData.trim() || undefined,
        metadata: metadata,
        callback: this.callbackUrl.trim() || undefined,
        callback_method: this.callbackMethod || undefined,
      };

      if (contactDetails) {
        proxyBody['contact_details'] = {
          email: contactDetails.email,
          phone: contactDetails.phone,
          send_notification_emails: contactDetails.sendNotificationEmails,
          email_lang: contactDetails.emailLang,
        };
      }
      if (expectedDetails) {
        proxyBody['expected_details'] = {
          first_name: expectedDetails.firstName,
          last_name: expectedDetails.lastName,
          date_of_birth: expectedDetails.dateOfBirth,
          gender: expectedDetails.gender,
          nationality: expectedDetails.nationality,
          country: expectedDetails.country,
          address: expectedDetails.address,
          identification_number: expectedDetails.identificationNumber,
          ip_address: expectedDetails.ipAddress,
        };
      }
      if (expectedDetails?.portraitImage) {
        proxyBody['portrait_image'] = expectedDetails.portraitImage;
      }

      const response = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proxyBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error (${response.status}): ${errorText}`);
      }

      const sessionData = await response.json();
      const verificationUrl = sessionData.url;

      const config: {
        loggingEnabled: boolean;
        showExitConfirmation: boolean;
        embedded?: boolean;
        embeddedContainerId?: string;
      } = {
        loggingEnabled: true,
        showExitConfirmation: !this.embeddedModeWorkflow,
      };
      if (this.embeddedModeWorkflow) {
        this.prepareEmbeddedContainer();
        config.embedded = true;
        config.embeddedContainerId = 'embedded-container';
      }
      console.log(
        '[Angular Demo] Calling startVerification with URL:',
        verificationUrl
      );
      DiditSdk.shared.startVerification({
        url: verificationUrl,
        configuration: config,
      });
      console.log('[Angular Demo] startVerification called successfully');
    } catch (err) {
      console.error('[Angular Demo] Error in startWorkflow:', err);
      alert('Error: ' + (err instanceof Error ? err.message : String(err)));
      // Like vanilla lines 2403-2405: re-enable button on error
      this.workflowBtnDisabled = false;
    }
    // Like vanilla line 2408-2409: ALWAYS reset text (outside try-catch)
    // Button stays disabled until onComplete
    console.log('[Angular Demo] Resetting workflowLoading to false');
    this.workflowLoading = false;
  }

  clearEvents() {
    this.events = [];
    this.counters = { flow: 0, media: 0, verification: 0, status: 0 };
  }

  toggleFloating() {
    this.floatingVisible = !this.floatingVisible;
    if (this.floatingVisible) this.floatingBadge = 0;
  }

  formatEventData(data?: VerificationEventData): string | null {
    if (!data) return null;
    const parts: string[] = [];
    if (data.step) parts.push(`step: ${data.step}`);
    if (data.sessionId) parts.push(`id: ${data.sessionId.substring(0, 8)}...`);
    if (data.status) parts.push(`status: ${data.status}`);
    if (data.documentType) parts.push(`doc: ${data.documentType}`);
    if (data.country) parts.push(data.country);
    if (data.error) parts.push(`⚠️ ${data.error}`);
    if (data.nextStep) parts.push(`next: ${data.nextStep}`);
    return parts.length > 0 ? parts.join(' | ') : null;
  }
}
