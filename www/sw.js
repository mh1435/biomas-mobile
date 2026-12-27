const version = 'biomas-pulse-4'
const files = ['./','./index.html',
  './src/relics.js','./src/forge.js','./src/pulse.js','./src/impacts.js','./src/inventory.js','./src/parts.js','./src/course.js',
  './manifest.json','./src/art.js','./src/frames.js','./src/atlas.png','./src/maps.js','./src/scenery.js',
  './src/constants.js',
  './src/pool.js',
  './src/save.js',
  './src/input.js',
  './src/audio.js',
  './src/sprites.js',
  './src/particles.js',
  './src/limbs.js',
  './src/player.js',
  './src/combat.js',
  './src/level.js',
  './src/enemies.js',
  './src/boss.js',
  './src/fx.js',
  './src/hud.js',
  './src/ui_screens.js',
  './src/touch.js',
  './src/main.js']
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) {
      if (key.startsWith('biomas-') && key!==version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  if (event.request.method!=='GET') return
  event.respondWith(caches.open(version).then(async cache=>
    await cache.match(event.request,{ignoreSearch:true}) || fetch(event.request)))
})
