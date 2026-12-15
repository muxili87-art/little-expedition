// Smooth Accelerating Godot Cavalry Charge + Billowing Storybook Dust-Cloud Transition for 《小小远征团》
// Zero screen shake, continuous accelerating gallop (Row 1), multi-layered billowing dust cloud wall trailing behind riders,
// and strict zero-ghost canvas cleanup on completion.

export function playCavalryCurtainWipe({
  container,
  spriteUrl = './command/godot/cavalry_blue.png',
  dustSheetUrl = '../art/vfx/vfx_cavalry_dust_4x4.png',
  nextIframeUrl = null,
  onMidpointSwap = null,
  onComplete = null,
  durationMs = 1850,
} = {}) {
  if (!container) return Promise.resolve()
  const existing = container.querySelector('.cav-wipe-overlay')
  if (existing) existing.remove()

  return new Promise(resolve => {
    const wrap = document.createElement('div')
    wrap.className = 'cav-wipe-overlay'
    Object.assign(wrap.style, {
      position: 'absolute', inset: '0', zIndex: '999',
      pointerEvents: 'all', overflow: 'hidden',
    })

    // 1. Incoming scene layer unveiled smoothly behind the charging cavalry + billowing dust wall
    let revealLayer = null
    if (nextIframeUrl) {
      revealLayer = document.createElement('iframe')
      revealLayer.src = nextIframeUrl
      Object.assign(revealLayer.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%',
        border: '0', pointerEvents: 'none',
        clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)',
        willChange: 'clip-path',
      })
      wrap.appendChild(revealLayer)
    }

    // 2. Canvas drawing the unified galloping cavalry wave + lush trailing dust-cloud wall
    const cv = document.createElement('canvas')
    Object.assign(cv.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%',
      pointerEvents: 'none',
    })
    wrap.appendChild(cv)
    container.appendChild(wrap)

    const rect = container.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = Math.max(320, rect.width)
    const H = Math.max(560, rect.height)
    cv.width = Math.round(W * dpr)
    cv.height = Math.round(H * dpr)
    const ctx = cv.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const img = new Image()
    img.src = spriteUrl
    const dustImg = new Image()
    dustImg.src = dustSheetUrl

    // Unified tightly-packed cavalry squadron running together in 3 staggered ranks (28 riders)
    const riders = []
    const rankConfigs = [
      { count: 10, xBase: 36,  scale: 1.04, speedMul: 1.03 }, // Leading vanguard
      { count: 11, xBase: -18, scale: 0.98, speedMul: 1.00 }, // Main body
      { count: 9,  xBase: -68, scale: 0.92, speedMul: 0.97 }, // Rear support
    ]
    for (let rIdx = 0; rIdx < rankConfigs.length; rIdx++) {
      const rc = rankConfigs[rIdx]
      for (let i = 0; i < rc.count; i++) {
        const rowFrac = (i + 0.5 + (rIdx === 1 ? 0.22 : (rIdx === 2 ? -0.18 : 0))) / rc.count
        const y = H * (0.04 + Math.max(0, Math.min(0.92, rowFrac * 0.92))) + Math.sin(i * 2.7 + rIdx * 1.9) * 6
        const xOff = rc.xBase + Math.sin(i * 1.7 + rIdx * 2.5) * 14 - Math.abs(rowFrac - 0.5) * 24
        riders.push({
          y, xOff,
          scale: rc.scale + (i % 3) * 0.04,
          phase: (i * 0.29 + rIdx * 0.41) % 1,
          speedMul: rc.speedMul,
        })
      }
    }
    riders.sort((a, b) => a.y - b.y)

    // Dedicated Multi-Layer Painterly Dust Cloud Particles (trailing & billowing behind hooves)
    const dustClouds = []
    const dustMotes = []

    function spawnDustCluster(x, y, scale) {
      // Base rolling cloud puff
      dustClouds.push({
        x, y,
        vx: -75 - Math.random() * 85,
        vy: -14 - Math.random() * 24,
        r0: (14 + Math.random() * 16) * scale,
        grow: 1.55 + Math.random() * 0.65,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.2,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.22,
        warmth: Math.random(),
      })
      // Tiny sunlit dust motes / turf specks kicked upward
      if (Math.random() < 0.65) {
        dustMotes.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 8,
          vx: -110 - Math.random() * 130,
          vy: -40 - Math.random() * 65,
          sz: 1.8 + Math.random() * 2.4,
          life: 0,
          maxLife: 0.26 + Math.random() * 0.18,
        })
      }
    }

    let swapped = false
    const start = performance.now()
    let prevNow = start
    let dustAcc = 0

    function step(now) {
      const dt = Math.min(0.033, Math.max(0.008, (now - prevNow) / 1000))
      prevNow = now
      const elapsed = now - start
      const raw = Math.min(1, elapsed / durationMs)

      // Riders complete their accelerating sweep by raw = 0.74, leaving raw = 0.74..1.00 (~480ms)
      // for all trailing dust clouds to naturally roll, thin out, and fade to alpha 0 (zero abrupt pop-off!)
      const riderProgress = Math.min(1, raw / 0.74)
      const ease = Math.pow(riderProgress, 1.28)
      const frontX = -W * 0.28 + ease * (W * 1.92)

      // Build an 18-segment organic frontline polygon directly locked to the staggered riders at each vertical band!
      const BANDS = 18
      const wipeMidX = frontX - W * 0.14
      const slant = W * 0.06
      const topX = Math.max(0, Math.min(W, wipeMidX + slant))
      const botX = Math.max(0, Math.min(W, wipeMidX - slant))
      if (revealLayer) {
        if (riderProgress >= 0.96) {
          revealLayer.style.clipPath = 'none'
        } else {
          const pts = ['0% 0%']
          for (let b = 0; b <= BANDS; b++) {
            const yFrac = b / BANDS
            const bandY = yFrac * H
            let seamX = frontX - W * 0.10 + Math.sin(b * 1.65 + raw * 4.5) * 24
            let closestDist = 9999
            for (const r of riders) {
              const dy = Math.abs(r.y - bandY)
              if (dy < closestDist && r.xOff < 10) {
                closestDist = dy
                seamX = (frontX + r.xOff * r.speedMul) - 18
              }
            }
            const xPct = Math.max(0, Math.min(100, (seamX / W) * 100))
            pts.push(`${xPct.toFixed(1)}% ${(yFrac * 100).toFixed(1)}%`)
          }
          pts.push('0% 100%')
          revealLayer.style.clipPath = `polygon(${pts.join(', ')})`
        }
      } else if (!swapped && wipeMidX >= W * 0.50) {
        swapped = true
        if (onMidpointSwap) onMidpointSwap()
      }

      ctx.clearRect(0, 0, W, H)

      // Gentle global envelope fade in the final 22% so lingering wisps dissolve invisibly
      const tailFade = raw > 0.78 ? Math.max(0, (1 - raw) / 0.22) : 1

      // Emit hoof dust only while riders are actively crossing (stops at riderProgress >= 0.86 -> natural dissipation!)
      if (riderProgress < 0.86) {
        dustAcc += dt * 60
        const spawns = Math.min(5, Math.floor(dustAcc * 1.8))
        if (spawns > 0) dustAcc -= spawns / 1.8
        for (let k = 0; k < spawns; k++) {
          const r = riders[(Math.random() * riders.length) | 0]
          const rx = frontX + r.xOff * r.speedMul
          if (rx > -24 && rx < W + 24) {
            spawnDustCluster(rx - 18 * r.scale - Math.random() * 14, r.y + 18 * r.scale, r.scale)
          }
        }
      }

      // 1. Subtle soft warm haze behind the cavalry line (fades out cleanly once riders finish crossing)
      const bandFade = Math.max(0, 1 - Math.max(0, (riderProgress - 0.72) / 0.24))
      if (topX > 2 && botX < W - 2 && bandFade > 0.01) {
        ctx.save()
        ctx.globalAlpha = 0.40 * bandFade
        const bandW = 52
        const g = ctx.createLinearGradient(wipeMidX - bandW, 0, wipeMidX + bandW * 0.6, 0)
        g.addColorStop(0, 'rgba(218, 190, 142, 0)')
        g.addColorStop(0.48, 'rgba(234, 210, 166, 0.58)')
        g.addColorStop(1, 'rgba(218, 190, 142, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(topX - bandW, 0)
        ctx.lineTo(topX + bandW * 0.6, 0)
        ctx.lineTo(botX + bandW * 0.6, H)
        ctx.lineTo(botX - bandW, H)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }

      // 2. Draw compact, crisp hand-drawn Flow 4x4 Cavalry Hoof-Dust Flipbook (sized cleanly to hoof scale!)
      const hasDustSheet = dustImg.complete && dustImg.naturalWidth > 0
      const dcw = hasDustSheet ? dustImg.naturalWidth / 4 : 336
      const dch = hasDustSheet ? dustImg.naturalHeight / 4 : 189
      for (let i = dustClouds.length - 1; i >= 0; i--) {
        const d = dustClouds[i]
        d.life += dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.vx *= 0.94
        d.vy *= 0.95
        const p = d.life / d.maxLife
        if (p >= 1) { dustClouds.splice(i, 1); continue }
        // Smooth ease-in-out alpha that reaches 0 cleanly at end of life
        const a = Math.sin(p * Math.PI) * (1 - p * 0.35) * 0.82 * tailFade
        if (hasDustSheet && a > 0.01) {
          const row = p < 0.24 ? 0 : (p < 0.56 ? 1 : (p < 0.80 ? 2 : 3))
          const col = Math.min(3, Math.floor(((p * 4) % 1) * 4))
          const dw = d.r0 * (2.05 + p * 1.15)
          const dh = dw * (dch / dcw)
          ctx.save()
          ctx.globalAlpha = a
          ctx.drawImage(
            dustImg,
            col * dcw, row * dch, dcw, dch,
            d.x - dw * 0.5, d.y - dh * 0.64, dw, dh
          )
          ctx.restore()
        }
      }

      // 3. Draw unified galloping Godot Cavalry (100% continuous Row 1 gallop, accelerating cadence!)
      if (img.complete && img.naturalWidth > 0 && tailFade > 0.01) {
        const fw = img.naturalWidth / 8
        const fh = img.naturalHeight / 4
        const drawH = Math.max(78, W * 0.21)
        const drawW = drawH * (fw / fh)
        // Gallop cadence speeds up slightly as the cavalry accelerates!
        const animTime = elapsed * (0.017 + raw * 0.008)
        ctx.save()
        ctx.globalAlpha = tailFade
        for (const r of riders) {
          const rx = frontX + r.xOff * r.speedMul
          if (rx < -drawW * 1.2 || rx > W + drawW * 1.2) continue
          const frame = Math.floor(animTime + r.phase * 8) % 8
          const sw = drawW * r.scale
          const sh = drawH * r.scale

          // Grounded contact shadow
          ctx.fillStyle = 'rgba(28, 18, 10, 0.28)'
          ctx.beginPath()
          ctx.ellipse(rx, r.y + sh * 0.34, sw * 0.31, sh * 0.09, 0, 0, Math.PI * 2)
          ctx.fill()

          // Continuous full gallop sprite
          ctx.drawImage(
            img,
            frame * fw, 1 * fh, fw, fh,
            rx - sw * 0.5, r.y - sh * 0.55, sw, sh
          )
        }
        ctx.restore()
      }

      // 4. Draw crisp kicking dust motes & sunlit sand flecks
      for (let i = dustMotes.length - 1; i >= 0; i--) {
        const m = dustMotes[i]
        m.life += dt
        m.vy += 260 * dt
        m.x += m.vx * dt
        m.y += m.vy * dt
        const p = m.life / m.maxLife
        if (p >= 1) { dustMotes.splice(i, 1); continue }
        ctx.save()
        ctx.globalAlpha = (1 - p) * 0.72 * tailFade
        ctx.fillStyle = '#e8cf9e'
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.sz * (1 - p * 0.3), 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      if (raw < 1) {
        requestAnimationFrame(step)
      } else {
        // Strict zero-ghost cleanup
        ctx.clearRect(0, 0, W, H)
        dustClouds.length = 0
        dustMotes.length = 0
        cv.remove()
        if (revealLayer) revealLayer.style.clipPath = 'none'
        if (onComplete) onComplete({ wrap, revealLayer })
        else wrap.remove()
        resolve({ wrap, revealLayer })
      }
    }

    requestAnimationFrame(step)
  })
}
