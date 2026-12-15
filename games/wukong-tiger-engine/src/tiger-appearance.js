import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";

/** Smooth the fur silhouette lighting with normals from the underlying body, retaining every strand/card. */
export function groomFurNormals(body, fur) {
  if (fur.geometry.userData.groomed) return;
  const geo = fur.geometry, skin = body.geometry;
  const tree = new MeshBVH(skin, { indirect: true });
  const toBody = new THREE.Matrix4().copy(body.matrixWorld).invert().multiply(fur.matrixWorld);
  const toFurNormal = new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().copy(fur.matrixWorld).invert().multiply(body.matrixWorld));
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const bary = new THREE.Vector3(), n = new THREE.Vector3(), temp = new THREE.Vector3(), tangent = new THREE.Vector3();
  const bodyUV = skin.getAttribute("uv"), uv = new THREE.Vector2();
  body.material.map?.updateMatrix();
  const source = skin.getAttribute("normal"), position = geo.getAttribute("position"), original = geo.getAttribute("normal");
  const normals = new Float32Array(position.count * 3), tangents = new Float32Array(position.count * 4);
  const furUV = new Float32Array(position.count * 2);
  const oldTangent = geo.getAttribute("tangent"), hit = {};
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(toBody);
    tree.closestPointToPoint(p, hit);
    const face = hit.faceIndex * 3;
    const ia = skin.index.getX(face), ib = skin.index.getX(face + 1), ic = skin.index.getX(face + 2);
    a.fromBufferAttribute(skin.attributes.position, ia); b.fromBufferAttribute(skin.attributes.position, ib); c.fromBufferAttribute(skin.attributes.position, ic);
    THREE.Triangle.getBarycoord(hit.point, a, b, c, bary);
    n.fromBufferAttribute(source, ia).multiplyScalar(bary.x)
      .addScaledVector(temp.fromBufferAttribute(source, ib), bary.y)
      .addScaledVector(temp.fromBufferAttribute(source, ic), bary.z).applyMatrix3(toFurNormal).normalize();
    if (n.lengthSq() < 0.1) n.fromBufferAttribute(original, i).normalize();
    n.toArray(normals, i * 3);
    uv.set(bodyUV.getX(ia) * bary.x + bodyUV.getX(ib) * bary.y + bodyUV.getX(ic) * bary.z,
      bodyUV.getY(ia) * bary.x + bodyUV.getY(ib) * bary.y + bodyUV.getY(ic) * bary.z);
    if (body.material.map) uv.applyMatrix3(body.material.map.matrix);
    uv.toArray(furUV, i * 2);
    if (oldTangent) {
      tangent.fromBufferAttribute(oldTangent, i).addScaledVector(n, -tangent.dot(n)).normalize();
      if (tangent.lengthSq() < 0.1) tangent.set(0, 1, 0).cross(n).normalize();
      tangent.toArray(tangents, i * 4); tangents[i * 4 + 3] = oldTangent.getW(i);
    }
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("tigerFurUv", new THREE.BufferAttribute(furUV, 2));
  if (oldTangent) geo.setAttribute("tangent", new THREE.BufferAttribute(tangents, 4));
  geo.userData.groomed = true;
}

// Preserve the existing 252k-triangle rig and maps, while separating fur, skin, eye/teeth and metal responses.
export function enhanceTiger(model, renderer, mobile) {
  const anisotropy = Math.min(mobile ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  const seen = new Set();
  let bodyMesh; const furMeshes = [];
  model.updateWorldMatrix(true, true);
  model.traverse((o) => { if (o.isMesh) {
    if (/_Body$/i.test(o.material.name)) bodyMesh = o;
    if (/hair|fur/i.test(o.material.name)) furMeshes.push(o);
  } });
  if (bodyMesh) for (const fur of furMeshes) groomFurNormals(bodyMesh, fur);
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!mat.isMeshStandardMaterial || seen.has(mat)) continue;
      seen.add(mat);
      for (const tex of [mat.map, mat.normalMap, mat.roughnessMap, mat.aoMap]) if (tex) tex.anisotropy = anisotropy;
      const hair = /hair|fur/i.test(mat.name), body = /_Body$/i.test(mat.name);
      const eyes = /FangsEyes/i.test(mat.name), weapon = /Weapon/i.test(mat.name);
      if (mat.alphaTest > 0) mat.alphaToCoverage = true; // MSAA smooths fur/card edges without blended sorting
      if (hair) {
        mat.roughness = 0.78;
        mat.normalScale.set(0.35, 0.35);
        mat.envMapIntensity = 0.85;
        mat.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, { tigerBodyMap: { value: bodyMesh.material.map }, tigerBodyTint: { value: bodyMesh.material.color } });
          shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 tigerFurUv; varying vec2 vTigerFurUv;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTigerFurUv = tigerFurUv;");
          shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tigerBodyMap; uniform vec3 tigerBodyTint; varying vec2 vTigerFurUv;")
            .replace("#include <color_fragment>", "diffuseColor.rgb *= texture2D(tigerBodyMap, vTigerFurUv).rgb * tigerBodyTint;");
          shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>",
            "#include <normal_fragment_maps>\nnormal = normalize(mix(normal * faceDirection, normalize(vNormal), 0.65));");
        };
        mat.customProgramCacheKey = () => "tiger-groom-v2";
      } else if (body) {
        mat.normalScale.set(1.08, 1.08);
        mat.aoMapIntensity = 0.8;
        mat.envMapIntensity = 0.85;
      } else if (eyes) {
        mat.roughness = 0.42;
        mat.normalScale.set(0.72, 0.72);
        mat.envMapIntensity = 1.0;
      } else if (weapon) {
        mat.roughness = 0.82;
        mat.normalScale.set(1.1, 1.1);
        mat.envMapIntensity = 0.9;
      }
      mat.needsUpdate = true;
    }
  });
  return seen.size;
}
