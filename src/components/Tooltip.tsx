import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  content?: string | null;
  side?: TooltipSide;
  delayMs?: number;
  children: React.ReactElement<Record<string, unknown>>;
}

/**
 * Portal-rendered, viewport-clamped, adaptive-contrast Tooltip supporting all 4 edges.
 * - Uses semantic --ts-tooltip-bg / --ts-tooltip-fg tokens for guaranteed WCAG AA readability
 * - Never clipped by overflow-hidden cards, docks, or drawers
 * - Automatically flips & clamps inside viewport bounds
 * - Pointer-events none so it never intercepts clicks
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  side = 'bottom',
  delayMs = 200,
  children,
}) => {
  const label = content?.trim() ?? '';
  const tooltipId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placement: TooltipSide }>({
    top: 0,
    left: 0,
    placement: side,
  });

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estWidth = Math.min(250, Math.max(64, label.length * 7.2 + 24));
    const estHeight = 30;
    const gap = 10;

    let placement: TooltipSide = side;
    if (side === 'bottom' && rect.bottom + gap + estHeight > window.innerHeight - 8) {
      placement = 'top';
    } else if (side === 'top' && rect.top - gap - estHeight < 8) {
      placement = 'bottom';
    } else if (side === 'right' && rect.right + gap + estWidth > window.innerWidth - 10) {
      placement = 'left';
    } else if (side === 'left' && rect.left - gap - estWidth < 10) {
      placement = 'right';
    }

    if (placement === 'left' || placement === 'right') {
      const clampedTop = Math.min(
        window.innerHeight - estHeight / 2 - 10,
        Math.max(estHeight / 2 + 10, rect.top + rect.height / 2)
      );
      const left =
        placement === 'right'
          ? Math.min(window.innerWidth - estWidth - 10, rect.right + gap)
          : Math.max(10, rect.left - gap);
      setCoords({ top: clampedTop, left, placement });
      return;
    }

    const rawLeft = rect.left + rect.width / 2;
    const halfW = estWidth / 2;
    const clampedLeft = Math.min(
      window.innerWidth - halfW - 10,
      Math.max(halfW + 10, rawLeft)
    );
    const top =
      placement === 'top' ? rect.top - gap - estHeight : rect.bottom + gap;

    setCoords({ top, left: clampedLeft, placement });
  }, [label.length, side]);

  const show = useCallback(() => {
    if (!label) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      computePosition();
      setOpen(true);
    }, delayMs);
  }, [label, delayMs, computePosition]);

  const hide = useCallback(() => {
    clearTimer();
    setOpen(false);
  }, []);

  useEffect(() => () => clearTimer(), []);

  if (!label) return children;

  const childProps = children.props as Record<string, unknown>;
  const cloned = React.cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
    },
    'aria-describedby': open ? tooltipId : undefined,
    onMouseEnter: (e: React.MouseEvent) => {
      show();
      if (typeof childProps.onMouseEnter === 'function') childProps.onMouseEnter(e);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      hide();
      if (typeof childProps.onMouseLeave === 'function') childProps.onMouseLeave(e);
    },
    onFocus: (e: React.FocusEvent) => {
      if (e.currentTarget.matches?.(':focus-visible')) {
        show();
      }
      if (typeof childProps.onFocus === 'function') childProps.onFocus(e);
    },
    onBlur: (e: React.FocusEvent) => {
      hide();
      if (typeof childProps.onBlur === 'function') childProps.onBlur(e);
    },
    onPointerDown: (e: React.PointerEvent) => {
      hide();
      if (typeof childProps.onPointerDown === 'function') childProps.onPointerDown(e);
    },
    onClick: (e: React.MouseEvent) => {
      hide();
      if (typeof childProps.onClick === 'function') childProps.onClick(e);
    },
  });

  const transformStyle =
    coords.placement === 'right'
      ? 'translateY(-50%)'
      : coords.placement === 'left'
      ? 'translate(-100%, -50%)'
      : 'translateX(-50%)';

  return (
    <>
      {cloned}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            className="ts-tooltip-enter fixed z-[80] pointer-events-none select-none px-2.5 py-1.5 rounded-lg text-xs font-medium leading-[1.4] whitespace-nowrap max-w-[260px] truncate border"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform: transformStyle,
              backgroundColor: 'var(--ts-tooltip-bg)',
              color: 'var(--ts-tooltip-fg)',
              borderColor: 'var(--ts-tooltip-border)',
              boxShadow: 'var(--ts-shadow-elevated)',
            }}
          >
            {label}
          </div>,
          document.body
        )}
    </>
  );
};
