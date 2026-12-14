import { assetUrl } from '../assets'
import { shadow } from './draw'
import { friends } from './lofiWalk'
import { drawSnow } from './natalArt'
import { drawGround } from './world'
import { drawPokemon, sprites } from './sprites'

const places = [
  { sky: '#95dbe7', ground: '#95ce75', path: '#f4d790', pair: [25, 133], props: ['scenery/meadow-tree-0', 'scenery/meadow-tree-1'] },
  { sky: '#ffd595', ground: '#ffe1a1', path: '#f7cd86', pair: [7, 54], props: ['realm/palm', 'realm/sandcastle'] },
  { sky: '#888dc9', ground: '#eafaff', path: '#cadff8', pair: [393, 220], props: ['scenery/snow-tree-1', 'realm/chalet'] },
  { sky: '#51467f', ground: '#717099', path: '#9992ae', pair: [52, 58], props: ['realm/cafe', 'realm/arcade'] },
] as const

export const sceneCount = places.length

export const lofiPainter = (ctx: CanvasRenderingContext2D) => {
  const images = new Map<string, HTMLImageElement>()
  const prop = (path: string, x: number, y: number, height: number) => {
    let img = images.get(path)
    if (!img) {
      img = new Image()
      img.src = assetUrl(path + '.png')
      images.set(path, img)
    }
    if (!img.naturalWidth) return
    const width = Math.round(img.naturalWidth * height / img.naturalHeight)
    ctx.drawImage(img, x - Math.round(width / 2), y - height, width, height)
  }
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  let walk = friends(Math.random)
  let previous = -1
  let lastTime = 0
  return (index: number, t: number) => {
    if (previous !== index || t < lastTime) walk = friends(Math.random)
    previous = index
    lastTime = t
    const { sky, ground, path, props, pair } = places[index]!
    ctx.imageSmoothingEnabled = false
    rect(sky, 0, 0, 320, 180)
    for (let i = 0; i < 10; i++) rect('#ffedac', 194 - Math.min(i, 9 - i), 18 + i * 2, 14 + 2 * Math.min(i, 9 - i), 2)
    for (let i = 0; i < 24; i++) {
      const x = i * 14
      const top = 33 + (i * 43) % 30
      if (index === 3) {
        rect('#383663', x, top, 14, 54)
        for (let j = 0; j < 4; j++) rect((i + j) % 3 ? '#ffbc80' : '#68649a', x + 4, top + j * 7 + 4, 4, 3)
      } else if (index !== 1) {
        for (let j = 0; j < 10; j++) rect(index === 0 ? '#66b899' : '#b4c5ea', x - j * 3, top + j * 5, 6 + j * 6, 5)
      }
    }
    rect(ground, 0, 76, 320, 104)
    if (index === 0) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 76, 320, 104)
      ctx.clip()
      drawGround(ctx, 0, 0, 320, 180)
      ctx.restore()
    }
    if (index === 1) {
      rect('#55bfd3', 0, 51, 320, 31)
      for (let x = 0; x < 320; x += 2) {
        const y = 81 + Math.sin(x / 23 + t) * 3
        rect('#89deda', x, 72, 2, y - 71)
        rect('#fffde3', x, y, 2, 3)
      }
      for (let i = 0; i < 30; i++) rect('#fff9dc', (73 * i + t * 5) % 320, 53 + i * 7 % 18, 8, 1)
    }
    for (let x = 0; x < 320; x += 4) {
      const bend = index === 3 ? 0 : Math.sin(x / 40) * 4
      rect(path, x, 103 + bend, 4, 43)
    }
    for (let i = 0; i < 160; i++) rect(i % 2 ? '#ffffff40' : '#48355820', i * 117 % 320, 84 + i * 47 % 96, 4, 2)
    prop(props[0], 45, 98, 79)
    prop(props[1], 272, 96, index === 1 ? 32 : 85)
    if (index === 0 || index === 2) {
      for (const x of [3, 35, 285, 318]) prop(index === 0 ? 'scenery/meadow-bush-0' : 'scenery/snow-bush-0', x, 187, 30)
    }
    for (const friend of walk(t)) {
      const sprite = sprites(pair[friend.i]!)
      const x = Math.round(friend.x)
      const y = Math.round(friend.y)
      shadow(ctx, x, y, sprite.bodyW)
      drawPokemon(ctx, sprite, friend.walking ? 'Walk' : 'Idle', friend.dir, t + friend.phase, x, y - friend.hop)
    }
    if (t >= 6 && t < 9) {
      const y = 93 - (t - 6) * 4
      for (const [i, row] of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries()) {
        for (let j = 0; j < row.length; j++) if (row[j] === '1') rect('#ee4870', 153 + j * 2, y + i * 2, 2, 2)
      }
    }
    if (index === 2) drawSnow(ctx, 320, 180, t)
    if (index === 0 || index === 3) {
      for (let i = 0; i < 55; i++) {
        ctx.globalAlpha = (1 + Math.sin(t * 1.5 + i)) / 2
        rect('#fff4ab', (i * 83 + t * 4) % 320, (i * 57 % 166) + Math.sin(i + t) * 3, 2, 2)
      }
      ctx.globalAlpha = 1
    }
    ctx.globalAlpha = Math.max(0, 1 - Math.min(t, 32 - t) / 0.4)
    rect('#23203e', 0, 0, 320, 180)
    ctx.globalAlpha = 1
  }
}
