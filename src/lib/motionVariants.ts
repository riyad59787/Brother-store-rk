import { Variants, Transition } from 'motion/react';

/**
 * High-FPS Compositor-Only Motion Variants
 * Uses GPU-only opacity & transform (no laggy blur/backdropFilter keyframe animations)
 */
export const EASE_4K = [0.22, 1, 0.36, 1] as const;
export const EASE_4K_SMOOTH = [0.16, 1, 0.3, 1] as const;
export const EASE_SPRING = [0.34, 1.56, 0.64, 1] as const;
export const EASE_ACCEL_DECEL = [0.4, 0, 0.2, 1] as const;

export const TRANSITION_4K_STANDARD: Transition = {
  duration: 0.2,
  ease: EASE_4K,
};

export const TRANSITION_4K_QUICK: Transition = {
  duration: 0.14,
  ease: EASE_4K,
};

export const SPRING_PREMIUM: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 34,
  mass: 0.7,
};

/**
 * Page & Route Transition Variants (Fast GPU Slide & Fade)
 */
export const pageTransitionVariants: Variants = {
  initial: {
    opacity: 0,
    y: 10,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.18,
      ease: EASE_4K,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.1,
      ease: EASE_4K,
    },
  },
};

/**
 * Modal Backdrop & Surface Variants (Zero per-frame blur animations)
 */
export const modalBackdropVariants: Variants = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
    transition: {
      duration: 0.16,
      ease: EASE_4K,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.12,
      ease: EASE_4K,
    },
  },
};

export const modalDialogVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.96,
    y: 14,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.2,
      ease: EASE_4K,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: {
      duration: 0.14,
      ease: EASE_4K,
    },
  },
};

/**
 * Slide-in Tab / Drawer Variants
 */
export const drawerSlideVariants: Variants = {
  closed: {
    x: '-100%',
    opacity: 0.7,
    transition: {
      duration: 0.18,
      ease: EASE_4K,
    },
  },
  open: {
    x: '0%',
    opacity: 1,
    transition: {
      duration: 0.22,
      ease: EASE_4K,
    },
  },
};

/**
 * Stagger Container and Child Items for Grids & Lists
 */
export const staggerListContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.025,
      delayChildren: 0.01,
    },
  },
};

export const staggerListItem: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.18,
      ease: EASE_4K,
    },
  },
};

/**
 * Interactive Props for Motion Buttons & Cards
 */
export const buttonPressMotion = {
  whileHover: {
    scale: 1.02,
    y: -1,
    transition: { duration: 0.14, ease: EASE_4K },
  },
  whileTap: {
    scale: 0.97,
    y: 1,
    transition: { duration: 0.08, ease: EASE_4K },
  },
};

export const cardHoverMotion = {
  whileHover: {
    y: -3,
    transition: { duration: 0.16, ease: EASE_4K },
  },
  whileTap: {
    scale: 0.985,
    transition: { duration: 0.08, ease: EASE_4K },
  },
};
