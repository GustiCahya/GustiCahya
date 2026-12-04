"use client";

import { useEffect, useRef } from "react";
import {
  PICTURES,
  RING_COUNT,
  getPictureUrl,
  wrapIndex,
  type ImageSize,
} from "./aerisData";

interface AerisCanvasProps {
  tRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  onLoadProgress: (loaded: number, total: number) => void;
  onInitialReady: () => void;
  onFatalError: (msg: string) => void;
}

interface TextureSlot {
  tex: WebGLTexture;
  size: ImageSize;
}

interface PicState {
  tex512: WebGLTexture | null;
  midTex: TextureSlot | null; // 1024 cache
  sharpTex: TextureSlot | null; // 2048 or 4096
  displayCurr: TextureSlot | null;
  displayPrev: TextureSlot | null;
  fadeStartMs: number;
}

interface UploadTask {
  picIndex: number;
  size: ImageSize;
  bitmap: ImageBitmap;
  tex: WebGLTexture;
  phase: "rows" | "mip1" | "miprest";
  nextRow: number;
  rowsPerStrip: number;
  mipBand: number;
}

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 pos[3] = vec2[](
    vec2(-1.0, -1.0),
    vec2( 3.0, -1.0),
    vec2(-1.0,  3.0)
  );
  gl_Position = vec4(pos[gl_VertexID], 0.0, 1.0);
  v_uv = 0.5 * gl_Position.xy + 0.5;
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

uniform vec2 u_res;
uniform float u_f;
uniform float u_time;
uniform float u_reducedMotion;

uniform sampler2D u_tex0a;
uniform sampler2D u_tex0b;
uniform float u_size0a;
uniform float u_size0b;
uniform float u_blend0;
uniform vec4 u_water0;

uniform sampler2D u_tex1a;
uniform sampler2D u_tex1b;
uniform float u_size1a;
uniform float u_size1b;
uniform float u_blend1;
uniform vec4 u_water1;

uniform sampler2D u_tex2a;
uniform sampler2D u_tex2b;
uniform float u_size2a;
uniform float u_size2b;
uniform float u_blend2;
uniform vec4 u_water2;

out vec4 outColor;

vec3 samplePictureTex(sampler2D tex, float texSize, vec2 uv, float screenSide, vec4 water) {
  vec2 suv = uv;
  float glint = 0.0;

  if (water.x > 0.5 && u_reducedMotion < 0.5) {
    float r = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
    // Restrict water motion to this photo's visible ring so seams stay exact
    float ringMask = smoothstep(0.25, 0.29, r) * (1.0 - smoothstep(0.46, 0.50, r));
    float dy = uv.y - water.y;
    float hw = water.z + max(dy, 0.0) * water.w;
    float horizMask = (water.z >= 0.99)
      ? 1.0
      : smoothstep(hw, max(hw - 0.04, 0.0), abs(uv.x - 0.5));
    float vertMask = smoothstep(0.0, 0.04, dy);
    float wMask = ringMask * vertMask * horizMask;

    if (wMask > 0.001) {
      float wave = sin(uv.y * 195.0 - u_time * 1.45 + sin(uv.x * 38.0 + u_time * 0.42) * 1.6);
      float wave2 = sin(uv.x * 115.0 + u_time * 0.85) * 0.45;
      float pxDisp = (0.75 / max(screenSide, 1.0)) * wMask;
      suv += vec2(wave2 * pxDisp * 0.7, wave * pxDisp);
      glint = pow(clamp(wave * 0.5 + 0.5, 0.0, 1.0), 8.0) * wMask * 0.04;
    }
  }

  vec2 cuv = clamp(suv, 0.0005, 0.9995);
  float lod = max(0.0, log2(max(texSize, 1.0) / max(screenSide, 1.0)) - 0.5);
  vec3 col = textureLod(tex, cuv, lod).rgb;

  // Firm up enlarged textures without ringing
  float texelPx = screenSide / max(texSize, 1.0);
  if (texelPx > 0.7) {
    float sharp = clamp((texelPx - 0.7) / 0.85, 0.0, 1.0) * 1.4;
    float stepUv = 1.0 / max(texSize, 1.0);
    vec3 n = textureLod(tex, clamp(cuv + vec2(0.0, -stepUv), 0.0005, 0.9995), 0.0).rgb;
    vec3 s = textureLod(tex, clamp(cuv + vec2(0.0,  stepUv), 0.0005, 0.9995), 0.0).rgb;
    vec3 e = textureLod(tex, clamp(cuv + vec2( stepUv, 0.0), 0.0005, 0.9995), 0.0).rgb;
    vec3 w = textureLod(tex, clamp(cuv + vec2(-stepUv, 0.0), 0.0005, 0.9995), 0.0).rgb;
    vec3 avg = 0.25 * (n + s + e + w);
    vec3 cMin = min(min(n, s), min(e, w));
    vec3 cMax = max(max(n, s), max(e, w));
    col = clamp(col + sharp * (col - avg), cMin, cMax);
  }

  return col + vec3(1.0, 0.92, 0.76) * glint;
}

vec3 sampleLayer(
  sampler2D texA, sampler2D texB,
  float sizeA, float sizeB, float blend,
  vec2 uv, float screenSide, vec4 water
) {
  vec3 colA = samplePictureTex(texA, sizeA, uv, screenSide, water);
  if (blend <= 0.001) return colA;
  vec3 colB = samplePictureTex(texB, sizeB, uv, screenSide, water);
  return mix(colA, colB, blend);
}

void main() {
  vec2 fragTopDown = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  float maxDim = max(u_res.x, u_res.y);
  vec2 offset = fragTopDown - 0.5 * u_res;

  float s0 = maxDim * pow(2.0, u_f);
  vec2 uv0 = offset / s0 + 0.5;
  vec2 uv1 = (uv0 - 0.5) * 2.0 + 0.5;
  vec2 uv2 = (uv0 - 0.5) * 4.0 + 0.5;

  float d2 = max(abs(uv2.x - 0.5), abs(uv2.y - 0.5));
  float mask2 = 1.0 - smoothstep(0.47, 0.50, d2);

  if (mask2 >= 0.9999) {
    outColor = vec4(
      sampleLayer(u_tex2a, u_tex2b, u_size2a, u_size2b, u_blend2, uv2, s0 * 0.25, u_water2),
      1.0
    );
    return;
  }

  float d1 = max(abs(uv1.x - 0.5), abs(uv1.y - 0.5));
  float fade1 = 0.03 * (1.0 - smoothstep(0.72, 1.0, u_f));
  float mask1 = (fade1 <= 0.0001)
    ? (d1 <= 0.5 ? 1.0 : 0.0)
    : (1.0 - smoothstep(0.5 - fade1, 0.5, d1));

  vec3 baseCol;
  if (mask1 >= 0.9999) {
    baseCol = sampleLayer(u_tex1a, u_tex1b, u_size1a, u_size1b, u_blend1, uv1, s0 * 0.5, u_water1);
  } else if (mask1 <= 0.0001) {
    baseCol = sampleLayer(u_tex0a, u_tex0b, u_size0a, u_size0b, u_blend0, uv0, s0, u_water0);
  } else {
    vec3 c0 = sampleLayer(u_tex0a, u_tex0b, u_size0a, u_size0b, u_blend0, uv0, s0, u_water0);
    vec3 c1 = sampleLayer(u_tex1a, u_tex1b, u_size1a, u_size1b, u_blend1, uv1, s0 * 0.5, u_water1);
    baseCol = mix(c0, c1, mask1);
  }

  if (mask2 <= 0.0001) {
    outColor = vec4(baseCol, 1.0);
    return;
  }

  vec3 c2 = sampleLayer(u_tex2a, u_tex2b, u_size2a, u_size2b, u_blend2, uv2, s0 * 0.25, u_water2);
  outColor = vec4(mix(baseCol, c2, mask2), 1.0);
}
`;

const DOWNSAMPLE_VS = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 pos[3] = vec2[](
    vec2(-1.0, -1.0),
    vec2( 3.0, -1.0),
    vec2(-1.0,  3.0)
  );
  gl_Position = vec4(pos[gl_VertexID], 0.0, 1.0);
  v_uv = 0.5 * gl_Position.xy + 0.5;
}
`;

const DOWNSAMPLE_FS = `#version 300 es
precision highp float;
uniform sampler2D u_src;
in vec2 v_uv;
out vec4 outColor;
void main() {
  outColor = texture(u_src, v_uv);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create WebGL shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "Shader compile failed";
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error("Unable to create WebGL program.");
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog) || "Program link failed";
    gl.deleteProgram(prog);
    throw new Error(info);
  }
  return prog;
}

function mipLevelsCount(size: number): number {
  return Math.floor(Math.log2(size)) + 1;
}

function createStorageTexture(
  gl: WebGL2RenderingContext,
  size: number
): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error("Failed to allocate WebGL texture.");
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, mipLevelsCount(size), gl.RGBA8, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

function isPhoneViewport(): boolean {
  if (typeof window === "undefined") return false;
  const uaMobile = /Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
  const narrowScreen = Math.min(window.screen.width, window.screen.height) < 600;
  return uaMobile || narrowScreen;
}

function computeCappedDpr(cssWidth: number, cssHeight: number): number {
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  while (
    dpr > 0.5 &&
    cssWidth * dpr * (cssHeight * dpr) > 9_500_000
  ) {
    dpr = Math.max(0.5, dpr - 0.25);
  }
  return dpr;
}

function computeSharpTier(pixelWidth: number): ImageSize {
  if (pixelWidth > 1100 && !isPhoneViewport()) return 4096;
  if (pixelWidth > 560) return 2048;
  return 1024;
}

function signedRingDelta(fromIdx: number, toIdx: number): number {
  let d = wrapIndex(toIdx) - wrapIndex(fromIdx);
  if (d > RING_COUNT / 2) d -= RING_COUNT;
  if (d < -RING_COUNT / 2) d += RING_COUNT;
  return d;
}

export default function AerisCanvas({
  tRef,
  speedRef,
  reducedMotion,
  onLoadProgress,
  onInitialReady,
  onFatalError,
}: AerisCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      onFatalError("WebGL 2 is not available on this browser or device.");
      return;
    }

    let disposed = false;
    let rafId = 0;

    let mainProg: WebGLProgram;
    let dsProg: WebGLProgram;
    let vao: WebGLVertexArrayObject | null;
    let mipFbo: WebGLFramebuffer | null;
    try {
      mainProg = linkProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
      dsProg = linkProgram(gl, DOWNSAMPLE_VS, DOWNSAMPLE_FS);
      vao = gl.createVertexArray();
      mipFbo = gl.createFramebuffer();
    } catch (err) {
      onFatalError(
        err instanceof Error ? err.message : "Failed to initialize renderer."
      );
      return;
    }

    // Fallback 1x1 dark navy texture before 512s settle
    const blankTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, blankTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      1,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([13, 20, 32, 255])
    );

    const picStates: PicState[] = PICTURES.map(() => ({
      tex512: null,
      midTex: null,
      sharpTex: null,
      displayCurr: null,
      displayPrev: null,
      fadeStartMs: 0,
    }));

    const pool4096: WebGLTexture[] = [];
    const freePool4096: WebGLTexture[] = [];
    const inFlight = new Map<
      string,
      { picIndex: number; size: ImageSize; controller: AbortController }
    >();
    const uploadQueue: UploadTask[] = [];
    let active1024Count = 0;
    let activeSharpCount = 0;

    // Offscreen 2D strip extractor canvas
    const stripCanvas = document.createElement("canvas");
    const stripCtx = stripCanvas.getContext("2d", {
      willReadFrequently: false,
    });

    const uniformLoc = {
      res: gl.getUniformLocation(mainProg, "u_res"),
      f: gl.getUniformLocation(mainProg, "u_f"),
      time: gl.getUniformLocation(mainProg, "u_time"),
      reducedMotion: gl.getUniformLocation(mainProg, "u_reducedMotion"),
      layers: [0, 1, 2].map((i) => ({
        texA: gl.getUniformLocation(mainProg, `u_tex${i}a`),
        texB: gl.getUniformLocation(mainProg, `u_tex${i}b`),
        sizeA: gl.getUniformLocation(mainProg, `u_size${i}a`),
        sizeB: gl.getUniformLocation(mainProg, `u_size${i}b`),
        blend: gl.getUniformLocation(mainProg, `u_blend${i}`),
        water: gl.getUniformLocation(mainProg, `u_water${i}`),
      })),
    };
    const dsSrcLoc = gl.getUniformLocation(dsProg, "u_src");

    let sharpTier: ImageSize = 1024;
    let stripsMultiplier = 1; // 1 for 120Hz+, 2 for ~60Hz
    const frameIntervals: number[] = [];
    let lastMeasureTime = performance.now();
    let loaderFinished = false;

    const resize = (): ImageSize => {
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      const dpr = computeCappedDpr(cssW, cssH);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      const tier = computeSharpTier(canvas.width);
      sharpTier = tier;
      return tier;
    };
    sharpTier = resize();
    window.addEventListener("resize", resize);

    // Pre-create five 4096 textures during loader on large non-phone screens
    if (sharpTier === 4096) {
      for (let i = 0; i < 5; i++) {
        try {
          const t = createStorageTexture(gl, 4096);
          pool4096.push(t);
          freePool4096.push(t);
        } catch {
          sharpTier = 2048;
          break;
        }
      }
    }

    const promotePictureTexture = (
      picIdx: number,
      tex: WebGLTexture,
      size: ImageSize
    ) => {
      const st = picStates[picIdx];
      const slot: TextureSlot = { tex, size };
      if (size === 1024) {
        st.midTex = slot;
      } else if (size >= 2048) {
        st.sharpTex = slot;
      }
      if (!st.displayCurr || size >= st.displayCurr.size) {
        st.displayPrev = st.displayCurr;
        st.displayCurr = slot;
        st.fadeStartMs = performance.now();
      }
    };

    const pickActiveDisplay = (picIdx: number, nowMs: number) => {
      const st = picStates[picIdx];
      // Choose highest available tier (sharp -> 1024 -> 512)
      const target: TextureSlot | null =
        st.sharpTex ??
        st.midTex ??
        (st.tex512 ? { tex: st.tex512, size: 512 } : null);
      if (!target) {
        return {
          texA: blankTex,
          texB: blankTex,
          sizeA: 1,
          sizeB: 1,
          blend: 0,
        };
      }
      if (!st.displayCurr) {
        st.displayCurr = target;
      } else if (st.displayCurr.tex !== target.tex) {
        st.displayPrev = st.displayCurr;
        st.displayCurr = target;
        st.fadeStartMs = nowMs;
      }
      const curr = st.displayCurr;
      const prev = st.displayPrev;
      if (!prev || prev.tex === curr.tex) {
        return {
          texA: curr.tex,
          texB: curr.tex,
          sizeA: curr.size,
          sizeB: curr.size,
          blend: 0,
        };
      }
      const elapsed = Math.max(0, nowMs - st.fadeStartMs);
      const t = Math.min(1, elapsed / 450);
      if (t >= 1) {
        st.displayPrev = null;
        return {
          texA: curr.tex,
          texB: curr.tex,
          sizeA: curr.size,
          sizeB: curr.size,
          blend: 0,
        };
      }
      const smooth = t * t * (3 - 2 * t);
      return {
        texA: prev.tex,
        texB: curr.tex,
        sizeA: prev.size,
        sizeB: curr.size,
        blend: smooth,
      };
    };

    const claim4096Texture = (forPicIdx: number, centerIdx: number): WebGLTexture | null => {
      if (freePool4096.length > 0) {
        return freePool4096.pop()!;
      }
      // Hand on the 4096 texture furthest from center (never from active 3 layers)
      let furthestIdx = -1;
      let furthestDist = -1;
      for (let i = 0; i < RING_COUNT; i++) {
        const st = picStates[i];
        if (!st.sharpTex || st.sharpTex.size !== 4096) continue;
        const rawDelta = Math.abs(signedRingDelta(centerIdx, i));
        const inActiveTriple =
          i === centerIdx ||
          i === wrapIndex(centerIdx + 1) ||
          i === wrapIndex(centerIdx + 2);
        if (inActiveTriple) continue;
        if (rawDelta > furthestDist) {
          furthestDist = rawDelta;
          furthestIdx = i;
        }
      }
      if (furthestIdx === -1) return null;
      const stolen = picStates[furthestIdx].sharpTex!.tex;
      picStates[furthestIdx].sharpTex = null;
      const stOld = picStates[furthestIdx];
      if (stOld.displayCurr?.tex === stolen) {
        stOld.displayCurr = stOld.midTex ?? (stOld.tex512 ? { tex: stOld.tex512, size: 512 } : null);
        stOld.displayPrev = null;
      }
      if (stOld.displayPrev?.tex === stolen) {
        stOld.displayPrev = null;
      }
      void forPicIdx;
      return stolen;
    };

    const fetchBitmap = async (
      url: string,
      signal: AbortSignal
    ): Promise<ImageBitmap> => {
      const res = await fetch(url, { mode: "cors", signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return createImageBitmap(blob);
    };

    // Enqueue incremental upload for 2048 & 4096 textures
    const enqueueLargeUpload = (
      picIndex: number,
      size: ImageSize,
      bitmap: ImageBitmap,
      centerIdx: number
    ) => {
      let tex: WebGLTexture | null = null;
      if (size === 4096) {
        tex = claim4096Texture(picIndex, centerIdx);
      } else {
        tex = createStorageTexture(gl, size);
      }
      if (!tex) {
        bitmap.close();
        return;
      }
      const baseRows = size === 4096 ? 128 : 256;
      uploadQueue.push({
        picIndex,
        size,
        bitmap,
        tex,
        phase: "rows",
        nextRow: 0,
        rowsPerStrip: baseRows * stripsMultiplier,
        mipBand: 0,
      });
    };

    const stepUploadsOneFrame = () => {
      if (uploadQueue.length === 0 || !mipFbo) return;
      const job = uploadQueue[0];
      const { tex, size, bitmap } = job;

      if (job.phase === "rows") {
        if (!stripCtx) {
          bitmap.close();
          uploadQueue.shift();
          return;
        }
        const y = job.nextRow;
        const h = Math.min(job.rowsPerStrip, size - y);
        if (stripCanvas.width !== size || stripCanvas.height !== h) {
          stripCanvas.width = size;
          stripCanvas.height = h;
        }
        stripCtx.clearRect(0, 0, size, h);
        stripCtx.drawImage(bitmap, 0, y, size, h, 0, 0, size, h);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          y,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          stripCanvas
        );
        job.nextRow += h;
        if (job.nextRow >= size) {
          bitmap.close();
          job.phase = "mip1";
          job.mipBand = 0;
        }
        return;
      }

      const drawDownsamplePass = (
        srcLevel: number,
        dstLevel: number,
        vpX: number,
        vpY: number,
        vpW: number,
        vpH: number
      ) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, mipFbo);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          tex,
          dstLevel
        );
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, srcLevel);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, srcLevel);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        gl.useProgram(dsProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(dsSrcLoc, 0);
        gl.bindVertexArray(vao);
        gl.viewport(vpX, vpY, vpW, vpH);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(vpX, vpY, vpW, vpH);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
      };

      if (job.phase === "mip1") {
        // Build level 1 (half-size) in 4 bands across 4 frames
        const halfSize = size >> 1;
        const bandH = halfSize >> 2;
        const b = job.mipBand;
        drawDownsamplePass(0, 1, 0, b * bandH, halfSize, bandH);
        job.mipBand += 1;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (job.mipBand >= 4) {
          job.phase = "miprest";
        }
        return;
      }

      if (job.phase === "miprest") {
        // Build levels 2..N in a single frame from level 1
        const totalLevels = mipLevelsCount(size);
        let lvlSize = size >> 2;
        for (let lvl = 2; lvl < totalLevels; lvl++) {
          drawDownsamplePass(lvl - 1, lvl, 0, 0, lvlSize, lvlSize);
          lvlSize = Math.max(1, lvlSize >> 1);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, totalLevels - 1);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR
        );

        uploadQueue.shift();
        if (!disposed) {
          promotePictureTexture(job.picIndex, tex, size);
        }
      }
    };

    const scheduleStreaming = () => {
      if (!loaderFinished || disposed) return;
      const tVal = tRef.current;
      const curIdx = wrapIndex(Math.floor(tVal));
      const speed = speedRef.current;
      const dir = speed < -0.001 ? -1 : 1;

      // 1. Release distant textures and abort stale in-flight requests
      for (let i = 0; i < RING_COUNT; i++) {
        const st = picStates[i];
        const dist = Math.abs(signedRingDelta(curIdx, i));
        if (st.midTex && dist > 13) {
          const dead = st.midTex.tex;
          st.midTex = null;
          if (st.displayCurr?.tex === dead) {
            st.displayCurr =
              st.sharpTex ?? (st.tex512 ? { tex: st.tex512, size: 512 } : null);
            st.displayPrev = null;
          }
          if (st.displayPrev?.tex === dead) st.displayPrev = null;
          gl.deleteTexture(dead);
        }
        if (st.sharpTex && st.sharpTex.size === 2048 && dist > 6) {
          const dead = st.sharpTex.tex;
          st.sharpTex = null;
          if (st.displayCurr?.tex === dead) {
            st.displayCurr =
              st.midTex ?? (st.tex512 ? { tex: st.tex512, size: 512 } : null);
            st.displayPrev = null;
          }
          if (st.displayPrev?.tex === dead) st.displayPrev = null;
          gl.deleteTexture(dead);
        }
        if (st.sharpTex && st.sharpTex.size === 4096 && dist > 3) {
          const recycled = st.sharpTex.tex;
          st.sharpTex = null;
          if (st.displayCurr?.tex === recycled) {
            st.displayCurr =
              st.midTex ?? (st.tex512 ? { tex: st.tex512, size: 512 } : null);
            st.displayPrev = null;
          }
          if (st.displayPrev?.tex === recycled) st.displayPrev = null;
          if (!freePool4096.includes(recycled)) freePool4096.push(recycled);
        }
      }

      // Abort stale in-flight fetches
      for (const [key, req] of Array.from(inFlight.entries())) {
        const signed = signedRingDelta(curIdx, req.picIndex);
        const behindDist = dir > 0 ? -signed : signed;
        if (
          (req.size === 1024 && Math.abs(signed) > 13) ||
          (req.size >= 2048 && behindDist > 4)
        ) {
          req.controller.abort();
          inFlight.delete(key);
          if (req.size === 1024) active1024Count = Math.max(0, active1024Count - 1);
          else activeSharpCount = Math.max(0, activeSharpCount - 1);
        }
      }

      // 2. Load 1024 px one at a time, nearest first, +9 ahead / -5 behind
      if (active1024Count < 1) {
        const midCandidates: number[] = [curIdx];
        for (let d = 1; d <= 9; d++) {
          midCandidates.push(wrapIndex(curIdx + dir * d));
          if (d <= 5) midCandidates.push(wrapIndex(curIdx - dir * d));
        }
        for (const idx of midCandidates) {
          if (picStates[idx].midTex) continue;
          const key = `${idx}:1024`;
          if (inFlight.has(key)) continue;
          const controller = new AbortController();
          inFlight.set(key, { picIndex: idx, size: 1024, controller });
          active1024Count += 1;
          fetchBitmap(getPictureUrl(idx, 1024), controller.signal)
            .then((bitmap) => {
              inFlight.delete(key);
              active1024Count = Math.max(0, active1024Count - 1);
              if (disposed) {
                bitmap.close();
                return;
              }
              const tex = createStorageTexture(gl, 1024);
              gl.bindTexture(gl.TEXTURE_2D, tex);
              gl.texSubImage2D(
                gl.TEXTURE_2D,
                0,
                0,
                0,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                bitmap
              );
              gl.generateMipmap(gl.TEXTURE_2D);
              bitmap.close();
              promotePictureTexture(idx, tex, 1024);
            })
            .catch(() => {
              inFlight.delete(key);
              active1024Count = Math.max(0, active1024Count - 1);
            });
          break;
        }
      }

      // 3. Load sharp tier (2048/4096) for cur, 3 ahead in direction, 1 behind
      if (sharpTier >= 2048 && Math.abs(speed) <= 1.4 && activeSharpCount < 3) {
        const sharpTargets = [
          curIdx,
          wrapIndex(curIdx + dir),
          wrapIndex(curIdx + dir * 2),
          wrapIndex(curIdx + dir * 3),
          wrapIndex(curIdx - dir),
        ];
        for (const idx of sharpTargets) {
          if (activeSharpCount >= 3) break;
          const st = picStates[idx];
          if (st.sharpTex && st.sharpTex.size >= sharpTier) continue;
          const targetSize = sharpTier;
          const key = `${idx}:${targetSize}`;
          if (inFlight.has(key)) continue;
          if (
            uploadQueue.some(
              (u) => u.picIndex === idx && u.size === targetSize
            )
          ) {
            continue;
          }
          const controller = new AbortController();
          inFlight.set(key, {
            picIndex: idx,
            size: targetSize,
            controller,
          });
          activeSharpCount += 1;
          fetchBitmap(getPictureUrl(idx, targetSize), controller.signal)
            .then((bitmap) => {
              inFlight.delete(key);
              activeSharpCount = Math.max(0, activeSharpCount - 1);
              if (disposed) {
                bitmap.close();
                return;
              }
              const nowCur = wrapIndex(Math.floor(tRef.current));
              enqueueLargeUpload(idx, targetSize, bitmap, nowCur);
            })
            .catch(() => {
              inFlight.delete(key);
              activeSharpCount = Math.max(0, activeSharpCount - 1);
            });
        }
      }
    };

    // Initial loader: fetch all 33 at 512 px
    let loaded512 = 0;
    const initialAbort = new AbortController();
    Promise.all(
      PICTURES.map(async (_, idx) => {
        try {
          const bitmap = await fetchBitmap(
            getPictureUrl(idx, 512),
            initialAbort.signal
          );
          if (disposed) {
            bitmap.close();
            return;
          }
          const tex = createStorageTexture(gl, 512);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            bitmap
          );
          gl.generateMipmap(gl.TEXTURE_2D);
          bitmap.close();
          picStates[idx].tex512 = tex;
          if (!picStates[idx].displayCurr) {
            picStates[idx].displayCurr = { tex, size: 512 };
          }
        } catch {
          // Keep going if single proxy request drops momentarily
        } finally {
          loaded512 += 1;
          if (!disposed) onLoadProgress(loaded512, RING_COUNT);
        }
      })
    ).then(() => {
      if (disposed) return;
      if (frameIntervals.length > 3) {
        const sorted = [...frameIntervals].sort((a, b) => a - b);
        const medianDt = sorted[Math.floor(sorted.length / 2)];
        stripsMultiplier = medianDt > 12 ? 2 : 1;
      }
      loaderFinished = true;
      onInitialReady();
    });

    const startTimeMs = performance.now();

    const renderFrame = (nowMs: number) => {
      if (disposed) return;
      const dtMs = nowMs - lastMeasureTime;
      lastMeasureTime = nowMs;
      if (!loaderFinished && dtMs > 1 && dtMs < 100) {
        frameIntervals.push(dtMs);
      }

      if (loaderFinished) {
        scheduleStreaming();
        stepUploadsOneFrame();
      }

      const rawT = tRef.current;
      const k = wrapIndex(Math.floor(rawT));
      const f = rawT - Math.floor(rawT);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(mainProg);
      gl.bindVertexArray(vao);

      gl.uniform2f(uniformLoc.res, canvas.width, canvas.height);
      gl.uniform1f(uniformLoc.f, f);
      gl.uniform1f(uniformLoc.time, (nowMs - startTimeMs) * 0.001);
      gl.uniform1f(uniformLoc.reducedMotion, reducedMotionRef.current ? 1.0 : 0.0);

      for (let layer = 0; layer < 3; layer++) {
        const idx = wrapIndex(k + layer);
        const pic = PICTURES[idx];
        const slot = pickActiveDisplay(idx, nowMs);
        const unitA = layer * 2;
        const unitB = layer * 2 + 1;

        gl.activeTexture(gl.TEXTURE0 + unitA);
        gl.bindTexture(gl.TEXTURE_2D, slot.texA);
        gl.activeTexture(gl.TEXTURE0 + unitB);
        gl.bindTexture(gl.TEXTURE_2D, slot.texB);

        const locs = uniformLoc.layers[layer];
        gl.uniform1i(locs.texA, unitA);
        gl.uniform1i(locs.texB, unitB);
        gl.uniform1f(locs.sizeA, slot.sizeA);
        gl.uniform1f(locs.sizeB, slot.sizeB);
        gl.uniform1f(locs.blend, slot.blend);

        if (pic.water) {
          gl.uniform4f(
            locs.water,
            1.0,
            pic.water.top,
            pic.water.halfWidth,
            pic.water.widening
          );
        } else {
          gl.uniform4f(locs.water, 0.0, 0.0, 0.0, 0.0);
        }
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      initialAbort.abort();
      for (const req of inFlight.values()) req.controller.abort();
      inFlight.clear();
      for (const job of uploadQueue) job.bitmap.close();
      uploadQueue.length = 0;
      for (const st of picStates) {
        if (st.tex512) gl.deleteTexture(st.tex512);
        if (st.midTex) gl.deleteTexture(st.midTex.tex);
        if (st.sharpTex && st.sharpTex.size !== 4096) {
          gl.deleteTexture(st.sharpTex.tex);
        }
      }
      for (const t of pool4096) gl.deleteTexture(t);
      gl.deleteTexture(blankTex);
      if (mipFbo) gl.deleteFramebuffer(mipFbo);
      if (vao) gl.deleteVertexArray(vao);
      gl.deleteProgram(mainProg);
      gl.deleteProgram(dsProg);
    };
  }, [onFatalError, onInitialReady, onLoadProgress, speedRef, tRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Continuous golden-hour architectural photograph dive through AERIS Sky Homes"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        backgroundColor: "#0d1420",
        zIndex: 0,
        touchAction: "none",
      }}
    />
  );
}
