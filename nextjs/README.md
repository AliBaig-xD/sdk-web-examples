# Didit SDK Demo - Next.js

Next.js demo for the Didit Web SDK identity verification.

Check for details about how the sdk works
https://github.com/didit-protocol/sdk-web


## Setup

Get your UniLink URL from the [Didit Console](https://business.didit.me) → Your Workflow → Copy Link.
Update UNILINK_URL in src/app/components/DiditVerification.tsx

```bash
# Install and run
cd ./nextjs
npm install
npm run dev
```

Open http://localhost:3000

## SDK Integration

The SDK must be used in a Client Component:

```tsx
'use client'

import { DiditSdk } from '@didit-protocol/sdk-web'
import type { DiditSdkState } from '@didit-protocol/sdk-web'

export default function DiditVerification() {
  const [status, setStatus] = useState<DiditSdkState>('idle')

  useEffect(() => {
    DiditSdk.shared.onStateChange = (newStatus) => setStatus(newStatus)
    DiditSdk.shared.onEvent = (event) => console.log(event.type, event.data)
    DiditSdk.shared.onComplete = (result) => console.log(result)
  }, [])

  const start = () => {
    DiditSdk.shared.startVerification({
      url: 'https://verify.didit.me/u/...'
    })
  }

  return <button onClick={start}>Start Verification</button>
}
```


## Tech Stack

- Next.js 15
- React 19
- TypeScript
- @didit-protocol/sdk-web
