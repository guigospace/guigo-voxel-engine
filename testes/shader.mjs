// Confere que o onBeforeCompile de materials() acha todos os trechos nos shaders do Three instalado
// (se um chunk mudar de nome, o ruído por voxel some sem erro; este teste pega isso).
//   node testes/shader.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { materials } from '../src/index.js';

console.log('three r' + THREE.REVISION);
const [standard, basic] = materials(0.1, 0.04);
const casos = [['MeshStandardMaterial', standard, THREE.ShaderLib.physical], ['MeshBasicMaterial', basic, THREE.ShaderLib.basic]];
for (const [nome, mat, lib] of casos) {
  const sh = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  const antes = { v: sh.vertexShader, f: sh.fragmentShader };
  mat.onBeforeCompile(sh, null);
  assert.ok(sh.uniforms.uTamVoxel && sh.uniforms.uRuidoVoxel, nome + ': uniforms');
  assert.notEqual(sh.vertexShader, antes.v, nome + ': vertex não mudou');
  assert.ok(sh.vertexShader.includes('varying vec3 vPosVoxel;'), nome + ': varying no vertex (#include <common>)');
  assert.ok(sh.vertexShader.includes('vPosVoxel = position;'), nome + ': atribuição no vertex (#include <begin_vertex>)');
  assert.ok(sh.fragmentShader.includes('uniform float uRuidoVoxel;'), nome + ': uniforms no fragment (#include <common>)');
  assert.ok(sh.fragmentShader.includes('diffuseColor.rgb *='), nome + ': ruído no fragment (#include <color_fragment>)');
  assert.ok(sh.fragmentShader.indexOf('celVoxel') > sh.fragmentShader.indexOf('#include <color_fragment>'), nome + ': ordem');
  // o ruído tem de ser aplicado exatamente uma vez
  assert.equal(sh.fragmentShader.split('celVoxel = floor').length - 1, 1, nome + ': uma aplicação');
  console.log('ok -', nome);
}
