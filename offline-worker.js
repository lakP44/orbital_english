/* Built with a manifest of the public release. Save data stays in the game's device storage. */
const release = 'cbb7de5bfbeeec1cc882e3db'
const entries = ["assets/encounter/battle.css","assets/encounter/battle.css?v=6","assets/encounter/battle.js","assets/encounter/battle.js?v=5","assets/encounter/checkpoint-operator.webp","assets/encounter/checkpoint.webp","assets/encounter/cockpit.webp","assets/encounter/counter.webp","assets/encounter/dock.webp","assets/encounter/event.webp","assets/encounter/failure.webp","assets/encounter/gravity-core.webp","assets/encounter/guard.webp","assets/encounter/hint.webp","assets/encounter/overload.webp","assets/encounter/passage.webp","assets/encounter/pierce.webp","assets/encounter/quarantine-gate.webp","assets/encounter/repair.webp","assets/encounter/rest.webp","assets/encounter/return.webp","assets/encounter/secret.webp","assets/encounter/shop.webp","assets/encounter/strong.webp","assets/encounter/trap.webp","assets/encounter/treasure.webp","assets/encounter/victory-operator.webp","assets/encounter/victory.webp","assets/encounter/workshop.webp","assets/enemies/assembler.webp","assets/enemies/cartographer.webp","assets/enemies/custodian.webp","assets/enemies/eclipse.webp","assets/enemies/hullbreaker.webp","assets/enemies/interdictor.webp","assets/enemies/moth.webp","assets/enemies/resonator.webp","assets/enemies/sentry.webp","assets/enemies/skimmer.webp","assets/enemies/sovereign.webp","assets/enemies/specter.webp","assets/enemies/terminus.webp","assets/enemies/warden.webp","assets/index-B0_txhBu.js","assets/index-DyVmvQEi.css","assets/item-motion.css","assets/item-motion.css?v=2","assets/items/abyss_dissolver.webp","assets/items/acid_trail.webp","assets/items/aim_bracket.webp","assets/items/alien_core.webp","assets/items/alloy.webp","assets/items/arc_charge.webp","assets/items/autocatalyst.webp","assets/items/auxiliary_heart.webp","assets/items/bastion_plate.webp","assets/items/black_relay.webp","assets/items/black_star.webp","assets/items/blindspot_lens.webp","assets/items/bounty_chip.webp","assets/items/breach_calculator.webp","assets/items/bulwark_plate.webp","assets/items/capacitor_cannon.webp","assets/items/cargo_ledger.webp","assets/items/cascade_coil.webp","assets/items/charge_cell.webp","assets/items/chrono_reaper.webp","assets/items/cloth_armor.webp","assets/items/coolant_patch.webp","assets/items/corrosion_injector.webp","assets/items/counter_capacitor.webp","assets/items/credit_emitter.webp","assets/items/critical_shunt.webp","assets/items/dark_lattice.webp","assets/items/data_predator.webp","assets/items/decrypt_lens.webp","assets/items/drift_knife.webp","assets/items/echo_key.webp","assets/items/echo_tracker.webp","assets/items/entropy_link.webp","assets/items/finisher_blade.webp","assets/items/flash_conductor.webp","assets/items/flux_carbine.webp","assets/items/focus_diode.webp","assets/items/fortress_anchor.webp","assets/items/fracture_prism.webp","assets/items/gravity_bulwark.webp","assets/items/guard_charm.webp","assets/items/hint_scroll.webp","assets/items/hull_splitter.webp","assets/items/impact_plate.webp","assets/items/impact_reservoir.webp","assets/items/inertia_gyroscope.webp","assets/items/inertial_shell.webp","assets/items/insurance_shell.webp","assets/items/inverter.webp","assets/items/ion_dust.webp","assets/items/ion_lance.webp","assets/items/iron_sword.webp","assets/items/life_support_suit.webp","assets/items/load_converter.webp","assets/items/med_patch.webp","assets/items/mirror_fiber.webp","assets/items/mirror_shell.webp","assets/items/nano_membrane.webp","assets/items/nav_cipher.webp","assets/items/neural_mesh.webp","assets/items/null_recorder.webp","assets/items/null_shell.webp","assets/items/null_verdict.webp","assets/items/optical_phase_suit.webp","assets/items/overclock_core.webp","assets/items/phase_anchor.webp","assets/items/phase_filament.webp","assets/items/phase_timer.webp","assets/items/plasma_hook.webp","assets/items/potion.webp","assets/items/precision_rail.webp","assets/items/purge_gel.webp","assets/items/reactive_coil.webp","assets/items/reactive_filter.webp","assets/items/redline_cannon.webp","assets/items/redline_mask.webp","assets/items/regrowth_core.webp","assets/items/relay_carbine.webp","assets/items/resonance_rail.webp","assets/items/return_veil.webp","assets/items/reverse_loop.webp","assets/items/rewrite_chip.webp","assets/items/salvage_charter.webp","assets/items/salvage_contract.webp","assets/items/salvage_meter.webp","assets/items/shield_cell.webp","assets/items/siege_driver.webp","assets/items/signal_flare.webp","assets/items/signal_ring.webp","assets/items/sovereign_amulet.webp","assets/items/stim_circuit.webp","assets/items/subroutine.webp","assets/items/survival_vest.webp","assets/items/thermal_blade.webp","assets/items/threshold_carbine.webp","assets/items/trade_appraiser.webp","assets/items/trauma_blade.webp","assets/items/vector_suit.webp","assets/items/verdict_circuit.webp","assets/items/warden_blade.webp","assets/items/weakpoint_probe.webp","assets/items/zero_rail.webp","assets/vendor/SUPABASE-LICENSES.txt","assets/worker-CJck0BKb.js","index.html","review/ko.json.gz","review/ko.json.gz?v=7","runtime/NOTICE.txt","runtime/orbital-engine.zip","runtime/orbital-engine.zip?pack=6","runtime/pyodide-lock.json","runtime/pyodide.asm.mjs","runtime/pyodide.asm.wasm","runtime/pyodide.mjs","runtime/python_stdlib.zip"]
const cacheName = 'orbital-offline-' + release
const root = new URL(self.registration.scope)
const urls = new Set(entries.map(path => new URL(path, root).href))
const start = new URL('index.html', root).href

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...urls])))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('orbital-offline-') && name !== cacheName) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate' && !url.search && (url.href === root.href || url.href === start)) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName)
      return await cache.match(start) ?? Response.error()
    }))
    return
  }
  if (urls.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(async cache => await cache.match(request) ?? fetch(request)))
  }
})
