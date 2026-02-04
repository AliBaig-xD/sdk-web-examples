# Didit SDK Demo - Svelte 5

Svelte 5 demo for the Didit Web SDK identity verification.

Check for details about how the sdk works
https://github.com/didit-protocol/sdk-web


## Setup

Get your UniLink URL from the [Didit Console](https://business.didit.me) → Your Workflow → Copy Link.
Update UNILINK_URL in src/App.svelte

# Install and run
cd ./svelte
npm install
npm run dev
```

Open http://localhost:5173

## SDK Integration

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { DiditSdk } from '@didit-protocol/sdk-web'
  import type { DiditSdkState } from '@didit-protocol/sdk-web'

  let status: DiditSdkState = $state('idle')

  onMount(() => {
    DiditSdk.shared.onStateChange = (newStatus) => { status = newStatus }
    DiditSdk.shared.onEvent = (event) => console.log(event.type, event.data)
    DiditSdk.shared.onComplete = (result) => console.log(result)
  })

  function startVerification() {
    DiditSdk.shared.startVerification({
      url: 'https://verify.didit.me/u/...'
    })
  }
</script>

<button onclick={startVerification} disabled={status === 'loading'}>
  Start Verification
</button>
```


## Tech Stack

- Svelte 5
- TypeScript
- Vite
- @didit-protocol/sdk-web
