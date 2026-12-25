// 대문의 3D 배경: 떠 있는 섬, 별나무, 놀고 있는 모찌와 친구들
import { stage, ground, dress, starTree, motes, clock, GEO, clay, mesh, T } from './kit3d.js';
import { mochi3d, pal3d, hop, mood, blink } from './cast3d.js';
export function titleScene(canvas, hat) {
  const st = stage(canvas, 'meadow'), blobs = [[0, 0, 10], [-3, -13, 9], [6, -8, 6]], route = [[0, 9], [0, 2], [-2, -6], [-3, -12]], land = ground(blobs, route, 3, [[0, 2, 6], [-3, -13, 5]]);
  const { vc } = dress(st, { blobs, route, land, seed: 4, trees: 12, rich: 1.2, clear: [[0, 3, 4.4], [-3, -13, 5], [5.5, -6, 3], [-5.5, -3, 3]] });
  const tree = starTree(); tree.position.set(-2.2, land.y(-3, -13) - .3, -14); tree.scale.setScalar(.92); st.scene.add(tree);
  for (const [x, z, a, w, r] of [[5.6, -6, -.5, '#fff3df', '#ff7f8f'], [-6, -3.4, .6, '#fff8ea', '#ffb84d']]) { const h = mesh(GEO.house(w, r), vc({ rough: .7 }), x, land.y(x, z), z); h.rotation.y = a; h.scale.setScalar(.95); st.scene.add(h); }
  const hero = mochi3d(hat, { weapon: 'star' }); hero.position.set(0, land.y(0, 3.4), 3.4); hero.scale.setScalar(1.12); st.scene.add(hero);
  const pals = [['cat', -2.7, 2.2, .5], ['berry', 2.7, 2.5, -.5], ['frog', 2.2, -.6, -.3], ['owl', -2.4, -.8, .3]].map(([k, x, z, a], i) => { const o = pal3d(k); o.position.set(x, land.y(x, z), z); o.rotation.y = a; o.scale.setScalar(.86); st.scene.add(o); return { o, y: o.position.y, i }; });
  st.scene.add(motes(110, st.m.mote, [26, 10, 34], .13)); let t = 0, cheer = 0, off = false;
  const frame = dt => {
    t += dt; clock.value = t; const k = Math.sin(t * .22); st.cam.position.set(k * 2.4, 4.6 + Math.sin(t * .31) * .3, 15.6); st.cam.lookAt(k * .5, -.55, 0); st.look(0, 0, 0);
    cheer = Math.max(0, cheer - dt); hop(hero, t, 0, cheer ? Math.abs(Math.sin(cheer * 7)) * .8 : 0); hero.rotation.y = k * .25 + (cheer ? (1.4 - cheer) * 4.5 : 0); if (!cheer && hero.userData.closed) mood(hero, 'happy');
    for (const p of pals) { const b = Math.max(0, Math.sin(t * 2.1 + p.i * 1.7)); p.o.position.y = p.y + b * .22; p.o.scale.set(.86, .86 * (.96 + b * .08), .86); blink(p.o, t); }
    tree.userData.star.rotation.y = t * .8; tree.userData.halo.material.opacity = .3 + Math.sin(t * 2) * .08; tree.userData.fruit.forEach((f, i) => { f.rotation.y = t + i; });
  };
  return { st, frame, size: st.size, poke() { cheer = 1.4; mood(hero, 'joy'); }, dispose: () => { if (!off) { off = true; st.dispose(); } } };
}
