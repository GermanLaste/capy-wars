import theme from '../../config/tema.json'
export { theme }

// Protocol keys stay stable in histories, votes, tests and profile IDs.
export function teamCommand(value:unknown){
  if(value===theme.capi.command)return '!capi'
  if(value===theme.ganso.command)return '!ganso'
  return value
}

export function applyTheme(){
  for(const side of ['capi','ganso'] as const){
    const t=theme[side]
    document.querySelectorAll<HTMLImageElement>('img[src="/'+side+'-portrait.png"]').forEach(img=>{img.src=t.portrait})
    document.querySelectorAll<HTMLElement>('[data-team-name="'+side+'"]').forEach(el=>{el.textContent=t.name})
    document.querySelectorAll<HTMLElement>('[data-team-command="'+side+'"]').forEach(el=>{el.textContent=t.command})
    document.documentElement.style.setProperty('--team-'+side,t.color)
  }
  document.title=theme.title+' · '+(location.pathname.includes('admin')?'Cabina':'Arena')
  const heading=document.querySelector('h1')
  if(heading && theme.title!=='CAPY WARS' && heading.closest('#field'))heading.textContent=theme.title
  const brand=document.querySelector('.brand')
  if(brand?.lastChild?.nodeType===Node.TEXT_NODE)brand.lastChild.textContent=theme.title
}
