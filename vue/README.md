# Didit SDK Demo - Vue 3

Vue 3 demo for the Didit Web SDK identity verification.

Check for details about how the sdk works
https://github.com/didit-protocol/sdk-web


## Setup

Get your UniLink URL from the [Didit Console](https://business.didit.me) → Your Workflow → Copy Link.
Update UNILINK_URL in src/App.vue


```bash
cd ./vue
npm install
npm run dev
```

Open http://localhost:5173

## SDK Integration

```vue
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { DiditSdk } from '@didit-protocol/sdk-web'
import type { DiditSdkState } from '@didit-protocol/sdk-web'

const status = ref<DiditSdkState>('idle')

onMounted(() => {
  DiditSdk.shared.onStateChange = (newStatus) => { status.value = newStatus }
  DiditSdk.shared.onEvent = (event) => console.log(event.type, event.data)
  DiditSdk.shared.onComplete = (result) => console.log(result)
})

function startVerification() {
  DiditSdk.shared.startVerification({
    url: 'https://verify.didit.me/u/...'
  })
}
</script>

<template>
  <button @click="startVerification" :disabled="status === 'loading'">
    Start Verification
  </button>
</template>
```

## Tech Stack

- Vue 3.5
- TypeScript
- Vite
- @didit-protocol/sdk-web
