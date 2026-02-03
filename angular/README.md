# Didit SDK Demo - Angular

Angular demo for the Didit Web SDK identity verification.

Check for details about how the sdk works
https://github.com/didit-protocol/sdk-web


## Setup

Get your UniLink URL from the [Didit Console](https://business.didit.me) → Your Workflow → Copy Link.
Update UNILINK_URL in src/app/app.ts

```bash
cd ./angular
npm install
npm start
```

Open http://localhost:4200

## SDK Integration

```typescript
import { Component, OnInit } from '@angular/core';
import { DiditSdk } from '@didit-protocol/sdk-web';
import type { DiditSdkState } from '@didit-protocol/sdk-web';

@Component({
  selector: 'app-root',
  template: `
    <button (click)="startVerification()" [disabled]="status === 'loading'">
      Start Verification
    </button>
  `
})
export class App implements OnInit {
  status: DiditSdkState = 'idle';

  ngOnInit() {
    DiditSdk.shared.onStateChange = (newStatus) => { this.status = newStatus; };
    DiditSdk.shared.onEvent = (event) => console.log(event.type, event.data);
    DiditSdk.shared.onComplete = (result) => console.log(result);
  }

  startVerification() {
    DiditSdk.shared.startVerification({
      url: 'https://verify.didit.me/u/...'
    });
  }
}
```

## Tech Stack

- Angular 21
- TypeScript
- @didit-protocol/sdk-web
