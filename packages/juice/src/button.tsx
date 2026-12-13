'use client';
import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { clsx } from 'clsx';
import { Loader2 } from 'lucide-react';
import { chainEvent, renderSlottedElement, useJuiceMotionEnabled, type SlottableProps } from './behaviors.tsx';
import { handleJuicePress } from './press.ts';
import { playJuiceSound, type JuiceSoundName } from './sound.ts';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'signal' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    pressed?: boolean;
    sound?: boolean | JuiceSoundName;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
  };

export const Button = /* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading,
    pressed,
    sound = false,
    leftIcon,
    rightIcon,
    asChild,
    render,
    children,
    className,
    disabled,
    type = 'button',
    onClick,
    ...rest
  },
  forwardedRef,
) {
  const animate = useJuiceMotionEnabled();
  const slotted = asChild || render !== undefined;
  const replaceIcon = Boolean(leftIcon && !size.startsWith('icon') && !className?.split(/\s+/).includes('j-icon-btn'));

  const buttonProps: ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown> = {
    'data-pressed': pressed ?? rest['aria-pressed'],
    ...rest,
    type,
    className: clsx('j-btn', className),
    'data-variant': variant,
    'data-size': size,
    'data-animate': animate ? undefined : 'off',
    'data-loading': loading,
    'data-has-leading': replaceIcon || undefined,
    // Unlike a permanently disabled control, pending work keeps keyboard focus.
    disabled: slotted ? undefined : disabled,
    'aria-disabled': loading || (slotted && disabled) || rest['aria-disabled'],
    tabIndex: slotted && disabled ? -1 : rest.tabIndex,
    'aria-busy': loading || rest['aria-busy'],
    'aria-pressed': pressed ?? rest['aria-pressed'],
    onPointerDownCapture: chainEvent(rest.onPointerDownCapture, handleJuicePress),
    onKeyDownCapture: chainEvent(rest.onKeyDownCapture, handleJuicePress),
    onClickCapture: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled || loading || e.currentTarget.getAttribute('aria-disabled') === 'true') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      rest.onClickCapture?.(e);
      handleJuicePress(e);
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (sound) {
        playJuiceSound(sound === true ? 'tap' : sound);
      }
      onClick?.(e);
    },
  };

  const spinner = loading !== undefined && (
    <Loader2
      size={14}
      aria-hidden="true"
      className={clsx('j-btn-spinner', loading && animate && 'j-btn-spinner-spin')}
    />
  );
  // Reserve the widest icon in both states. The label and the hit area stay put.
  const content = (inner: ReactNode) => (
    <>
      {!replaceIcon && spinner}
      <span className="j-btn-content">
        {replaceIcon ? (
          <span className="j-btn-leading">
            <span>{leftIcon}</span>
            {spinner}
          </span>
        ) : leftIcon}
        {inner}
        {rightIcon}
      </span>
    </>
  );

  if (typeof render === 'function') {
    return render({ ...buttonProps, children: content(children), ref: forwardedRef });
  }

  const slotEl = asChild ? children : render;
  if (slotEl !== undefined) {
    return renderSlottedElement(slotEl as ReactElement, buttonProps, forwardedRef, {
      asChild,
      children,
      wrapChildren: content,
    });
  }

  // Keep the native hit area and focus ring still. Only the content compresses.
  return (
    <button {...buttonProps} ref={forwardedRef}>
      {content(children)}
    </button>
  );
});

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SlottableProps<ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }> & {
    label: string;
    variant?: ButtonVariant;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    loading?: boolean;
    pressed?: boolean;
    sound?: boolean | JuiceSoundName;
  };

export const IconButton = /* @__PURE__ */ forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
    variant = 'secondary',
    size = 'sm',
    children,
    className,
    style,
    ...rest
  },
  forwardedRef,
) {
  return (
    <Button
      {...rest}
      ref={forwardedRef}
      variant={variant}
      size={size}
      className={clsx('j-icon-btn', className)}
      aria-label={label}
      style={style}
    >
      {children}
    </Button>
  );
});
