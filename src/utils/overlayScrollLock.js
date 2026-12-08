export const OVERLAY_CONTAINER_SELECTOR =
  '.ant-drawer-content-wrapper, .ant-modal, .ant-select-dropdown, .ant-popover, .ant-popconfirm';

const BACKGROUND_REGION_SELECTOR =
  '.studio-rail, .studio-mobile-header, .studio-mobile-dock, .studio-workspace';

let lockCount = 0;
let savedScrollX = 0;
let savedScrollY = 0;
let savedHtmlStyles = null;
let savedBodyStyles = null;
let savedRegionStates = [];
let lastTouchX = 0;
let lastTouchY = 0;

function getTargetElement(node) {
  if (node instanceof Element) return node;
  return node?.parentElement || null;
}

function canConsumeScroll(targetNode, overlayRoot, deltaX, deltaY) {
  const targetEl = getTargetElement(targetNode);
  if (!targetEl || !overlayRoot) return false;

  const stopAt = overlayRoot.parentElement;
  let el = targetEl;

  while (el && el !== stopAt) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const overflowX = style.overflowX;

    if (Math.abs(deltaY) >= Math.abs(deltaX)) {
      const scrollableY =
        overflowY === 'auto' ||
        overflowY === 'scroll' ||
        (el.tagName === 'TEXTAREA' && overflowY !== 'hidden');

      if (scrollableY && el.scrollHeight > el.clientHeight + 1) {
        const canScrollUp = deltaY > 0 && el.scrollTop > 0;
        const canScrollDown = deltaY < 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1;
        if (canScrollUp || canScrollDown) {
          return true;
        }
      }
    }

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      const scrollableX = overflowX === 'auto' || overflowX === 'scroll';

      if (scrollableX && el.scrollWidth > el.clientWidth + 1) {
        const canScrollLeft = deltaX > 0 && el.scrollLeft > 0;
        const canScrollRight = deltaX < 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
        if (canScrollLeft || canScrollRight) {
          return true;
        }
      }
    }

    el = el.parentElement;
  }

  return false;
}

function handleTouchStart(e) {
  if (e.touches?.length === 1) {
    lastTouchX = e.touches[0].clientX;
    lastTouchY = e.touches[0].clientY;
  }
}

function handleTouchMove(e) {
  if (!e.cancelable || e.touches?.length !== 1) return;

  const touch = e.touches[0];
  const dx = touch.clientX - lastTouchX;
  const dy = touch.clientY - lastTouchY;
  lastTouchX = touch.clientX;
  lastTouchY = touch.clientY;
  if (dx === 0 && dy === 0) return;

  const targetEl = getTargetElement(e.target);
  const overlayRoot = targetEl?.closest(OVERLAY_CONTAINER_SELECTOR);

  if (!overlayRoot || !canConsumeScroll(targetEl, overlayRoot, dx, dy)) {
    e.preventDefault();
  }
}

function handleWheel(e) {
  const targetEl = getTargetElement(e.target);
  const overlayRoot = targetEl?.closest(OVERLAY_CONTAINER_SELECTOR);

  if (!overlayRoot) {
    e.preventDefault();
    return;
  }

  if (!canConsumeScroll(targetEl, overlayRoot, -e.deltaX, -e.deltaY) && e.cancelable) {
    e.preventDefault();
  }
}

export function hasActiveOverlayLock() {
  return lockCount > 0;
}

export function lockOverlay() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  lockCount += 1;
  if (lockCount > 1) return;

  const html = document.documentElement;
  const body = document.body;

  savedScrollX = window.scrollX || 0;
  savedScrollY = window.scrollY || 0;

  savedHtmlStyles = {
    overscrollBehavior: html.style.overscrollBehavior,
  };
  html.classList.add('overlay-scroll-locked');
  html.style.overscrollBehavior = 'none';

  savedBodyStyles = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    overscrollBehavior: body.style.overscrollBehavior,
  };
  body.classList.add('overlay-scroll-locked');
  body.style.position = 'fixed';
  body.style.top = `${-savedScrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
  body.style.overscrollBehavior = 'none';

  const regions = document.querySelectorAll(BACKGROUND_REGION_SELECTOR);
  savedRegionStates = Array.from(regions).map((el) => {
    const state = {
      el,
      inert: Boolean(el.inert),
      ariaHidden: el.getAttribute('aria-hidden'),
    };
    el.inert = true;
    el.setAttribute('aria-hidden', 'true');
    return state;
  });

  document.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true });
  document.addEventListener('touchmove', handleTouchMove, { capture: true, passive: false });
  document.addEventListener('wheel', handleWheel, { capture: true, passive: false });
}

export function unlockOverlay() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (lockCount === 0) return;

  lockCount = Math.max(0, lockCount - 1);
  if (lockCount > 0) return;

  document.removeEventListener('touchstart', handleTouchStart, { capture: true });
  document.removeEventListener('touchmove', handleTouchMove, { capture: true });
  document.removeEventListener('wheel', handleWheel, { capture: true });

  const html = document.documentElement;
  const body = document.body;

  html.classList.remove('overlay-scroll-locked');
  if (savedHtmlStyles) {
    html.style.overscrollBehavior = savedHtmlStyles.overscrollBehavior;
    savedHtmlStyles = null;
  }

  body.classList.remove('overlay-scroll-locked');
  if (savedBodyStyles) {
    body.style.position = savedBodyStyles.position;
    body.style.top = savedBodyStyles.top;
    body.style.left = savedBodyStyles.left;
    body.style.right = savedBodyStyles.right;
    body.style.width = savedBodyStyles.width;
    body.style.overscrollBehavior = savedBodyStyles.overscrollBehavior;
    savedBodyStyles = null;
  }

  savedRegionStates.forEach(({ el, inert, ariaHidden }) => {
    if (!el) return;
    el.inert = inert;
    if (ariaHidden === null) {
      el.removeAttribute('aria-hidden');
    } else {
      el.setAttribute('aria-hidden', ariaHidden);
    }
  });
  savedRegionStates = [];

  const prevScrollBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  window.scrollTo(savedScrollX, savedScrollY);
  html.style.scrollBehavior = prevScrollBehavior;
}
