# Didit SDK Demo - Vanilla JS

Vanilla HTML/JavaScript demo for the Didit Web SDK identity verification.

Check for details about how the sdk works
https://github.com/didit-protocol/sdk-web

## Setup

Get your UniLink URL from the [Didit Console](https://business.didit.me) → Your Workflow → Copy Link.
Update UNILINK_URL in the index.html (script section)

```bash
# Install and run
cd ./vanilla
npm install
npm start
```

Open http://localhost:3000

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

## Tech Stack

- HTML5
- Vanilla JavaScript
- @didit-protocol/sdk-web (UMD bundle)
