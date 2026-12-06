import type { Snapshot } from './arena'
export function connect(onState: (state: Snapshot) => void, onStatus: (online: boolean) => void) {
  let delay = 250
  const open = () => {
    const ws = new WebSocket('ws://' + location.host + '/stream')
    ws.onmessage = e => {
      onState(JSON.parse(e.data) as Snapshot)
      onStatus(true)
      delay = 250
    }
    ws.onclose = () => {
      onStatus(false)
      setTimeout(open, delay)
      delay = Math.min(delay * 2, 5000)
    }
    ws.onerror = () => ws.close()
  }
  open()
}
export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
export const phases = { preparar: 'Preparación', disputar: 'En disputa', celebrar: 'Resultado' }
