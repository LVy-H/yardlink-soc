import { useSimLoop } from './hooks/useSimLoop'
import { AppShell } from './components/shell/AppShell'

function App() {
  useSimLoop()

  return <AppShell />
}

export default App
