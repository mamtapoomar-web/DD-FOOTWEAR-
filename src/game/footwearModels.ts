import * as THREE from 'three';
import type { FootwearItem } from './types';

/**
 * Builds a composite multi-part 3D shoe display model pivoted at bottom-center (y = 0).
 */
export function buildShoeDisplayModel(item: FootwearItem, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: item.primaryColor,
    roughness: item.category === 'shoes' ? 0.28 : 0.62,
    metalness: item.category === 'shoes' ? 0.18 : 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: item.accentColor,
    roughness: 0.35,
    metalness: item.category === 'sandals' || item.category === 'shoes' ? 0.55 : 0.1,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: item.soleColor,
    roughness: 0.82,
    metalness: 0.02,
  });

  // Base sole sculpted with rounded box + heel
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.42), soleMat);
  sole.position.set(0, 0.0225, 0);
  sole.castShadow = true;
  group.add(sole);

  const toeCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.045, 14),
    soleMat,
  );
  toeCap.position.set(0, 0.0225, 0.19);
  group.add(toeCap);

  const heelCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.045, 14),
    soleMat,
  );
  heelCap.position.set(0, 0.0225, -0.18);
  group.add(heelCap);

  if (item.category === 'sneakers') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.36), primaryMat);
    body.position.set(0, 0.095, -0.02);
    group.add(body);

    const toe = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      primaryMat,
    );
    toe.scale.set(0.92, 0.85, 1.35);
    toe.position.set(0, 0.045, 0.14);
    group.add(toe);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.078, 0.09, 14), accentMat);
    collar.position.set(0, 0.165, -0.12);
    group.add(collar);

    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.032, 0.2), accentMat);
    stripeL.position.set(0.076, 0.095, 0.02);
    stripeL.rotation.x = 0.2;
    group.add(stripeL);

    const stripeR = stripeL.clone();
    stripeR.position.x = -0.076;
    group.add(stripeR);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.04), accentMat);
    tongue.position.set(0, 0.175, -0.01);
    tongue.rotation.x = -0.35;
    group.add(tongue);
  } else if (item.category === 'shoes') {
    const heelBlock = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.035, 0.1), soleMat);
    heelBlock.position.set(0, 0.0175, -0.15);
    group.add(heelBlock);

    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.09, 0.3), primaryMat);
    vamp.position.set(0, 0.085, 0);
    group.add(vamp);

    const toe = new THREE.Mesh(
      new THREE.SphereGeometry(0.076, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      primaryMat,
    );
    toe.scale.set(0.95, 0.72, 1.65);
    toe.position.set(0, 0.042, 0.12);
    group.add(toe);

    const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 16), accentMat);
    buckle.rotation.x = Math.PI / 2;
    buckle.position.set(0, 0.132, 0.02);
    group.add(buckle);

    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.074, 0.07, 12), primaryMat);
    back.position.set(0, 0.12, -0.13);
    group.add(back);
  } else if (item.category === 'sandals') {
    const heelPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.085, 12), soleMat);
    heelPost.position.set(0, 0.042, -0.16);
    group.add(heelPost);
    sole.position.y = 0.072;
    sole.rotation.x = 0.14;
    toeCap.position.y = 0.036;
    heelCap.position.y = 0.095;

    const frontStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.015, 8, 16, Math.PI),
      primaryMat,
    );
    frontStrap.position.set(0, 0.068, 0.12);
    group.add(frontStrap);

    const midStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.013, 8, 16, Math.PI),
      accentMat,
    );
    midStrap.position.set(0, 0.098, 0.01);
    midStrap.rotation.y = 0.18;
    group.add(midStrap);

    const ankleStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.012, 8, 16),
      primaryMat,
    );
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.set(0, 0.21, -0.11);
    group.add(ankleStrap);

    const heelBack = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.022), accentMat);
    heelBack.position.set(0, 0.155, -0.175);
    group.add(heelBack);
  } else {
    // slippers / contoured slides
    const insole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.022, 0.39), accentMat);
    insole.position.set(0, 0.048, 0);
    group.add(insole);

    const archStrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.082, 0.16, 16, 1, false, 0, Math.PI),
      primaryMat,
    );
    archStrap.rotation.z = Math.PI / 2;
    archStrap.position.set(0, 0.055, 0.04);
    group.add(archStrap);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.035, 16, 1, false, 0, Math.PI),
      accentMat,
    );
    band.rotation.z = Math.PI / 2;
    band.position.set(0, 0.055, 0.04);
    group.add(band);
  }

  group.scale.setScalar(scale);
  return group;
}
