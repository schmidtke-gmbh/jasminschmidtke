// Diese Eingänge laden die aktuelle Auswahl aus Schmidtke Link. Keine Cookies, Formulardaten,
// freie Zieladressen oder personenbezogenen Kampagnenkennungen weitergeben.
const origin = 'https://link.schmidtke-gmbh.de'
const eingang = new Map([['/bio','bio'], ['/story','story'], ['/links/youtube','youtube'], ['/links','links']])
export const config = {path: ['/bio','/bio/','/story','/story/','/links','/links/','/links/youtube','/links/youtube/']}
const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const ersatz=`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Jasmin Schmidtke | Angebote</title><style>body{background:#fbf6ef;color:#302725;font:17px/1.45 system-ui;margin:3rem auto;max-width:430px;padding:0 20px}h1{font:2rem Georgia,serif;margin:0}p{margin:8px 0 24px}a{display:block;color:inherit;background:white;margin:13px 0;padding:17px;border-radius:14px;text-decoration:none;box-shadow:0 4px 14px #48240010}a:first-of-type{background:#a73347;color:white}footer a{display:inline-block;margin:0 1rem 0 0;background:none;box-shadow:none;padding:14px 0;font-size:14px}</style></head><body><h1>Jasmin Schmidtke</h1><p>Heilpraktikerin für Frauen ab 40</p><a href="/masterclass">Masterclass mit Blutwerte-Kompass →</a><a href="https://open.spotify.com/show/3Seta26ayvmJuuKRxTG9mV">Podcast „Frau Ü40“ auf Spotify →</a><a href="/quiz">Kostenlosen Ü40-Test starten →</a><a href="/blutanalyse">Persönliche Blutanalyse →</a><a href="https://www.youtube.com/@jasmin-schmidtke">Videos auf YouTube →</a><a href="/">Zur Website →</a><footer><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></footer></body></html>`

export default async function (request, context) {
  const von=new URL(request.url)
  const platz=eingang.get(von.pathname.replace(/\/$/,''))
  if(!platz)return context.next()
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
  const ziel=new URL('/jasmin/'+platz,origin)
  if(platz==='links'){
    for(const key of ['s','utm_source','utm_content']) {
      const kanal=von.searchParams.get(key)
      if(kanal && /^(?:ig|instagram|youtube|yt|facebook|fb|tiktok|whatsapp|qr|email|newsletter|linkedin|bio|story)$/i.test(kanal))ziel.searchParams.set(key,kanal.toLowerCase())
    }
  }
  const h=new Headers()
  for(const name of ['user-agent','sec-purpose','purpose','x-purpose','sec-fetch-dest','x-lasttest']) {
    const value=request.headers.get(name)
    if(value)h.set(name,value)
  }
  try {
    const referrer=new URL(request.headers.get('referer')||'')
    if(/^https?:$/.test(referrer.protocol) && referrer.hostname!==von.hostname)h.set('referer',referrer.origin+'/')
  }catch{ /* Ohne Referrer ist der Einstiegslink entscheidend. */ }
  const head=request.method==='HEAD'
  try {
    const r=await fetch(ziel,{headers:h,method:request.method,redirect:'manual',signal:AbortSignal.timeout(4800)})
    if([301,302,307,308].includes(r.status))return new Response(null,{status:r.status,headers:{...headers,Location:new URL(r.headers.get('location'),ziel).href}})
    if([403,404,410].includes(r.status))return new Response(head?null:'Diese Seite ist zurzeit nicht verfügbar.',{status:r.status,headers})
    const csp=r.headers.get('content-security-policy')
    if(r.ok && csp && r.headers.get('content-type')?.includes('text/html')){
      return new Response(head?null:r.body, {headers:{...headers,'Content-Security-Policy':csp}})
    }
  } catch { /* Auch bei einer vorübergehenden Störung bleiben die wichtigsten Ziele erreichbar. */ }
  return new Response(head?null:ersatz,{headers:{...headers,'X-Linkansicht':'Ersatz'}})
}
