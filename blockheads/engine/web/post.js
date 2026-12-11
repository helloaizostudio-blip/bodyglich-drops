// Post-process: HDR scene RT (alpha = pop mask) -> bloom on pop -> composite (desaturate, tonemap, vignette, grain, whip blur).
import * as THREE from 'three';
import { FXU, FX_LAYER } from './fx.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Post {
  constructor(renderer, W, H, o = {}) {
    this.r = renderer; this.W = W; this.H = H;
    const rtOpts = { type: THREE.HalfFloatType, depthBuffer: true, samples: o.msaa ?? 4 };
    this.rt = new THREE.WebGLRenderTarget(W, H, rtOpts);
    this.rt.depthTexture = new THREE.DepthTexture(W, H);
    this.rt.depthTexture.type = THREE.UnsignedIntType;
    const fw = Math.round(W / 2), fh = Math.round(H / 2);
    this.fxRT = new THREE.WebGLRenderTarget(fw, fh, { type: THREE.HalfFloatType, depthBuffer: false });
    FXU.res.value.set(fw, fh); FXU.tDepth.value = this.rt.depthTexture;
    const bw = Math.max(1, Math.round(W / 4)), bh = Math.max(1, Math.round(H / 4));
    this.bA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false });
    this.bB = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);

    this.bright = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, tFx: { value: null }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, thr: { value: 0.55 } },
      vertexShader: VS,
      fragmentShader: `uniform sampler2D tScene; uniform sampler2D tFx; uniform vec2 texel; uniform float thr; varying vec2 vUv;
        vec3 tap(vec2 o){ vec4 s = texture2D(tScene, vUv + o*texel); float l = max(max(s.r,s.g),s.b); return s.rgb * s.a * smoothstep(thr, thr+0.6, l); }
        void main(){ vec3 c = tap(vec2(-1.5,-1.5))+tap(vec2(1.5,-1.5))+tap(vec2(-1.5,1.5))+tap(vec2(1.5,1.5)); gl_FragColor = vec4(c*0.25 + texture2D(tFx, vUv).rgb*0.5,1.0); }`,
      depthTest: false, depthWrite: false,
    });
    this.blur = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, dir: { value: new THREE.Vector2() } },
      vertexShader: VS,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tSrc, vUv).rgb*0.227;
          c += (texture2D(tSrc, vUv+dir*1.38).rgb + texture2D(tSrc, vUv-dir*1.38).rgb)*0.316;
          c += (texture2D(tSrc, vUv+dir*3.23).rgb + texture2D(tSrc, vUv-dir*3.23).rgb)*0.07;
          gl_FragColor = vec4(c,1.0); }`,
      depthTest: false, depthWrite: false,
    });
    this.comp = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null }, tBloom: { value: null }, res: { value: new THREE.Vector2(W, H) }, seed: { value: 0 },
        exposure: { value: 1.0 }, vignette: { value: 0.35 }, grain: { value: 0.035 }, bloomStr: { value: 0.9 }, sat: { value: 1.25 },
        greyTint: { value: new THREE.Vector3(1, 1, 1) }, greyContrast: { value: 1.08 }, greyLift: { value: 0.0 }, blurDir: { value: new THREE.Vector2() },
        flash: { value: 0 }, tFx: { value: null }, fxStr: { value: 1 }, tint: { value: new THREE.Vector3(1, 0, 0) }, tintAmt: { value: 0 }, flashColor: { value: new THREE.Vector3(1, 1, 1) },
      },
      vertexShader: VS,
      fragmentShader: `uniform sampler2D tScene, tBloom, tFx; uniform vec2 res, blurDir; uniform float seed, exposure, vignette, grain, bloomStr, sat, greyContrast, greyLift, flash, fxStr, tintAmt; uniform vec3 greyTint, tint, flashColor; varying vec2 vUv;
        vec3 aces(vec3 x){ const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }
        float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32+seed); return fract(p.x*p.y); }
        vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
        void main(){
          vec4 s;
          if (dot(blurDir, blurDir) > 1e-7) { s = vec4(0.0); for (int i=0;i<14;i++){ float k = float(i)/13.0-0.5; s += texture2D(tScene, vUv + blurDir*k); } s /= 14.0; }
          else s = texture2D(tScene, vUv);
          vec3 tm = aces(s.rgb * exposure);
          float l = dot(tm, vec3(0.2126, 0.7152, 0.0722));
          float lg = clamp((l - 0.5) * greyContrast + 0.5 + greyLift, 0.0, 1.0);
          vec3 grey = vec3(lg) * greyTint;
          vec3 colr = clamp(mix(vec3(l), tm, sat), 0.0, 1.0);
          float pop = clamp(s.a, 0.0, 1.0);
          vec3 col = mix(grey, colr, pop);
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(col, (lum * 1.35 + 0.06) * tint, tintAmt);
          col += texture2D(tFx, vUv + blurDir * 0.0).rgb * fxStr;
          col += texture2D(tBloom, vUv).rgb * bloomStr;
          vec2 d = (vUv - 0.5) * vec2(res.x / res.y, 1.0);
          col *= mix(1.0, smoothstep(0.95, 0.2, length(d) * 1.25), vignette);
          col = mix(col, flashColor, flash);
          vec3 o = toSRGB(clamp(col, 0.0, 1.0));
          o += (hash(vUv * res) - 0.5) * grain;
          gl_FragColor = vec4(o, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam); }
  render(scene, camera, o) {
    const r = this.r;
    camera.layers.set(0);
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera);
    // FX pass (layer 1) into additive buffer, depth-tested against the scene depth texture
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    camera.layers.set(FX_LAYER);
    const fog = scene.fog; scene.fog = null;
    r.setRenderTarget(this.fxRT); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, camera);
    scene.fog = fog; camera.layers.set(0); r.shadowMap.autoUpdate = auto;
    if (o.clearColor) r.setClearColor(o.clearColor, 0);
    const U = this.comp.uniforms;
    if (o.bloom > 0) {
      this.bright.uniforms.tScene.value = this.rt.texture; this.bright.uniforms.tFx.value = this.fxRT.texture; this.pass(this.bright, this.bA);
      const bw = this.bA.width, bh = this.bA.height;
      for (let i = 0; i < 2; i++) {
        this.blur.uniforms.tSrc.value = this.bA.texture; this.blur.uniforms.dir.value.set((1 + i) / bw, 0); this.pass(this.blur, this.bB);
        this.blur.uniforms.tSrc.value = this.bB.texture; this.blur.uniforms.dir.value.set(0, (1 + i) / bh); this.pass(this.blur, this.bA);
      }
    }
    U.tScene.value = this.rt.texture; U.tBloom.value = this.bA.texture;
    U.bloomStr.value = o.bloom; U.exposure.value = o.exposure; U.vignette.value = o.vignette; U.grain.value = o.grain; U.sat.value = o.sat;
    U.greyTint.value.set(...o.greyTint); U.greyContrast.value = o.greyContrast; U.greyLift.value = o.greyLift; U.seed.value = o.seed; U.flash.value = o.flash || 0;
    U.blurDir.value.set(o.blur[0], o.blur[1]);
    U.tFx.value = this.fxRT.texture; U.fxStr.value = o.fxStr ?? 1;
    const tc = o.tint || [1, 0, 0]; U.tint.value.set(tc[0], tc[1], tc[2]); U.tintAmt.value = o.tintAmt || 0;
    const fc = o.flashColor || [1, 1, 1]; U.flashColor.value.set(fc[0], fc[1], fc[2]);
    this.pass(this.comp, null);
  }
}
