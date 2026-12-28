import * as THREE from 'three';

export interface InputCallbacks {
  onReadyBoneTap: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onTurnLeft: () => void;
  onTurnRight: () => void;
  onJump: () => void;
  onSlide: () => void;
  onActivatePower: () => void;
  onUseBattery?: () => void;
  onUseHeadstart?: () => void;
  onSelectPowerSlot: (slotIndex: 0 | 1) => void;
  onPauseToggle: () => void;
  onMuteToggle: () => void;
  onQuickRestart: () => void;
  isReadyState: () => boolean;
  isModalOpen: () => boolean;
  onCloseModal: () => void;
  isGameOverState: () => boolean;
  isMinigameState?: () => boolean;
  isContinuePromptState?: () => boolean;
  isAdMockState?: () => boolean;
  isResumeCountdownState?: () => boolean;
  onDeclineContinue?: () => void;
  getReadyBoneTarget: () => THREE.Object3D | null;
}

export class InputManager {
  private readonly canvas: HTMLCanvasElement;
  private readonly camera: THREE.Camera;
  private readonly callbacks: InputCallbacks;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  private touchStartX = 0;
  private touchStartY = 0;
  private swipeTriggered = false;
  private readonly SWIPE_THRESHOLD = 28;

  constructor(canvas: HTMLCanvasElement, camera: THREE.Camera, callbacks: InputCallbacks) {
    this.canvas = canvas;
    this.camera = camera;
    this.callbacks = callbacks;
    if (!this.canvas.hasAttribute('tabindex')) {
      this.canvas.tabIndex = 0;
    }

    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, true);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.handleTouchEnd, { passive: false });
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown, true);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('touchstart', this.handleTouchStart);
    this.canvas.removeEventListener('touchmove', this.handleTouchMove);
    this.canvas.removeEventListener('touchend', this.handleTouchEnd);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const key = e.key.toLowerCase();

    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (code === 'KeyM' || key === 'm') {
      this.callbacks.onMuteToggle();
      return;
    }

    if (this.callbacks.isMinigameState?.()) {
      return;
    }

    if (this.callbacks.isAdMockState?.()) {
      if (code === 'Escape' || code === 'Enter') {
        e.preventDefault();
      }
      return;
    }

    if (this.callbacks.isContinuePromptState?.()) {
      if (code === 'Escape') {
        e.preventDefault();
        this.callbacks.onDeclineContinue?.();
      }
      return;
    }

    if (this.callbacks.isResumeCountdownState?.()) {
      if (code === 'Escape' || code === 'KeyP' || key === 'p') {
        e.preventDefault();
        this.callbacks.onPauseToggle();
      }
      return;
    }

    if (code === 'Escape') {
      if (this.callbacks.isModalOpen()) {
        e.preventDefault();
        this.callbacks.onCloseModal();
      } else {
        this.callbacks.onPauseToggle();
      }
      return;
    }

    if (code === 'KeyP' || key === 'p') {
      if (!this.callbacks.isModalOpen()) {
        this.callbacks.onPauseToggle();
      }
      return;
    }

    if (code === 'Digit1') {
      this.callbacks.onSelectPowerSlot(0);
      return;
    }

    if (code === 'Digit2') {
      this.callbacks.onSelectPowerSlot(1);
      return;
    }

    if (this.callbacks.isModalOpen()) {
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
      }
      return;
    }

    if (this.callbacks.isGameOverState()) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyR' || key === 'r') {
        this.callbacks.onQuickRestart();
      }
      return;
    }

    if (this.callbacks.isReadyState()) {
      if (code === 'Space' || code === 'Enter') {
        this.callbacks.onReadyBoneTap();
      }
      return;
    }

    if (code === 'ArrowLeft' || code === 'KeyA' || key === 'a') {
      this.callbacks.onMoveLeft();
    } else if (code === 'ArrowRight' || code === 'KeyD' || key === 'd') {
      this.callbacks.onMoveRight();
    } else if (code === 'KeyQ' || key === 'q') {
      this.callbacks.onTurnLeft();
    } else if (code === 'KeyE' || key === 'e') {
      this.callbacks.onTurnRight();
    } else if (code === 'ArrowUp' || code === 'KeyW' || key === 'w' || code === 'Space') {
      this.callbacks.onJump();
    } else if (code === 'ArrowDown' || code === 'KeyS' || key === 's') {
      this.callbacks.onSlide();
    } else if (code === 'KeyF' || key === 'f' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.callbacks.onActivatePower();
    } else if (code === 'KeyB' || key === 'b') {
      this.callbacks.onUseBattery?.();
    } else if (code === 'KeyH' || key === 'h') {
      this.callbacks.onUseHeadstart?.();
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.callbacks.isReadyState()) {
      if (this.canvas.style.cursor !== 'default') {
        this.canvas.style.cursor = 'default';
      }
      return;
    }
    const hit = this.raycastReadyBone(e.clientX, e.clientY);
    this.canvas.style.cursor = hit ? 'pointer' : 'default';
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.callbacks.isMinigameState?.()) return;
    if (e.pointerType === 'touch') return; // Handled via touch handlers for crisp swipe & tap
    if (!this.callbacks.isReadyState()) return;
    if (this.raycastReadyBone(e.clientX, e.clientY)) {
      this.callbacks.onReadyBoneTap();
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (
      this.callbacks.isMinigameState?.() ||
      this.callbacks.isContinuePromptState?.() ||
      this.callbacks.isAdMockState?.() ||
      this.callbacks.isResumeCountdownState?.()
    ) {
      return;
    }
    if (e.touches.length === 0) return;
    const t = e.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.swipeTriggered = false;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (
      this.callbacks.isMinigameState?.() ||
      this.callbacks.isContinuePromptState?.() ||
      this.callbacks.isAdMockState?.() ||
      this.callbacks.isResumeCountdownState?.()
    ) {
      return;
    }
    if (e.touches.length === 0) return;
    e.preventDefault();

    if (this.callbacks.isReadyState() || this.callbacks.isGameOverState()) {
      return;
    }
    if (this.swipeTriggered) return;

    const t = e.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) < this.SWIPE_THRESHOLD) return;

    this.swipeTriggered = true;
    if (absX > absY) {
      if (dx < 0) {
        this.callbacks.onMoveLeft();
      } else {
        this.callbacks.onMoveRight();
      }
    } else {
      if (dy < 0) {
        this.callbacks.onJump();
      } else {
        this.callbacks.onSlide();
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (!this.callbacks.isReadyState()) return;
    if (this.swipeTriggered) return;

    const changed = e.changedTouches[0];
    if (!changed) return;

    if (this.raycastReadyBone(changed.clientX, changed.clientY)) {
      this.callbacks.onReadyBoneTap();
    }
  };

  private raycastReadyBone(clientX: number, clientY: number): boolean {
    const target = this.callbacks.getReadyBoneTarget();
    if (!target) return false;

    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObject(target, true);
    return hits.some((h) => Boolean(h.object.userData.isReadyBone));
  }
}
