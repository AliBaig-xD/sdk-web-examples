# Didit SDK Demo - Vanilla JS

Vanilla HTML/JavaScript demo for the Didit Web SDK identity verification.

## Setup

```bash
# Install and run
cd ./vanilla
npm install
npm start
```

Open http://localhost:3001

## SDK Integration

```html
<!-- Load SDK via UMD bundle -->
<script src="/sdk/didit-sdk.umd.js"></script>
<script>
  const { DiditSdk } = DiditSDK;

  // State changes
  DiditSdk.shared.onStateChange = (state, error) => {
    console.log('State:', state);
  };

  // Granular events (16 types)
  DiditSdk.shared.onEvent = (event) => {
    console.log('Event:', event.type, event.data);
  };

  // Completion
  DiditSdk.shared.onComplete = (result) => {
    console.log('Result:', result.type);
  };

  // Start verification
  function start() {
    DiditSdk.shared.startVerification({
      url: 'https://verify.didit.me/u/...',
      configuration: {
        loggingEnabled: true,
        showExitConfirmation: true
      }
    });
  }
</script>
```

## Features

- Two integration methods: UniLink URL and Backend Session
- Event counters by category (Flow, Media, Verification, Status)
- Live event stream
- Floating event panel (visible during verification)
- Full result JSON display

## Scripts

```bash
npm start    # Start server on port 3001
```

## Tech Stack

- HTML5
- Vanilla JavaScript
- @didit-protocol/sdk-web (UMD bundle)
