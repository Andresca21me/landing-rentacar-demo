import * as THREE from 'three';

/**
 * Partículas de humo como billboards instanciados.
 * Modo normal: bocanadas que salen de los exostos.
 * Modo `ground`: capas grandes de niebla a ras de piso.
 */
export class Smoke {
  constructor({ count = 150, texture, ground = false }) {
    this.count = count;
    this.texture = texture;
    this.ground = ground;
    this.cursor = 0;
    this.acc = 0;

    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.getAttribute('position'));
    geo.setAttribute('uv', base.getAttribute('uv'));
    geo.instanceCount = count;

    this.iPos = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.iSize = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    this.iAlpha = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    this.iRot = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    [this.iPos, this.iSize, this.iAlpha, this.iRot].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('iPos', this.iPos);
    geo.setAttribute('iSize', this.iSize);
    geo.setAttribute('iAlpha', this.iAlpha);
    geo.setAttribute('iRot', this.iRot);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: texture },
        uCold: { value: new THREE.Color(ground ? '#7b8796' : '#9aa6b4') },
        uRed: { value: new THREE.Color('#D62929') },
        uRedMix: { value: 0.3 },
        uFog: { value: 0.045 },
        uGain: { value: ground ? 0.5 : 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 iPos; attribute float iSize; attribute float iAlpha; attribute float iRot;
        varying vec2 vUv; varying float vAlpha; varying float vFog; varying float vH; varying float vWY;
        uniform float uFog;
        void main(){
          vUv = uv; vAlpha = iAlpha; vH = iPos.y;
          vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
          float c = cos(iRot), s = sin(iRot);
          vec2 q = vec2(c*position.x - s*position.y, s*position.x + c*position.y);
          mv.xy += q * iSize;
          vWY = iPos.y + (transpose(mat3(viewMatrix)) * vec3(q * iSize, 0.0)).y;
          float d = length(mv.xyz);
          vFog = exp(-uFog*uFog*d*d) * smoothstep(0.5, 1.8, d);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec3 uCold; uniform vec3 uRed; uniform float uRedMix; uniform float uGain;
        varying vec2 vUv; varying float vAlpha; varying float vFog; varying float vH; varying float vWY;
        void main(){
          float a = texture2D(uMap, vUv).a * vAlpha * vFog * smoothstep(0.0, 0.45, vWY);
          if (a < 0.002) discard;
          float lowRed = uRedMix * smoothstep(1.2, 0.1, vH);
          vec3 col = mix(uCold, uRed, lowRed) * uGain;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;

    this.p = Array.from({ length: count }, () => ({
      pos: new THREE.Vector3(0, -50, 0), vel: new THREE.Vector3(), age: 1, life: 1,
      s0: 0.2, s1: 1, rot: 0, rv: 0, a: 0, alive: false,
    }));

    if (ground) this.seedGround();
  }

  emit(origin, amount, dt, go = 0) {
    this.acc += amount * 38 * dt;
    while (this.acc >= 1) {
      this.acc -= 1;
      const q = this.p[this.cursor];
      this.cursor = (this.cursor + 1) % this.count;
      q.alive = true;
      q.age = 0;
      q.life = 2.2 + Math.random() * 1.8;
      q.pos.copy(origin);
      q.vel.set((Math.random() - 0.5) * 0.25, 0.08 + Math.random() * 0.18, -(0.6 + Math.random() * 0.7) * (1 + go * 2.5));
      q.s0 = 0.12 + Math.random() * 0.1;
      q.s1 = 0.9 + Math.random() * 0.8 + go * 1.0;
      q.rot = Math.random() * Math.PI * 2;
      q.rv = (Math.random() - 0.5) * 0.6;
      q.a = 0.22 + Math.random() * 0.2;
    }
  }

  update(dt, camera, redMix = 0.3) {
    this.material.uniforms.uRedMix.value = redMix;
    for (let i = 0; i < this.count; i++) {
      const q = this.p[i];
      if (q.alive) {
        q.age += dt;
        if (q.age >= q.life) q.alive = false;
        q.vel.multiplyScalar(1 - 0.9 * dt);
        q.vel.y += 0.05 * dt;
        q.pos.addScaledVector(q.vel, dt);
        if (q.pos.y < 0.05) q.pos.y = 0.05;
        q.rot += q.rv * dt;
      }
      const t = q.alive ? q.age / q.life : 1;
      const alpha = q.alive ? q.a * Math.min(1, t * 6) * Math.pow(1 - t, 1.4) : 0;
      const size = q.s0 + (q.s1 - q.s0) * (1 - Math.pow(1 - t, 2));
      this.iPos.setXYZ(i, q.pos.x, q.pos.y, q.pos.z);
      this.iSize.setX(i, size);
      this.iAlpha.setX(i, alpha);
      this.iRot.setX(i, q.rot);
    }
    this.iPos.needsUpdate = this.iSize.needsUpdate = this.iAlpha.needsUpdate = this.iRot.needsUpdate = true;
  }

  seedGround() {
    this.p.forEach((q, i) => {
      q.alive = true;
      q.pos.set((Math.random() - 0.5) * 18, 0.25 + Math.random() * 0.5, -12 + Math.random() * 34);
      q.vel.set((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.5) * 0.08);
      q.s1 = 4 + Math.random() * 4;
      q.rot = Math.random() * 6.28;
      q.rv = (Math.random() - 0.5) * 0.05;
      q.a = 0.18 + Math.random() * 0.14;
      q.phase = i * 1.7;
    });
  }

  updateGround(dt, time) {
    for (let i = 0; i < this.count; i++) {
      const q = this.p[i];
      q.pos.addScaledVector(q.vel, dt);
      if (q.pos.x > 9) q.pos.x = -9;
      if (q.pos.x < -9) q.pos.x = 9;
      q.rot += q.rv * dt;
      const breathe = 0.75 + 0.25 * Math.sin(time * 0.3 + q.phase);
      this.iPos.setXYZ(i, q.pos.x, q.pos.y, q.pos.z);
      this.iSize.setX(i, q.s1);
      this.iAlpha.setX(i, q.a * breathe);
      this.iRot.setX(i, q.rot);
    }
    this.iPos.needsUpdate = this.iSize.needsUpdate = this.iAlpha.needsUpdate = this.iRot.needsUpdate = true;
  }
}
