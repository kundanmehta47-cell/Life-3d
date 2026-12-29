import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltNS: THREE.CanvasTexture;
  asphaltEW: THREE.CanvasTexture;
  asphaltRoughNS: THREE.CanvasTexture;
  asphaltRoughEW: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  pierWood: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  foam: THREE.CanvasTexture;
  facadeArtDeco: THREE.CanvasTexture;
  facadeTower: THREE.CanvasTexture;
  facadeEmissive: THREE.CanvasTexture;
  facadeBump: THREE.CanvasTexture;
  facadeRoughness: THREE.CanvasTexture;
  spideySuit: THREE.CanvasTexture;
  superSuit: THREE.CanvasTexture;
  hulkBody: THREE.CanvasTexture;
  classicShirt: THREE.CanvasTexture;
  skinSmooth: THREE.CanvasTexture;
  hairStrands: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  roadCrater: THREE.CanvasTexture;
  carPaintSheen: THREE.CanvasTexture;
  carRoughness: THREE.CanvasTexture;
  carScuffBump: THREE.CanvasTexture;
  carbonWeave: THREE.CanvasTexture;
  f1Livery: THREE.CanvasTexture;
  f1WingTex: THREE.CanvasTexture;
  f1TireSidewall: THREE.CanvasTexture;
  denimJacket: THREE.CanvasTexture;
  denimShorts: THREE.CanvasTexture;
  signTexture: (text: string, bg: string, fg: string) => THREE.CanvasTexture;
  disposeAll: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Silky-smooth low-frequency soft grain (zero harsh static speckling or shimmer).
 */
function addSmoothSheen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha: number,
  seedStart = 4219,
  blobs = 42,
) {
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < blobs; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const r = (0.08 + rand() * 0.16) * Math.min(w, h);
    const bright = rand() > 0.5;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, bright ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`);
    g.addColorStop(1, bright ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}

export function buildProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const tracked: THREE.CanvasTexture[] = [];

  const finalize = (
    canvas: HTMLCanvasElement,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1,
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tracked.push(tex);
    return tex;
  };

  // Sharp high-res wet Miami asphalt NS with fine aggregate, damp puddle sheen & crisp lane stripes
  const paintAsphaltAndPuddles = (horizontal: boolean): [THREE.CanvasTexture, THREE.CanvasTexture] => {
    const size = 1024;
    const [cCol, ctx] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);

    const grad = horizontal
      ? ctx.createLinearGradient(0, 0, 0, size)
      : ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0.0, '#1e232c');
    grad.addColorStop(0.18, '#282e39');
    grad.addColorStop(0.34, '#1b2029');
    grad.addColorStop(0.5, '#2b323f');
    grad.addColorStop(0.66, '#1b2029');
    grad.addColorStop(0.82, '#282e39');
    grad.addColorStop(1.0, '#1e232c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Dry base roughness (~0.66 matte aggregate) before adding glossy wet puddles
    ctxR.fillStyle = 'rgb(168,168,168)';
    ctxR.fillRect(0, 0, size, size);

    // Sharp micro-aggregate stone speckles for crisp close-up surface texture
    let seed = horizontal ? 4219 : 7907;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 6500; i++) {
      const px = Math.floor(rand() * size);
      const py = Math.floor(rand() * size);
      const v = rand() > 0.5 ? 255 : 0;
      const a = 0.03 + rand() * 0.055;
      ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
      ctx.fillRect(px, py, 2, 2);
      const rv = rand() > 0.5 ? 196 : 142;
      ctxR.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
      ctxR.fillRect(px, py, 3, 3);
    }

    // Subtle longitudinal tire tracks (slightly darker & glossier)
    ctx.fillStyle = 'rgba(10,12,18,0.16)';
    ctxR.fillStyle = 'rgba(92,92,92,0.55)';
    for (const laneFrac of [0.22, 0.36, 0.64, 0.78]) {
      if (horizontal) {
        ctx.fillRect(0, laneFrac * size - 22, size, 44);
        ctxR.fillRect(0, laneFrac * size - 22, size, 44);
      } else {
        ctx.fillRect(laneFrac * size - 22, 0, 44, size);
        ctxR.fillRect(laneFrac * size - 22, 0, 44, size);
      }
    }

    // Organic rain-slicked wet puddle patches (darkened albedo + mirror-low roughness ~0.06!)
    const puddleCount = 26;
    for (let i = 0; i < puddleCount; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rx = 55 + rand() * 145;
      const ry = 85 + rand() * 185;
      for (const ox of [0, -size, size]) {
        for (const oy of [0, -size, size]) {
          const px = cx + ox;
          const py = cy + oy;
          if (px + rx < 0 || px - rx > size || py + ry < 0 || py - ry > size) continue;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, ry / rx);
          const pg = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
          pg.addColorStop(0, 'rgba(8,11,18,0.44)');
          pg.addColorStop(0.62, 'rgba(10,14,22,0.28)');
          pg.addColorStop(1, 'rgba(10,14,22,0.0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctxR.save();
          ctxR.translate(px, py);
          ctxR.scale(1, ry / rx);
          const rg = ctxR.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
          rg.addColorStop(0, 'rgba(14,14,14,0.96)'); // mirror puddle!
          rg.addColorStop(0.65, 'rgba(28,28,28,0.82)');
          rg.addColorStop(1, 'rgba(168,168,168,0.0)');
          ctxR.fillStyle = rg;
          ctxR.beginPath();
          ctxR.arc(0, 0, rx, 0, Math.PI * 2);
          ctxR.fill();
          ctxR.restore();
        }
      }
    }

    // Crisp painted reflective white edge lines & double golden-amber center divider
    ctx.fillStyle = '#e7edf4';
    ctxR.fillStyle = 'rgb(110,110,110)';
    if (horizontal) {
      ctx.fillRect(0, 32, size, 18);
      ctx.fillRect(0, size - 50, size, 18);
      ctx.fillStyle = '#f5b841';
      ctx.fillRect(0, 488, size, 16);
      ctx.fillRect(0, 520, size, 16);
      ctxR.fillRect(0, 488, size, 16);
      ctxR.fillRect(0, 520, size, 16);
    } else {
      ctx.fillRect(32, 0, 18, size);
      ctx.fillRect(size - 50, 0, 18, size);
      ctx.fillStyle = '#f5b841';
      ctx.fillRect(488, 0, 16, size);
      ctx.fillRect(520, 0, 16, size);
      ctxR.fillRect(488, 0, 16, size);
      ctxR.fillRect(520, 0, 16, size);
    }

    const repX = horizontal ? 10 : 1;
    const repY = horizontal ? 1 : 16;
    return [finalize(cCol, true, repX, repY), finalize(cRough, false, repX, repY)];
  };

  const [asphaltNS, asphaltRoughNS] = paintAsphaltAndPuddles(false);
  const [asphaltEW, asphaltRoughEW] = paintAsphaltAndPuddles(true);

  // Sharp micro-aggregate road bump relief
  const [cAsphB, ctxAB] = makeCanvas(512, 512);
  ctxAB.fillStyle = '#808080';
  ctxAB.fillRect(0, 0, 512, 512);
  addSmoothSheen(ctxAB, 512, 512, 0.08, 8821, 36);
  let bs = 1337;
  const brand = () => {
    bs = (bs * 1664525 + 1013904223) >>> 0;
    return bs / 4294967296;
  };
  for (let i = 0; i < 4500; i++) {
    const shade = brand() > 0.5 ? 168 : 92;
    ctxAB.fillStyle = `rgba(${shade},${shade},${shade},0.34)`;
    ctxAB.fillRect(Math.floor(brand() * 512), Math.floor(brand() * 512), 2, 2);
  }
  const asphaltBump = finalize(cAsphB, false, 6, 18);

  // Zebra crosswalk decal strip
  const [cCross, ctxCr] = makeCanvas(256, 128);
  ctxCr.clearRect(0, 0, 256, 128);
  ctxCr.fillStyle = 'rgba(244, 247, 250, 0.92)';
  for (let x = 14; x < 244; x += 36) {
    ctxCr.fillRect(x, 10, 20, 108);
  }
  const crosswalk = finalize(cCross, true, 1, 1);
  crosswalk.wrapS = THREE.ClampToEdgeWrapping;
  crosswalk.wrapT = THREE.ClampToEdgeWrapping;

  // Silky smooth Miami limestone sidewalk pavers + gentle bevel bump
  const [cSide, ctxSide] = makeCanvas(256, 256);
  const [cSideB, ctxSB] = makeCanvas(256, 256);
  const sideGrad = ctxSide.createLinearGradient(0, 0, 256, 256);
  sideGrad.addColorStop(0, '#e3dacb');
  sideGrad.addColorStop(1, '#d6ccb9');
  ctxSide.fillStyle = sideGrad;
  ctxSide.fillRect(0, 0, 256, 256);
  ctxSB.fillStyle = '#b8b8b8';
  ctxSB.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxSide, 256, 256, 0.025, 551, 24);
  ctxSide.strokeStyle = 'rgba(110,98,84,0.22)';
  ctxSide.lineWidth = 2;
  ctxSB.strokeStyle = '#707070';
  ctxSB.lineWidth = 2.5;
  for (let i = 0; i <= 256; i += 64) {
    ctxSide.beginPath();
    ctxSide.moveTo(i, 0);
    ctxSide.lineTo(i, 256);
    ctxSide.stroke();
    ctxSide.beginPath();
    ctxSide.moveTo(0, i);
    ctxSide.lineTo(256, i);
    ctxSide.stroke();

    ctxSB.beginPath();
    ctxSB.moveTo(i, 0);
    ctxSB.lineTo(i, 256);
    ctxSB.stroke();
    ctxSB.beginPath();
    ctxSB.moveTo(0, i);
    ctxSB.lineTo(256, i);
    ctxSB.stroke();
  }
  const sidewalk = finalize(cSide, true, 18, 26);
  const sidewalkBump = finalize(cSideB, false, 18, 26);

  // Smooth sunlit golden beach sand + soft wind-swept dunes
  const [cSand, ctxSand] = makeCanvas(256, 256);
  const sandGrad = ctxSand.createLinearGradient(0, 0, 256, 256);
  sandGrad.addColorStop(0, '#edd2a3');
  sandGrad.addColorStop(0.5, '#e6c58f');
  sandGrad.addColorStop(1, '#dfc08b');
  ctxSand.fillStyle = sandGrad;
  ctxSand.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxSand, 256, 256, 0.032, 3313, 30);
  ctxSand.strokeStyle = 'rgba(196,154,96,0.16)';
  ctxSand.lineWidth = 6;
  for (let y = 16; y < 256; y += 32) {
    ctxSand.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const yy = y + Math.sin((x / 256) * Math.PI * 2) * 5;
      if (x === 0) ctxSand.moveTo(x, yy);
      else ctxSand.lineTo(x, yy);
    }
    ctxSand.stroke();
  }
  const sand = finalize(cSand, true, 8, 20);

  const [cSandB, ctxSandB] = makeCanvas(256, 256);
  ctxSandB.fillStyle = '#808080';
  ctxSandB.fillRect(0, 0, 256, 256);
  ctxSandB.strokeStyle = 'rgba(205,205,205,0.28)';
  ctxSandB.lineWidth = 10;
  for (let y = 16; y < 256; y += 32) {
    ctxSandB.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const yy = y + Math.sin((x / 256) * Math.PI * 2) * 5;
      if (x === 0) ctxSandB.moveTo(x, yy);
      else ctxSandB.lineTo(x, yy);
    }
    ctxSandB.stroke();
  }
  const sandBump = finalize(cSandB, false, 8, 20);

  // Velvety smooth coastal turf grass
  const [cGrass, ctxGrass] = makeCanvas(256, 256);
  const gGrad = ctxGrass.createLinearGradient(0, 0, 256, 256);
  gGrad.addColorStop(0, '#508b43');
  gGrad.addColorStop(0.5, '#5b964c');
  gGrad.addColorStop(1, '#4c8240');
  ctxGrass.fillStyle = gGrad;
  ctxGrass.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxGrass, 256, 256, 0.045, 711, 36);
  const grass = finalize(cGrass, true, 16, 20);

  // Smooth varnished teak pier wood planks
  const [cPier, ctxPier] = makeCanvas(256, 256);
  for (let y = 0; y < 256; y += 32) {
    const pGrad = ctxPier.createLinearGradient(0, y, 0, y + 30);
    pGrad.addColorStop(0, y % 64 === 0 ? '#a47d56' : '#96704a');
    pGrad.addColorStop(1, y % 64 === 0 ? '#8e6843' : '#7f5c3a');
    ctxPier.fillStyle = pGrad;
    ctxPier.fillRect(0, y, 256, 30);
    ctxPier.fillStyle = 'rgba(58,38,22,0.55)';
    ctxPier.fillRect(0, y + 30, 256, 2);
  }
  addSmoothSheen(ctxPier, 256, 256, 0.025, 601, 20);
  const pierWood = finalize(cPier, true, 2, 10);

  // Soft shoreline ocean foam texture
  const [cFoam, ctxFoam] = makeCanvas(256, 128);
  const fGrad = ctxFoam.createLinearGradient(0, 0, 256, 0);
  fGrad.addColorStop(0, 'rgba(255,255,255,0)');
  fGrad.addColorStop(0.3, 'rgba(235,252,255,0.72)');
  fGrad.addColorStop(0.5, 'rgba(255,255,255,0.9)');
  fGrad.addColorStop(0.75, 'rgba(200,245,252,0.38)');
  fGrad.addColorStop(1, 'rgba(200,245,252,0)');
  ctxFoam.fillStyle = fGrad;
  ctxFoam.fillRect(0, 0, 256, 128);
  addSmoothSheen(ctxFoam, 256, 128, 0.08, 991, 22);
  const foam = finalize(cFoam, true, 1, 14);

  // Soft grounded radial contact shadow disc
  const [cShad, ctxShad] = makeCanvas(128, 128);
  const grad = ctxShad.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.78)');
  grad.addColorStop(0.52, 'rgba(6, 10, 18, 0.36)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
  ctxShad.fillStyle = grad;
  ctxShad.fillRect(0, 0, 128, 128);
  const contactShadow = finalize(cShad, true, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // Rich architectural Art Deco stucco facade + recessed glass windows + bump & roughness maps
  const [cDeco, ctxDeco] = makeCanvas(512, 512);
  const [cEmis, ctxEmis] = makeCanvas(512, 512);
  const [cFacB, ctxFB] = makeCanvas(512, 512);
  const [cFacR, ctxFR] = makeCanvas(512, 512);

  const stGrad = ctxDeco.createLinearGradient(0, 0, 0, 512);
  stGrad.addColorStop(0, '#ffffff');
  stGrad.addColorStop(0.55, '#f6f0e6');
  stGrad.addColorStop(1, '#e8dfd1');
  ctxDeco.fillStyle = stGrad;
  ctxDeco.fillRect(0, 0, 512, 512);
  ctxEmis.fillStyle = '#000000';
  ctxEmis.fillRect(0, 0, 512, 512);
  // Stucco neutral mid-high bump & matte roughness
  ctxFB.fillStyle = '#a4a4a4';
  ctxFB.fillRect(0, 0, 512, 512);
  ctxFR.fillStyle = '#d4d4d4';
  ctxFR.fillRect(0, 0, 512, 512);
  addSmoothSheen(ctxDeco, 512, 512, 0.028, 412, 34);
  addSmoothSheen(ctxFB, 512, 512, 0.06, 912, 36);

  // Subtle vertical fluting & travertine ashlar courses
  ctxDeco.strokeStyle = 'rgba(90, 78, 66, 0.1)';
  ctxDeco.lineWidth = 1.5;
  ctxFB.strokeStyle = '#7e7e7e';
  ctxFB.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    ctxDeco.beginPath();
    ctxDeco.moveTo(0, y);
    ctxDeco.lineTo(512, y);
    ctxDeco.stroke();
    ctxFB.beginPath();
    ctxFB.moveTo(0, y);
    ctxFB.lineTo(512, y);
    ctxFB.stroke();
  }

  let wSeed = 912;
  const wRand = () => {
    wSeed = (wSeed * 16807) % 2147483647;
    return (wSeed - 1) / 2147483646;
  };
  for (let r = 0; r < 4; r++) {
    const bandY = r * 128;
    // Ambient occlusion shadow under projecting floor cornice
    const aoGrad = ctxDeco.createLinearGradient(0, bandY, 0, bandY + 26);
    aoGrad.addColorStop(0, 'rgba(18, 24, 34, 0.24)');
    aoGrad.addColorStop(1, 'rgba(18, 24, 34, 0)');
    ctxDeco.fillStyle = aoGrad;
    ctxDeco.fillRect(0, bandY, 512, 26);

    // Sculpted limestone floor belt course
    ctxDeco.fillStyle = '#fbf7f0';
    ctxDeco.fillRect(0, bandY + 114, 512, 10);
    ctxDeco.fillStyle = 'rgba(40,32,24,0.18)';
    ctxDeco.fillRect(0, bandY + 124, 512, 4);
    ctxFB.fillStyle = '#ececec';
    ctxFB.fillRect(0, bandY + 113, 512, 12);

    for (let c = 0; c < 4; c++) {
      const wx = c * 128 + 22;
      const wy = bandY + 28;
      const ww = 84;
      const wh = 74;
      const lit = wRand() > 0.32;

      // Deep recessed window frame & stone header
      ctxDeco.fillStyle = '#dfd7ca';
      ctxDeco.fillRect(wx - 6, wy - 8, ww + 12, 8);
      ctxDeco.fillStyle = '#1f2d3b';
      ctxDeco.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      ctxFB.fillStyle = '#282828';
      ctxFB.fillRect(wx, wy, ww, wh);
      // Shiny low-roughness glass!
      ctxFR.fillStyle = '#1e1e1e';
      ctxFR.fillRect(wx, wy, ww, wh);

      // Multi-stop coastal sky + interior depth window glass gradient
      const wGrad = ctxDeco.createLinearGradient(wx, wy, wx, wy + wh);
      wGrad.addColorStop(0, '#88bddf');
      wGrad.addColorStop(0.38, '#3f6e8f');
      wGrad.addColorStop(0.7, '#223b50');
      wGrad.addColorStop(1, '#122130');
      ctxDeco.fillStyle = wGrad;
      ctxDeco.fillRect(wx, wy, ww, wh);

      // Subtle interior venetian blinds / curtains hint
      if (wRand() > 0.45) {
        ctxDeco.fillStyle = 'rgba(255,244,226,0.16)';
        ctxDeco.fillRect(wx + 2, wy + 2, ww - 4, 18 + (wRand() * 16));
      }
      ctxDeco.fillStyle = 'rgba(240,248,255,0.22)';
      ctxDeco.beginPath();
      ctxDeco.moveTo(wx + 8, wy);
      ctxDeco.lineTo(wx + 36, wy);
      ctxDeco.lineTo(wx + 10, wy + wh);
      ctxDeco.lineTo(wx, wy + wh);
      ctxDeco.closePath();
      ctxDeco.fill();

      // Brushed champagne mullions & projecting stone sill
      ctxDeco.fillStyle = '#f2ede4';
      ctxDeco.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
      ctxDeco.fillRect(wx, wy + wh * 0.52, ww, 3);
      ctxDeco.fillStyle = '#e7dfd2';
      ctxDeco.fillRect(wx - 7, wy + wh, ww + 14, 7);
      ctxFB.fillStyle = '#f4f4f4';
      ctxFB.fillRect(wx - 7, wy + wh, ww + 14, 7);
      ctxFR.fillStyle = '#d0d0d0';
      ctxFR.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);

      if (lit) {
        const warm = wRand() > 0.42;
        ctxEmis.fillStyle = warm ? '#ffd88a' : '#a8e4ff';
        ctxEmis.fillRect(wx + 4, wy + 4, ww * 0.5 - 7, wh * 0.48 - 4);
        if (wRand() > 0.35) {
          ctxEmis.fillStyle = warm ? '#ffc970' : '#8ed6ff';
          ctxEmis.fillRect(wx + ww * 0.5 + 3, wy + wh * 0.52 + 4, ww * 0.5 - 7, wh * 0.46 - 6);
        }
      }
    }
  }
  const facadeArtDeco = finalize(cDeco, true, 1, 1);
  const facadeEmissive = finalize(cEmis, true, 1, 1);
  const facadeBump = finalize(cFacB, false, 1, 1);
  const facadeRoughness = finalize(cFacR, false, 1, 1);

  // Ultra-realistic architectural skyscraper curtain-wall glass with reflections & spandrels
  const [cTower, ctxTower] = makeCanvas(512, 512);
  const tBg = ctxTower.createLinearGradient(0, 0, 512, 512);
  tBg.addColorStop(0, '#5a7e9e');
  tBg.addColorStop(0.5, '#3b5873');
  tBg.addColorStop(1, '#263a4f');
  ctxTower.fillStyle = tBg;
  ctxTower.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    // Architectural spandrel band separating floors
    const spGrad = ctxTower.createLinearGradient(0, r * 64, 0, r * 64 + 12);
    spGrad.addColorStop(0, '#d8e2ec');
    spGrad.addColorStop(1, '#8ca0b5');
    ctxTower.fillStyle = spGrad;
    ctxTower.fillRect(0, r * 64, 512, 9);

    for (let c = 0; c < 6; c++) {
      const wx = c * 85 + 3;
      const wy = r * 64 + 10;
      const ww = 79;
      const wh = 50;
      const tone = (r * 7 + c * 3) % 5;
      const g = ctxTower.createLinearGradient(wx, wy, wx + ww * 0.5, wy + wh);
      g.addColorStop(
        0,
        tone === 0 ? '#a8d0ee' : tone === 1 ? '#80abc9' : tone === 2 ? '#6189aa' : '#94bddb',
      );
      g.addColorStop(0.55, tone === 3 ? '#395d7a' : '#2e4b66');
      g.addColorStop(1, '#182b3e');
      ctxTower.fillStyle = g;
      ctxTower.fillRect(wx, wy, ww, wh);
      // Soft diagonal sky sheen across glass panes
      ctxTower.fillStyle = 'rgba(255,252,244,0.18)';
      ctxTower.beginPath();
      ctxTower.moveTo(wx + 6, wy);
      ctxTower.lineTo(wx + 32, wy);
      ctxTower.lineTo(wx + 12, wy + wh);
      ctxTower.lineTo(wx, wy + wh);
      ctxTower.closePath();
      ctxTower.fill();
      // Subtle interior floor deck & ceiling band
      ctxTower.fillStyle = 'rgba(255,238,204,0.08)';
      ctxTower.fillRect(wx, wy + 2, ww, 10);
      // Vertical brushed aluminum mullion
      ctxTower.fillStyle = '#c9d6e2';
      ctxTower.fillRect(wx + ww, wy - 1, 3, wh + 3);
    }
  }
  const facadeTower = finalize(cTower, true, 1, 2);

  // Spider-Man ultra-smooth 512x512 sculpted web-patterned athletic suit
  const [cSpidey, ctxSp] = makeCanvas(512, 512);
  const spGrad = ctxSp.createLinearGradient(0, 0, 0, 512);
  spGrad.addColorStop(0, '#f43f5e');
  spGrad.addColorStop(0.28, '#e11d48');
  spGrad.addColorStop(0.62, '#dc2626');
  spGrad.addColorStop(1, '#1d4ed8');
  ctxSp.fillStyle = spGrad;
  ctxSp.fillRect(0, 0, 512, 512);
  // Satin cobalt side & waist panels
  const sideBlue = ctxSp.createLinearGradient(0, 0, 120, 0);
  sideBlue.addColorStop(0, '#1e3a8a');
  sideBlue.addColorStop(1, '#2563eb');
  ctxSp.fillStyle = sideBlue;
  ctxSp.fillRect(0, 180, 108, 332);
  ctxSp.fillRect(404, 180, 108, 332);
  // Soft athletic chest highlight shading
  addSmoothSheen(ctxSp, 512, 512, 0.055, 709, 18);
  const spHighlight = ctxSp.createRadialGradient(256, 150, 12, 256, 150, 150);
  spHighlight.addColorStop(0, 'rgba(255,255,255,0.18)');
  spHighlight.addColorStop(1, 'rgba(255,255,255,0)');
  ctxSp.fillStyle = spHighlight;
  ctxSp.fillRect(106, 0, 300, 300);
  // Crisp delicate radial web mesh lines
  ctxSp.strokeStyle = 'rgba(15, 23, 42, 0.44)';
  ctxSp.lineWidth = 3;
  for (let i = 0; i <= 512; i += 48) {
    ctxSp.beginPath();
    ctxSp.moveTo(i, 0);
    ctxSp.lineTo(i, 300);
    ctxSp.stroke();
  }
  for (let y = 24; y <= 310; y += 38) {
    ctxSp.beginPath();
    ctxSp.moveTo(0, y);
    ctxSp.quadraticCurveTo(256, y + 26, 512, y);
    ctxSp.stroke();
  }
  // Sharp glossy black chest spider emblem
  ctxSp.fillStyle = '#0f172a';
  ctxSp.beginPath();
  ctxSp.ellipse(256, 212, 20, 28, 0, 0, Math.PI * 2);
  ctxSp.fill();
  ctxSp.strokeStyle = '#0f172a';
  ctxSp.lineWidth = 7;
  ctxSp.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctxSp.beginPath();
    ctxSp.moveTo(256, 198);
    ctxSp.lineTo(256 + s * 46, 162);
    ctxSp.lineTo(256 + s * 58, 178);
    ctxSp.moveTo(256, 208);
    ctxSp.lineTo(256 + s * 64, 194);
    ctxSp.moveTo(256, 218);
    ctxSp.lineTo(256 + s * 62, 234);
    ctxSp.moveTo(256, 228);
    ctxSp.lineTo(256 + s * 46, 266);
    ctxSp.stroke();
  }
  const spideySuit = finalize(cSpidey, true, 1, 1);

  // Superman ultra-smooth 512x512 royal-blue sculpted suit with golden belt & crimson S shield
  const [cSup, ctxSup] = makeCanvas(512, 512);
  const supGrad = ctxSup.createLinearGradient(0, 0, 0, 512);
  supGrad.addColorStop(0, '#2563eb');
  supGrad.addColorStop(0.55, '#1d4ed8');
  supGrad.addColorStop(1, '#1e3a8a');
  ctxSup.fillStyle = supGrad;
  ctxSup.fillRect(0, 0, 512, 512);
  // Subtle sculpted pectorals & abs contour sheen
  addSmoothSheen(ctxSup, 512, 512, 0.06, 333, 14);
  for (const sx of [196, 316]) {
    const pec = ctxSup.createRadialGradient(sx, 180, 8, sx, 180, 86);
    pec.addColorStop(0, 'rgba(255,255,255,0.16)');
    pec.addColorStop(1, 'rgba(255,255,255,0)');
    ctxSup.fillStyle = pec;
    ctxSup.fillRect(sx - 86, 94, 172, 172);
  }
  // Subtle golden waist belt accent
  ctxSup.fillStyle = '#facc15';
  ctxSup.fillRect(0, 444, 512, 34);
  ctxSup.fillStyle = '#dc2626';
  ctxSup.fillRect(216, 440, 80, 42);
  // Iconic glossy diamond shield
  ctxSup.fillStyle = '#facc15';
  ctxSup.strokeStyle = '#dc2626';
  ctxSup.lineWidth = 13;
  ctxSup.lineJoin = 'round';
  ctxSup.beginPath();
  ctxSup.moveTo(190, 152);
  ctxSup.lineTo(322, 152);
  ctxSup.lineTo(356, 198);
  ctxSup.lineTo(256, 286);
  ctxSup.lineTo(156, 198);
  ctxSup.closePath();
  ctxSup.fill();
  ctxSup.stroke();
  // Bold crimson S crest
  ctxSup.fillStyle = '#dc2626';
  ctxSup.font = 'bold 104px Oswald, sans-serif';
  ctxSup.textAlign = 'center';
  ctxSup.textBaseline = 'middle';
  ctxSup.fillText('S', 256, 218);
  const superSuit = finalize(cSup, true, 1, 1);

  // Hulk ultra-smooth 512x512 sculpted emerald muscular body texture
  const [cHulk, ctxHk] = makeCanvas(512, 512);
  const hkGrad = ctxHk.createLinearGradient(0, 0, 0, 512);
  hkGrad.addColorStop(0, '#27b854');
  hkGrad.addColorStop(0.5, '#1ea346');
  hkGrad.addColorStop(1, '#157f36');
  ctxHk.fillStyle = hkGrad;
  ctxHk.fillRect(0, 0, 512, 512);
  addSmoothSheen(ctxHk, 512, 512, 0.08, 557, 20);
  // Smooth chest & abs definition
  for (const sx of [188, 324]) {
    const chest = ctxHk.createRadialGradient(sx, 165, 10, sx, 165, 92);
    chest.addColorStop(0, 'rgba(134,239,172,0.28)');
    chest.addColorStop(1, 'rgba(134,239,172,0)');
    ctxHk.fillStyle = chest;
    ctxHk.fillRect(sx - 92, 73, 184, 184);
  }
  ctxHk.strokeStyle = 'rgba(10, 56, 24, 0.28)';
  ctxHk.lineWidth = 8;
  ctxHk.lineCap = 'round';
  ctxHk.beginPath();
  ctxHk.moveTo(256, 175);
  ctxHk.lineTo(256, 420);
  ctxHk.stroke();
  for (const ay of [268, 328, 386]) {
    ctxHk.beginPath();
    ctxHk.moveTo(192, ay);
    ctxHk.quadraticCurveTo(256, ay + 12, 320, ay);
    ctxHk.stroke();
  }
  const hulkBody = finalize(cHulk, true, 1, 1);

  // Classic coastal tailored linen shirt texture (neutral white multiplied by outfitHex!)
  const [cShirt, ctxSh] = makeCanvas(256, 256);
  const shGrad = ctxSh.createLinearGradient(0, 0, 0, 256);
  shGrad.addColorStop(0, '#ffffff');
  shGrad.addColorStop(1, '#e8e6e1');
  ctxSh.fillStyle = shGrad;
  ctxSh.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxSh, 256, 256, 0.03, 919, 16);
  // Subtle tailored placket & button highlights
  ctxSh.fillStyle = 'rgba(0,0,0,0.08)';
  ctxSh.fillRect(123, 0, 10, 256);
  ctxSh.fillStyle = 'rgba(255,255,255,0.7)';
  for (let by = 48; by < 230; by += 42) {
    ctxSh.beginPath();
    ctxSh.arc(128, by, 4, 0, Math.PI * 2);
    ctxSh.fill();
  }
  const classicShirt = finalize(cShirt, true, 1, 1);

  // Ultra-realistic character skin texture (warm subsurface undertones + ultra-fine pore sheen, multiplied by skinHex!)
  const [cSkin, ctxSk] = makeCanvas(256, 256);
  const skGrad = ctxSk.createLinearGradient(0, 0, 0, 256);
  skGrad.addColorStop(0, '#fffaf5');
  skGrad.addColorStop(0.5, '#fcf2ea');
  skGrad.addColorStop(0.85, '#f2ddd0');
  skGrad.addColorStop(1, '#e8cbb9');
  ctxSk.fillStyle = skGrad;
  ctxSk.fillRect(0, 0, 256, 256);
  // Soft cheek/subsurface blush warmth
  const blush = ctxSk.createRadialGradient(128, 128, 10, 128, 128, 118);
  blush.addColorStop(0, 'rgba(244, 148, 126, 0.08)');
  blush.addColorStop(1, 'rgba(244, 148, 126, 0)');
  ctxSk.fillStyle = blush;
  ctxSk.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxSk, 256, 256, 0.032, 1409, 28);
  // Ultra-fine subtle skin micro-pores
  let skSeed = 5119;
  const skRand = () => {
    skSeed = (skSeed * 16807) % 2147483647;
    return (skSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const px = skRand() * 256;
    const py = skRand() * 256;
    ctxSk.fillStyle = i % 2 === 0 ? 'rgba(130, 82, 62, 0.045)' : 'rgba(255, 250, 245, 0.04)';
    ctxSk.fillRect(px, py, 1.5, 1.5);
  }
  const skinSmooth = finalize(cSkin, true, 1, 1);

  // Silky anisotropic-look hair strand texture + bump map (multiplied by hair color!)
  const [cHair, ctxHr] = makeCanvas(256, 256);
  const [cHairB, ctxHrB] = makeCanvas(256, 256);
  const hrGrad = ctxHr.createLinearGradient(0, 0, 0, 256);
  hrGrad.addColorStop(0, '#ffffff');
  hrGrad.addColorStop(0.28, '#e8e8e8');
  hrGrad.addColorStop(0.42, '#ffffff'); // glossy halo ring sheen
  hrGrad.addColorStop(0.75, '#c8c8c8');
  hrGrad.addColorStop(1, '#989898');
  ctxHr.fillStyle = hrGrad;
  ctxHr.fillRect(0, 0, 256, 256);
  ctxHrB.fillStyle = '#808080';
  ctxHrB.fillRect(0, 0, 256, 256);
  let hSeed = 6203;
  const hRand = () => {
    hSeed = (hSeed * 16807) % 2147483647;
    return (hSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i++) {
    const hx = hRand() * 256;
    const sw = 0.8 + hRand() * 1.9;
    const bright = hRand() > 0.48;
    ctxHr.strokeStyle = bright ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,20,0.24)';
    ctxHr.lineWidth = sw;
    ctxHr.beginPath();
    ctxHr.moveTo(hx, 0);
    ctxHr.bezierCurveTo(hx + (hRand() - 0.5) * 14, 90, hx + (hRand() - 0.5) * 14, 175, hx, 256);
    ctxHr.stroke();

    ctxHrB.strokeStyle = bright ? 'rgba(220,220,220,0.45)' : 'rgba(40,40,40,0.45)';
    ctxHrB.lineWidth = sw;
    ctxHrB.beginPath();
    ctxHrB.moveTo(hx, 0);
    ctxHrB.lineTo(hx, 256);
    ctxHrB.stroke();
  }
  const hairStrands = finalize(cHair, true, 1, 1);
  const hairBump = finalize(cHairB, false, 1, 1);

  // Hulk Smash / explosion cracked asphalt road crater decal (transparent outer edge!)
  const [cCrater, ctxCrater] = makeCanvas(512, 512);
  ctxCrater.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  const crGrad = ctxCrater.createRadialGradient(cx, cy, 18, cx, cy, 232);
  crGrad.addColorStop(0.0, 'rgba(14, 16, 20, 0.96)');
  crGrad.addColorStop(0.28, 'rgba(38, 42, 48, 0.9)');
  crGrad.addColorStop(0.55, 'rgba(72, 76, 84, 0.65)');
  crGrad.addColorStop(0.82, 'rgba(48, 52, 58, 0.25)');
  crGrad.addColorStop(1.0, 'rgba(30, 32, 36, 0.0)');
  ctxCrater.fillStyle = crGrad;
  ctxCrater.beginPath();
  ctxCrater.arc(cx, cy, 232, 0, Math.PI * 2);
  ctxCrater.fill();
  // Exposed pale shattered concrete ring inside crater rim
  ctxCrater.strokeStyle = 'rgba(176, 182, 190, 0.45)';
  ctxCrater.lineWidth = 10;
  ctxCrater.beginPath();
  ctxCrater.arc(cx, cy, 78, 0, Math.PI * 2);
  ctxCrater.stroke();
  // Jagged radial fracture cracks shooting outward from impact epicenter
  let crSeed = 8191;
  const crRand = () => {
    crSeed = (crSeed * 16807) % 2147483647;
    return (crSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 16; i++) {
    let ang = (i / 16) * Math.PI * 2 + (crRand() - 0.5) * 0.25;
    let px = cx + Math.cos(ang) * 18;
    let py = cy + Math.sin(ang) * 18;
    ctxCrater.strokeStyle = 'rgba(8, 10, 14, 0.92)';
    ctxCrater.lineWidth = 4.5 + crRand() * 4.5;
    ctxCrater.lineJoin = 'round';
    ctxCrater.lineCap = 'round';
    ctxCrater.beginPath();
    ctxCrater.moveTo(px, py);
    const segs = 4 + Math.floor(crRand() * 3);
    for (let s = 0; s < segs; s++) {
      ang += (crRand() - 0.5) * 0.42;
      const step = 28 + crRand() * 24;
      px += Math.cos(ang) * step;
      py += Math.sin(ang) * step;
      ctxCrater.lineTo(px, py);
    }
    ctxCrater.stroke();
    // Subtle pale chipped concrete highlight next to crack
    ctxCrater.strokeStyle = 'rgba(195, 200, 208, 0.35)';
    ctxCrater.lineWidth = 2;
    ctxCrater.stroke();
  }
  const roadCrater = finalize(cCrater, true, 1, 1);
  roadCrater.wrapS = THREE.ClampToEdgeWrapping;
  roadCrater.wrapT = THREE.ClampToEdgeWrapping;

  // Ultra-smooth satin automotive metallic clearcoat sheen (subtle micro-flake gradient)
  const [cCarSheen, ctxCS] = makeCanvas(256, 256);
  const csGrad = ctxCS.createLinearGradient(0, 0, 256, 256);
  csGrad.addColorStop(0.0, '#ffffff');
  csGrad.addColorStop(0.45, '#f2f5f8');
  csGrad.addColorStop(0.75, '#e8edf2');
  csGrad.addColorStop(1.0, '#f7f9fc');
  ctxCS.fillStyle = csGrad;
  ctxCS.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxCS, 256, 256, 0.04, 2111, 28);
  const carPaintSheen = finalize(cCarSheen, true, 1.5, 1.5);

  // Smooth automotive roughness variation map (glossy roof/hood, slightly softer lower panels)
  const [cCarR, ctxCR] = makeCanvas(256, 256);
  ctxCR.fillStyle = '#262626';
  ctxCR.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxCR, 256, 256, 0.06, 4441, 22);
  const carRoughness = finalize(cCarR, false, 1, 1);

  // Crumpled metal dent & scrape bump map (applied lazily only after a vehicle takes crash damage)
  const [cScuff, ctxSc] = makeCanvas(256, 256);
  ctxSc.fillStyle = '#808080';
  ctxSc.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxSc, 256, 256, 0.24, 9913, 34);
  ctxSc.lineCap = 'round';
  let scSeed = 7331;
  const scRand = () => {
    scSeed = (scSeed * 16807) % 2147483647;
    return (scSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 38; i++) {
    const x1 = scRand() * 256;
    const y1 = scRand() * 256;
    const ang = (scRand() - 0.5) * 0.45;
    const len = 28 + scRand() * 68;
    ctxSc.strokeStyle = i % 2 === 0 ? 'rgba(35,35,35,0.42)' : 'rgba(220,220,220,0.34)';
    ctxSc.lineWidth = 1.5 + scRand() * 3.0;
    ctxSc.beginPath();
    ctxSc.moveTo(x1, y1);
    ctxSc.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    ctxSc.stroke();
  }
  const carScuffBump = finalize(cScuff, false, 1.4, 1.4);

  // Diagonal gloss carbon fiber weave (hypercar & F1 floor/aero)
  const [cCarbon, ctxCb] = makeCanvas(128, 128);
  ctxCb.fillStyle = '#14171c';
  ctxCb.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const parity = ((x + y) / 8) % 2 === 0;
      const g = ctxCb.createLinearGradient(x, y, x + 8, y + 8);
      if (parity) {
        g.addColorStop(0, '#1a1e25');
        g.addColorStop(0.5, '#2d333d');
        g.addColorStop(1, '#12151a');
      } else {
        g.addColorStop(0, '#0f1216');
        g.addColorStop(0.5, '#222730');
        g.addColorStop(1, '#161a20');
      }
      ctxCb.fillStyle = g;
      ctxCb.fillRect(x, y, 8, 8);
    }
  }
  const carbonWeave = finalize(cCarbon, true, 6, 6);

  // F1 sidepod racing livery (deep navy metallic + red racing bull flair + bold ORACLE decal)
  const [cF1, ctxF1] = makeCanvas(512, 256);
  const f1g = ctxF1.createLinearGradient(0, 0, 0, 256);
  f1g.addColorStop(0.0, '#152248');
  f1g.addColorStop(0.55, '#0c1530');
  f1g.addColorStop(1.0, '#070b1a');
  ctxF1.fillStyle = f1g;
  ctxF1.fillRect(0, 0, 512, 256);
  // Subtle racing geometric shatter highlights
  ctxF1.fillStyle = 'rgba(56, 108, 224, 0.2)';
  ctxF1.beginPath();
  ctxF1.moveTo(0, 40);
  ctxF1.lineTo(240, 12);
  ctxF1.lineTo(310, 96);
  ctxF1.lineTo(60, 140);
  ctxF1.closePath();
  ctxF1.fill();
  // Diagonal red stripe accent
  ctxF1.strokeStyle = '#e11d48';
  ctxF1.lineWidth = 10;
  ctxF1.beginPath();
  ctxF1.moveTo(20, 185);
  ctxF1.lineTo(480, 165);
  ctxF1.stroke();
  // Yellow racing flash at rear/airbox edge
  ctxF1.fillStyle = '#facc15';
  ctxF1.beginPath();
  ctxF1.moveTo(0, 0);
  ctxF1.lineTo(130, 0);
  ctxF1.lineTo(65, 95);
  ctxF1.lineTo(0, 95);
  ctxF1.closePath();
  ctxF1.fill();
  // Stylized red bull emblem mark
  ctxF1.fillStyle = '#e11d48';
  ctxF1.beginPath();
  ctxF1.ellipse(120, 74, 48, 24, -0.18, 0, Math.PI * 2);
  ctxF1.fill();
  ctxF1.strokeStyle = '#fef08a';
  ctxF1.lineWidth = 3;
  ctxF1.stroke();
  // Crisp white sponsor typography
  ctxF1.fillStyle = '#ffffff';
  ctxF1.font = '900 54px sans-serif';
  ctxF1.textAlign = 'center';
  ctxF1.textBaseline = 'middle';
  ctxF1.fillText('ORACLE', 300, 128);
  ctxF1.fillStyle = '#e11d48';
  ctxF1.font = '800 22px sans-serif';
  ctxF1.fillText('RACING TEAM', 300, 200);
  const f1Livery = finalize(cF1, true, 1, 1);
  f1Livery.wrapS = THREE.ClampToEdgeWrapping;
  f1Livery.wrapT = THREE.ClampToEdgeWrapping;

  // F1 wing endplate decal (carbon + bold white/red lettering)
  const [cF1W, ctxF1W] = makeCanvas(256, 128);
  ctxF1W.fillStyle = '#111622';
  ctxF1W.fillRect(0, 0, 256, 128);
  ctxF1W.fillStyle = '#facc15';
  ctxF1W.fillRect(0, 0, 256, 12);
  ctxF1W.fillStyle = '#e11d48';
  ctxF1W.fillRect(0, 114, 256, 14);
  ctxF1W.fillStyle = '#ffffff';
  ctxF1W.font = '900 38px sans-serif';
  ctxF1W.textAlign = 'center';
  ctxF1W.textBaseline = 'middle';
  ctxF1W.fillText('RED BULL', 128, 66);
  const f1WingTex = finalize(cF1W, true, 1, 1);

  // F1 slick tire sidewall decal ring (bright yellow/red soft-compound accent)
  const [cF1T, ctxF1T] = makeCanvas(256, 256);
  ctxF1T.fillStyle = '#17191d';
  ctxF1T.fillRect(0, 0, 256, 256);
  ctxF1T.strokeStyle = '#ef4444';
  ctxF1T.lineWidth = 10;
  ctxF1T.beginPath();
  ctxF1T.arc(128, 128, 96, 0, Math.PI * 2);
  ctxF1T.stroke();
  ctxF1T.strokeStyle = '#facc15';
  ctxF1T.lineWidth = 5;
  ctxF1T.setLineDash([48, 28]);
  ctxF1T.beginPath();
  ctxF1T.arc(128, 128, 86, 0, Math.PI * 2);
  ctxF1T.stroke();
  const f1TireSidewall = finalize(cF1T, true, 1, 1);

  // Pure washed indigo denim trucker jacket texture (diagonal twill + subtle seams; shirt/fleece sit cleanly on front chest!)
  const [cDenim, ctxDn] = makeCanvas(256, 256);
  const dg = ctxDn.createLinearGradient(0, 0, 256, 256);
  dg.addColorStop(0, '#2a567a');
  dg.addColorStop(0.5, '#33658e');
  dg.addColorStop(1, '#204462');
  ctxDn.fillStyle = dg;
  ctxDn.fillRect(0, 0, 256, 256);
  // Subtle denim diagonal twill grain
  ctxDn.strokeStyle = 'rgba(255,255,255,0.065)';
  ctxDn.lineWidth = 1;
  for (let i = -256; i < 512; i += 6) {
    ctxDn.beginPath();
    ctxDn.moveTo(i, 0);
    ctxDn.lineTo(i + 256, 256);
    ctxDn.stroke();
  }
  // Vertical trucker jacket panel stitching (classic back yoke & side seams!)
  ctxDn.strokeStyle = 'rgba(194,141,82,0.72)';
  ctxDn.lineWidth = 2;
  ctxDn.beginPath();
  ctxDn.moveTo(0, 56);
  ctxDn.lineTo(256, 56);
  ctxDn.moveTo(64, 56);
  ctxDn.lineTo(74, 240);
  ctxDn.moveTo(192, 56);
  ctxDn.lineTo(182, 240);
  ctxDn.stroke();
  // Soft cream shearling fleece trim along bottom waist hem
  ctxDn.fillStyle = '#e5d9bd';
  ctxDn.fillRect(0, 238, 256, 18);
  const denimJacket = finalize(cDenim, true, 1, 1);

  // Distressed coastal blue denim shorts texture
  const [cShorts, ctxShort] = makeCanvas(256, 256);
  const shg = ctxShort.createLinearGradient(0, 0, 0, 256);
  shg.addColorStop(0, '#364d68');
  shg.addColorStop(0.55, '#4b6584');
  shg.addColorStop(1, '#31465e');
  ctxShort.fillStyle = shg;
  ctxShort.fillRect(0, 0, 256, 256);
  addSmoothSheen(ctxShort, 256, 256, 0.14, 6103, 32);
  ctxShort.strokeStyle = '#9aa8b8';
  ctxShort.lineWidth = 3;
  ctxShort.strokeRect(22, 34, 64, 54);
  ctxShort.strokeRect(170, 34, 64, 54);
  ctxShort.fillStyle = '#cbd5e1';
  ctxShort.fillRect(0, 0, 256, 18);
  ctxShort.fillStyle = '#a3895e';
  ctxShort.beginPath();
  ctxShort.arc(128, 26, 6, 0, Math.PI * 2);
  ctxShort.fill();
  const denimShorts = finalize(cShorts, true, 1, 1);

  const signTexture = (text: string, bg: string, fg: string): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    // Subtle dark brushed metallic backing sheen
    const bgG = ctx.createLinearGradient(0, 0, 512, 128);
    bgG.addColorStop(0, 'rgba(255,255,255,0.06)');
    bgG.addColorStop(0.5, 'rgba(0,0,0,0.08)');
    bgG.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, 512, 128);
    // Glowing outer Miami neon tube bezel
    ctx.save();
    ctx.shadowColor = fg;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(10, 10, 492, 108);
    // Luminous neon lettering with white-hot glass core
    ctx.font = 'bold 64px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.fillText(text, 256, 67);
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff9f2';
    ctx.globalAlpha = 0.72;
    ctx.fillText(text, 256, 67);
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tracked.push(tex);
    return tex;
  };

  return {
    asphaltNS,
    asphaltEW,
    asphaltRoughNS,
    asphaltRoughEW,
    asphaltBump,
    crosswalk,
    sidewalk,
    sidewalkBump,
    sand,
    sandBump,
    grass,
    pierWood,
    contactShadow,
    foam,
    facadeArtDeco,
    facadeTower,
    facadeEmissive,
    facadeBump,
    facadeRoughness,
    spideySuit,
    superSuit,
    hulkBody,
    classicShirt,
    skinSmooth,
    hairStrands,
    hairBump,
    roadCrater,
    carPaintSheen,
    carRoughness,
    carScuffBump,
    carbonWeave,
    f1Livery,
    f1WingTex,
    f1TireSidewall,
    denimJacket,
    denimShorts,
    signTexture,
    disposeAll: () => {
      for (const t of tracked) t.dispose();
    },
  };
}
