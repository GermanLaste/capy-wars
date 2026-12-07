import { emptyTactics, type Snapshot } from './arena'
export function connect(onState: (state: Snapshot) => void, onStatus: (online: boolean) => void) {
  let delay = 250
  const open = () => {
    const ws = new WebSocket('ws://' + location.host + '/stream')
    ws.onmessage = e => {
      const state=JSON.parse(e.data) as Snapshot
      // Multiple simulator versions can serve the same on-disk dist during a local upgrade.
      if(!state.tactics){
        const boss=state.croc as typeof state.croc & {health:number,maxHealth:number}
        state.legacyBoss={health:boss.health,maxHealth:boss.maxHealth}
        state.tactics=emptyTactics()
        state.pressure={capi:0,ganso:0}
        state.canAdvance=state.phase==='disputar'
        state.croc={...boss,hits:{capi:0,ganso:0},goals:{capi:1,ganso:1},winner:null}
      }
      onState(state)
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
