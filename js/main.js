import * as THREE from 'three';
import TWEEN from 'three/addons/libs/tween.module.js';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

import { isConfigured } from './config.js';
import { initAuth, getUser, signOut } from './auth.js';
import { fetchPeople, TIERS } from './data.js';
import { buildLayouts } from './layouts.js';

// ?local loads data/people.csv and skips sign-in — only allowed on a local dev server.
const IS_LOCALHOST = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const LOCAL_MODE = IS_LOCALHOST && new URLSearchParams(location.search).has('local');

const $ = (id) => document.getElementById(id);

let camera, scene, renderer, controls;
let objects = [];
let layouts = {};
let animating = false;

/* ---------------- Views ---------------- */

function showLogin(message) {
  document.body.className = 'view-login';
  $('app').hidden = true;
  $('login').hidden = false;
  const err = $('login-error');
  err.hidden = !message;
  err.textContent = message ?? '';
}

function showApp(user) {
  document.body.className = 'view-app';
  $('login').hidden = true;
  $('app').hidden = false;
  $('user-name').textContent = user?.name ?? 'Local preview';
  const avatar = $('user-avatar');
  if (user?.picture) { avatar.src = user.picture; avatar.hidden = false; }
  $('signout').hidden = !user;
  startVisualisation();
}

function setStatus(text, isError = false) {
  const el = $('status');
  el.textContent = text ?? '';
  el.hidden = !text;
  el.classList.toggle('is-error', isError);
}

/* ---------------- Tiles ---------------- */

function createTile(person) {
  const tile = document.createElement('article');
  tile.className = `tile tier-${person.tier}`;
  tile.title = `${person.name} — Net worth $${person.netWorth.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${TIERS[person.tier].label})`;

  const top = document.createElement('div');
  top.className = 'tile-top';
  const country = document.createElement('span');
  country.textContent = person.country;
  const age = document.createElement('span');
  age.textContent = person.age;
  top.append(country, age);

  const photoWrap = document.createElement('div');
  photoWrap.className = 'tile-photo';
  const img = document.createElement('img');
  img.alt = person.name;
  img.src = person.photo;
  img.draggable = false;
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => {
    photoWrap.classList.add('is-missing');
    photoWrap.textContent = person.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('');
  }, { once: true });
  photoWrap.append(img);

  const name = document.createElement('div');
  name.className = 'tile-name';
  name.textContent = person.name;

  const interest = document.createElement('div');
  interest.className = 'tile-interest';
  interest.textContent = person.interest;

  tile.append(top, photoWrap, name, interest);
  return tile;
}

/* ---------------- Scene ---------------- */

/** Camera distance that keeps the whole 20-column table in view, even on narrow portrait screens. */
function fitDistance() {
  const TABLE_WIDTH = 3000; // 20 columns x 140px + margin
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  return Math.max(3000, TABLE_WIDTH / 2 / (Math.tan(halfFov) * camera.aspect));
}

function initScene() {
  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 20000);
  camera.position.z = fitDistance();
  scene = new THREE.Scene();

  renderer = new CSS3DRenderer();
  renderer.setSize(window.innerWidth, window.innerHeight);
  $('container').append(renderer.domElement);

  controls = new TrackballControls(camera, renderer.domElement);
  controls.minDistance = 500;
  controls.maxDistance = 15000;
  controls.addEventListener('change', render);

  window.addEventListener('resize', onResize);
  $('menu').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-layout]');
    if (btn) transform(btn.dataset.layout);
  });
  animate();
}

function populate(people) {
  objects.forEach((o) => scene.remove(o));
  objects = people.map((person) => {
    const obj = new CSS3DObject(createTile(person));
    obj.position.set(Math.random() * 4000 - 2000, Math.random() * 4000 - 2000, Math.random() * 4000 - 2000);
    scene.add(obj);
    return obj;
  });
  layouts = buildLayouts(objects.length);
}

function transform(name, duration = 2000) {
  const targets = layouts[name];
  if (!targets) return;
  document.querySelectorAll('#menu button').forEach((b) => b.classList.toggle('active', b.dataset.layout === name));

  TWEEN.removeAll();
  objects.forEach((object, i) => {
    const target = targets[i];
    new TWEEN.Tween(object.position)
      .to({ x: target.position.x, y: target.position.y, z: target.position.z }, Math.random() * duration + duration)
      .easing(TWEEN.Easing.Exponential.InOut)
      .start();
    new TWEEN.Tween(object.rotation)
      .to({ x: target.rotation.x, y: target.rotation.y, z: target.rotation.z }, Math.random() * duration + duration)
      .easing(TWEEN.Easing.Exponential.InOut)
      .start();
  });
  new TWEEN.Tween({}).to({}, duration * 2).onUpdate(render).start();
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  controls.handleResize();
  render();
}

function animate() {
  requestAnimationFrame(animate);
  TWEEN.update();
  controls.update();
}

function render() {
  renderer.render(scene, camera);
}

async function startVisualisation() {
  if (animating) return;
  animating = true;
  initScene();
  setStatus(LOCAL_MODE ? 'Loading local data…' : 'Loading data from Google Sheets…');
  try {
    const people = await fetchPeople({ local: LOCAL_MODE });
    if (!people.length) throw new Error('The sheet returned no rows.');
    populate(people);
    setStatus(null);
    transform('table');
  } catch (err) {
    console.error(err);
    setStatus(err.message, true);
  }
}

/* ---------------- Boot ---------------- */

async function boot() {
  $('signout').addEventListener('click', () => {
    signOut();
    location.reload();
  });

  if (LOCAL_MODE) return showApp(null);

  if (!isConfigured()) {
    return showLogin('This site is not configured yet: set CLIENT_ID, API_KEY and SHEET_ID in js/config.js.');
  }

  const existing = getUser();
  if (existing) return showApp(existing);

  showLogin();
  try {
    await initAuth($('google-btn'), (user) => showApp(user));
  } catch (err) {
    showLogin(err.message);
  }
}

boot();
