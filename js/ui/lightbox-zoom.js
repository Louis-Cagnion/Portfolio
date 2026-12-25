/*
Zoom et déplacement de l'image dans l'écran de l'agrandissement (lightbox.js) : molette,
boutons, glisser, double clic ou double toucher, pincement, et balayage quand l'image est
ajustée. L'écran garde sa taille : seules la taille et la position de l'image changent. Les
événements d'une vidéo de l'écran sont laissés à ses commandes natives.
*/

const PIXEL_RATIO = 0.5; // zoom maximal : 0,5 pixel CSS par pixel d'image
const MIN_CEILING = 2; // le maximum vaut au moins deux fois l'image ajustée
const DOUBLE_ZOOM = 2;
const EPSILON = 0.001;
const WHEEL_SPEED = 0.002;
const PINCH_SPEED = 0.01; // pavé tactile : ctrlKey et petits deltas
const PINCH_MAX_DELTA = 30; // borne Ctrl+molette, dont le cran vaut une centaine
const LINE_HEIGHT = 16;
const TAP_SLOP = 10;
const TAP_MS = 300;
const DOUBLE_TAP_GAP = 40;
const SWIPE_MIN = 50;
const SWIPE_SLOPE = 1.5;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const onVideo = (event) => event.target.localName === 'video';

/**
 * @brief Sens d'un balayage horizontal.
 *
 * @param {{ x: number, y: number }} from point de départ, en pixels CSS
 * @param {{ x: number, y: number }} to point d'arrivée
 *
 * @returns {-1 | 0 | 1} 1 vers la gauche (média suivant), -1 vers la droite, 0 sinon
 */
export function swipeStep(from, to) {
  const dx = to.x - from.x;
  if (Math.abs(dx) <= SWIPE_MIN || Math.abs(dx) <= SWIPE_SLOPE * Math.abs(to.y - from.y))
    return 0;
  return dx < 0 ? 1 : -1;
}

/**
 * @brief Position sur un axe : image plus petite que l'écran centrée, sinon bords tenus.
 *
 * @param {number} at position voulue du bord de l'image
 * @param {number} size taille affichée de l'image
 * @param {number} room taille de l'écran
 *
 * @returns {number} position retenue
 */
const hold = (at, size, room) => (
  size <= room ? (room - size) / 2 : clamp(at, room - size, 0)
);

/**
 * @brief État du zoom d'une image dans son écran et ses opérations.
 *
 * createView(stage, img, update) -> { zoomAt, pan, reset, layout, isZoomed }
 *
 * @param {HTMLElement} stage écran de taille fixe
 * @param {HTMLImageElement} img image placée dedans
 * @param {(state: object) => void} update appelé après chaque changement avec les booléens
 * `atMin` et `atMax`
 *
 * @returns {object} opérations ; points et déplacements en pixels CSS de l'écran
 */
function createView(stage, img, update) {
  let scale = 1;
  let x = 0;
  let y = 0;
  let shown = null; // tailles du dernier placement, pour garder le centre au redimensionnement

  /* Image ajustée dans l'écran, et zoom maximal ; null tant que rien n'est mesurable. */
  const measure = () => {
    const { naturalWidth, naturalHeight } = img;
    const { clientWidth: width, clientHeight: height } = stage;
    if (!naturalWidth || !naturalHeight || !width || !height) return null;
    const ratio = Math.min(width / naturalWidth, height / naturalHeight);
    const base = { width: naturalWidth * ratio, height: naturalHeight * ratio };
    const max = Math.max(MIN_CEILING, (naturalWidth * PIXEL_RATIO) / base.width);
    return { width, height, base, max };
  };

  const place = (size) => {
    const width = size.base.width * scale;
    const height = size.base.height * scale;
    x = hold(x, width, size.width);
    y = hold(y, height, size.height);
    img.style.width = `${width}px`;
    img.style.height = `${height}px`;
    img.style.transform = `translate(${x}px, ${y}px)`;
    shown = { width, height, roomWidth: size.width, roomHeight: size.height };
    const zoomed = scale > 1 + EPSILON;
    stage.classList.toggle('zoomed', zoomed);
    update({ atMin: !zoomed, atMax: scale >= size.max - EPSILON });
  };

  /* Zoom qui laisse en place le point de l'image situé sous (px, py). */
  const zoomTo = (next, px, py) => {
    const size = measure();
    if (!size) return;
    const target = clamp(next, 1, size.max);
    const factor = target / scale;
    x = (px ?? size.width / 2) - ((px ?? size.width / 2) - x) * factor;
    y = (py ?? size.height / 2) - ((py ?? size.height / 2) - y) * factor;
    scale = target;
    place(size);
  };

  return {
    zoomAt: (factor, px, py) => zoomTo(scale * factor, px, py),
    toggle: (px, py) => zoomTo(scale > 1 + EPSILON ? 1 : DOUBLE_ZOOM, px, py),
    isZoomed: () => scale > 1 + EPSILON,
    pan(dx, dy) {
      const size = measure();
      if (!size) return;
      x += dx;
      y += dy;
      place(size);
    },
    reset() {
      scale = 1;
      x = 0;
      y = 0;
      shown = null;
      stage.classList.remove('zoomed');
      const size = measure();
      if (size) place(size);
    },
    layout() {
      const size = measure();
      if (!size) return;
      scale = clamp(scale, 1, size.max);
      if (shown) {
        const centerX = (shown.roomWidth / 2 - x) / shown.width;
        const centerY = (shown.roomHeight / 2 - y) / shown.height;
        x = size.width / 2 - centerX * size.base.width * scale;
        y = size.height / 2 - centerY * size.base.height * scale;
      }
      place(size);
    },
  };
}

/**
 * @brief Molette et pavé tactile : zoom vers le point sous le pointeur, page immobile.
 *
 * @param {HTMLElement} stage écran
 * @param {ReturnType<typeof createView>} view zoom piloté
 */
function bindWheel(stage, view) {
  stage.addEventListener('wheel', (event) => {
    if (onVideo(event)) return;
    event.preventDefault();
    const unit = [1, LINE_HEIGHT, stage.clientHeight][event.deltaMode];
    let delta = event.deltaY * unit;
    if (event.ctrlKey) delta = clamp(delta, -PINCH_MAX_DELTA, PINCH_MAX_DELTA);
    const speed = event.ctrlKey ? PINCH_SPEED : WHEEL_SPEED;
    const box = stage.getBoundingClientRect();
    view.zoomAt(Math.exp(-delta * speed), event.clientX - box.left, event.clientY - box.top);
  }, { passive: false });
}

/**
 * @brief Glisser, double clic ou double toucher, pincement et balayage.
 *
 * @param {HTMLElement} stage écran
 * @param {ReturnType<typeof createView>} view zoom piloté
 * @param {(step: -1 | 1) => void} swipe appelé par un balayage sur l'image ajustée
 */
function bindPointers(stage, view, swipe) {
  const pointers = new Map();
  let gesture = null; // du premier doigt posé au dernier levé
  let lastTap = null;
  let lastType = 'mouse';
  let dragged = [false, false]; // les deux derniers appuis, pour le double clic

  const point = (event) => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const pair = () => {
    const [a, b] = [...pointers.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      span: Math.hypot(a.x - b.x, a.y - b.y),
    };
  };

  stage.addEventListener('pointerdown', (event) => {
    if (onVideo(event) || event.button !== 0 || pointers.size === 2) return;
    lastType = event.pointerType;
    const at = point(event);
    if (!pointers.size)
      gesture = { from: at, at: event.timeStamp, moved: false, pinched: false };
    else gesture.pinched = true;
    pointers.set(event.pointerId, at);
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener('pointermove', (event) => {
    const before = pointers.get(event.pointerId);
    if (!before) return;
    const at = point(event);
    if (Math.hypot(at.x - gesture.from.x, at.y - gesture.from.y) > TAP_SLOP)
      gesture.moved = true;
    if (pointers.size === 1) {
      pointers.set(event.pointerId, at);
      if (view.isZoomed()) view.pan(at.x - before.x, at.y - before.y);
      return;
    }
    const old = pair();
    pointers.set(event.pointerId, at);
    const now = pair();
    if (old.span) view.zoomAt(now.span / old.span, old.x, old.y);
    view.pan(now.x - old.x, now.y - old.y);
  });

  /* Dernier doigt levé : balayage, ou second toucher d'un double toucher. */
  const release = (event) => {
    const at = point(event);
    const { from, moved, pinched } = gesture;
    if (event.pointerType !== 'mouse' && !pinched && !view.isZoomed()) {
      const step = swipeStep(from, at);
      if (step) {
        lastTap = null;
        swipe(step);
        return;
      }
    }
    dragged = [dragged[1], moved || pinched];
    if (event.pointerType === 'mouse') return;
    if (moved || pinched || event.timeStamp - gesture.at > TAP_MS) {
      lastTap = null;
      return;
    }
    const second = lastTap
      && event.timeStamp - lastTap.at < TAP_MS
      && Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < DOUBLE_TAP_GAP;
    lastTap = second ? null : { ...at, at: event.timeStamp };
    if (second) view.toggle(at.x, at.y);
  };

  stage.addEventListener('pointerup', (event) => {
    if (!pointers.delete(event.pointerId) || pointers.size) return;
    release(event);
  });
  stage.addEventListener('pointercancel', (event) => {
    pointers.delete(event.pointerId);
    lastTap = null;
  });
  stage.addEventListener('dblclick', (event) => {
    // Au doigt, le double toucher est déjà traité par `release`
    if (onVideo(event) || lastType !== 'mouse' || dragged.some(Boolean)) return;
    const at = point(event);
    view.toggle(at.x, at.y);
  });
}

/**
 * @brief Branche zoom et gestes sur un écran et son image.
 *
 * @param {object} options
 * @param {HTMLElement} options.stage écran de taille fixe
 * @param {HTMLImageElement} options.img image placée dedans
 * @param {(state: object) => void} options.update état du zoom après chaque changement
 * @param {(step: -1 | 1) => void} options.swipe balayage sur l'image ajustée
 *
 * @returns {ReturnType<typeof createView>} zoom piloté
 */
export function bindZoom({ stage, img, update, swipe }) {
  const view = createView(stage, img, update);
  bindWheel(stage, view);
  bindPointers(stage, view, swipe);
  return view;
}
