import * as THREE from 'three';
import type { TimePreset, WeatherMode } from './types';

export interface EnvironmentController {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  stars: THREE.Points;
  rainPoints: THREE.Points;
  breezePoints: THREE.Points;
  update: (
    dt: number,
    hours: number,
    weather: WeatherMode,
    focusX: number,
    focusZ: number,
    elapsed: number,
  ) => number; // returns nightFactor 0..1
}

export const TIME_PRESET_HOURS: Record<TimePreset, number> = {
  morning: 8.5,
  afternoon: 13.5,
  sunset: 17.8,
  night: 22.0,
};

export function createEnvironment(scene: THREE.Scene, isSoftwareGl: boolean): EnvironmentController {
  const skyColor = new THREE.Color('#8ec5f0');
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2('#8ec5f0', 0.0052);

  // Key Directional Sun/Moon Light
  const sunLight = new THREE.DirectionalLight('#fff4dc', 2.4);
  sunLight.position.set(42, 65, 36);
  sunLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 180;
    const d = 58;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
  }
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool Sky / Warm Ground Hemisphere Fill
  const hemiLight = new THREE.HemisphereLight('#a9d5ff', '#8c6f52', 0.9);
  scene.add(hemiLight);

  // Soft opposite Rim Light for strong silhouette separation
  const rimLight = new THREE.DirectionalLight('#c4e0ff', 0.55);
  rimLight.position.set(-40, 28, -40);
  scene.add(rimLight);

  // Starfield dome for night sky
  const starCount = 320;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 180;
    starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPositions[i * 3 + 1] = Math.cos(phi) * r + 12;
    starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#f8fafc',
    size: 1.4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Rain streaks particle field (wrapped around camera focus)
  const rainCount = 900;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 56;
    rainPositions[i * 3 + 1] = Math.random() * 28;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 56;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: '#bae6fd',
    size: 0.22,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.frustumCulled = false;
  scene.add(rainPoints);

  // Golden breeze floating petals/pollen
  const breezeCount = 160;
  const breezePositions = new Float32Array(breezeCount * 3);
  for (let i = 0; i < breezeCount; i++) {
    breezePositions[i * 3] = (Math.random() - 0.5) * 46;
    breezePositions[i * 3 + 1] = 0.8 + Math.random() * 11;
    breezePositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
  }
  const breezeGeo = new THREE.BufferGeometry();
  breezeGeo.setAttribute('position', new THREE.BufferAttribute(breezePositions, 3));
  const breezeMat = new THREE.PointsMaterial({
    color: '#fcd34d',
    size: 0.28,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const breezePoints = new THREE.Points(breezeGeo, breezeMat);
  breezePoints.frustumCulled = false;
  scene.add(breezePoints);

  // Pre-allocated color helpers (zero GC in loop)
  const _daySky = new THREE.Color('#8ec5f0');
  const _morningSky = new THREE.Color('#f7c99f');
  const _sunsetSky = new THREE.Color('#e87c5d');
  const _nightSky = new THREE.Color('#13192b');
  const _rainTint = new THREE.Color('#5a6b7d');
  const _targetSky = new THREE.Color();
  const _sunDay = new THREE.Color('#fff5e0');
  const _sunSet = new THREE.Color('#ff9d57');
  const _moon = new THREE.Color('#9dbbff');

  const update = (
    dt: number,
    hours: number,
    weather: WeatherMode,
    focusX: number,
    focusZ: number,
    elapsed: number,
  ): number => {
    const h = ((hours % 24) + 24) % 24;

    let nightFactor = 0;
    if (h >= 6 && h < 9.5) {
      const t = (h - 6) / 3.5;
      _targetSky.copy(_morningSky).lerp(_daySky, t);
      sunLight.color.copy(_sunSet).lerp(_sunDay, t);
      sunLight.intensity = 1.6 + t * 0.9;
      hemiLight.intensity = 0.72 + t * 0.25;
      nightFactor = (1 - t) * 0.4;
    } else if (h >= 9.5 && h < 16.5) {
      _targetSky.copy(_daySky);
      sunLight.color.copy(_sunDay);
      sunLight.intensity = 2.5;
      hemiLight.intensity = 0.95;
      nightFactor = 0;
    } else if (h >= 16.5 && h < 19.5) {
      const t = (h - 16.5) / 3;
      _targetSky.copy(_daySky).lerp(_sunsetSky, Math.min(1, t * 1.4));
      if (t > 0.65) _targetSky.lerp(_nightSky, (t - 0.65) / 0.35);
      sunLight.color.copy(_sunDay).lerp(_sunSet, Math.min(1, t * 1.3));
      sunLight.intensity = 2.5 * (1 - t * 0.72);
      hemiLight.intensity = 0.9 - t * 0.45;
      nightFactor = Math.max(0, (t - 0.2) / 0.8);
    } else {
      _targetSky.copy(_nightSky);
      sunLight.color.copy(_moon);
      sunLight.intensity = 0.75;
      hemiLight.intensity = 0.42;
      nightFactor = 1;
    }

    if (weather === 'rain') {
      _targetSky.lerp(_rainTint, 0.58);
      sunLight.intensity *= 0.55;
      hemiLight.intensity *= 0.82;
    }

    skyColor.lerp(_targetSky, Math.min(1, dt * 4));
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(skyColor);
      scene.fog.density = weather === 'rain' ? 0.0092 : 0.0046;
    }

    // Move sun/moon along natural arc
    const sunAngle = ((h - 6) / 12) * Math.PI;
    const isDay = h >= 6 && h <= 19;
    const elev = isDay ? Math.max(0.2, Math.sin(sunAngle)) : 0.55;
    sunLight.position.set(
      focusX + Math.cos(isDay ? sunAngle : 0.9) * 58,
      elev * 68,
      focusZ + 32,
    );
    sunLight.target.position.set(focusX, 0, focusZ);
    sunLight.target.updateMatrixWorld();

    starMat.opacity = THREE.MathUtils.damp(starMat.opacity, weather === 'rain' ? 0 : nightFactor * 0.9, 4, dt);

    // Rain update
    const targetRainOp = weather === 'rain' ? 0.75 : 0;
    rainMat.opacity = THREE.MathUtils.damp(rainMat.opacity, targetRainOp, 5, dt);
    rainPoints.visible = rainMat.opacity > 0.02;
    if (rainPoints.visible) {
      const arr = rainGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        arr[i * 3 + 1] -= dt * 28;
        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = 28;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
      rainPoints.position.set(focusX, 0, focusZ);
    }

    // Golden breeze update
    const targetBreezeOp = weather === 'breeze' ? 0.85 : 0;
    breezeMat.opacity = THREE.MathUtils.damp(breezeMat.opacity, targetBreezeOp, 5, dt);
    breezePoints.visible = breezeMat.opacity > 0.02;
    if (breezePoints.visible) {
      const arr = breezeGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < breezeCount; i++) {
        arr[i * 3] += dt * (1.8 + Math.sin(elapsed + i) * 0.5);
        arr[i * 3 + 1] += Math.sin(elapsed * 1.6 + i) * dt * 0.45;
        if (arr[i * 3] > 23) arr[i * 3] = -23;
      }
      breezeGeo.attributes.position.needsUpdate = true;
      breezePoints.position.set(focusX, 0, focusZ);
    }

    return nightFactor;
  };

  return {
    sunLight,
    hemiLight,
    rimLight,
    stars,
    rainPoints,
    breezePoints,
    update,
  };
}
