import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'

// Only the server's current, moderated line reaches the local worker.
export class Radio {
  private python=resolve('data/voz/venv',process.platform==='win32'?'Scripts/python.exe':'bin/python')
  private child?:ChildProcessWithoutNullStreams
  private pending?:{resolve:(audio:Buffer)=>void,reject:(error:Error)=>void}
  private cached?:{key:string,audio:Promise<Buffer>}

  close(){
    this.child?.kill()
    this.child=undefined
    this.pending?.reject(Error('Cabina cerrada'))
    this.pending=undefined
    this.cached=undefined
  }
  read(key:string,text:string){
    if(this.cached?.key===key)return this.cached.audio
    if(this.pending || !existsSync(this.python))throw Error('Voz local ocupada o sin instalar')
    if(!this.child){
      const child=spawn(this.python,['scripts/radio.py'],{windowsHide:true,stdio:'pipe'})
      this.child=child
      child.stderr.resume()
      createInterface({input:child.stdout}).on('line',line=>{
        if(this.child!==child)return
        const request=this.pending
        this.pending=undefined
        if(line==='ERROR')request?.reject(Error('Falló la síntesis'))
        else request?.resolve(Buffer.from(line,'base64'))
      })
      const closed=()=>{if(this.child===child)this.close()}
      child.on('error',closed);child.on('exit',closed)
    }
    const audio=new Promise<Buffer>((resolveAudio,reject)=>{
      this.pending={resolve:resolveAudio,reject}
      this.child!.stdin.on('error',this.onPipeError)
      this.child!.stdin.write(JSON.stringify({text})+'\n')
    })
    const timeout=setTimeout(()=>this.close(),12000)
    const received=audio.finally(()=>{clearTimeout(timeout);this.child?.stdin.removeListener('error',this.onPipeError)})
    this.cached={key,audio:received}
    return received
  }
  private onPipeError=()=>this.close()
}
