# Didit SDK Demo - React

React demo for the Didit Web SDK identity verification, with vite

Check for details about how the sdk works
https://github.com/didit-protocol/sdk-web


## Setup

Get your UniLink URL from the [Didit Console](https://business.didit.me) → Your Workflow → Copy Link.
Update UNILINK_URL in src/App.tsx

```bash
# Install and run
cd react
npm install
npm run dev
```

Open http://localhost:5173

## SDK Integration

```tsx
import { DiditSdk } from '@didit-protocol/sdk-web'
import type { DiditSdkState, VerificationEventData } from '@didit-protocol/sdk-web'

function App() {
  const [status, setStatus] = useState<DiditSdkState>('idle')

  useEffect(() => {
    DiditSdk.shared.onStateChange = (newStatus) => setStatus(newStatus)
    DiditSdk.shared.onEvent = (event) => console.log(event.type, event.data)
    DiditSdk.shared.onComplete = (result) => console.log(result)
  }, [])

  const start = () => {
    DiditSdk.shared.startVerification({
      url: 'https://verify.didit.me/u/...',
      configuration: { loggingEnabled: true }
    })
  }

  return <button onClick={start} disabled={status === 'loading'}>Start</button>
}
```

## Tech Stack

- React 19
- TypeScript
- Vite
- @didit-protocol/sdk-web
