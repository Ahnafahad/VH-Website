// Batch entry: window.renderSpec(spec) -> PNG data URL. Driven by produce.cjs.
import * as L from './lib.js';
import { badge } from './badges.js';
import { OBJS } from './objs.js';
const BUILDERS = { badge, ...OBJS };
let ready = false;
window.renderSpec = async (spec) => {
  if (!ready) { await L.init(spec.px || 768); ready = true; }
  L.resize(spec.px || 768);
  L.newScene(spec.exposure ?? 1.0, spec.env ?? 0.85);
  const b = BUILDERS[spec.kind]; if (!b) throw new Error('unknown kind ' + spec.kind);
  const root = await b(spec);
  L.fit(root, spec.margin ?? 0.9, spec.dir, spec.fov);
  return L.draw(root);
};
window.done = true;
