import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { formatMoney, formatMoneySpoken, type FormatOptions } from '@/domain/money/format';
import type { Money } from '@/domain/money/money';
import { useLanguage } from '@/i18n/useLanguage';
import { Text, type TextProps } from './Text';

export interface AmountProps extends Omit<TextProps, 'children'> {
  value: Money;
  /** Animate from the previous value (or 0) to `value`. */
  countUp?: boolean;
  format?: Omit<FormatOptions, 'lang'>;
}

const DURATION_MS = 900;

/**
 * Formats Money with correct symbols/decimals/grouping for the UI language.
 * The count-up animates only the displayed integer of minor units; the final
 * frame is always the exact value.
 */
export function Amount({ value, countUp, format, variant = 'body', weight, ...rest }: AmountProps) {
  const lang = useLanguage();
  const [shown, setShown] = useState(countUp ? 0 : value.amountMinor);
  const fromRef = useRef(countUp ? 0 : value.amountMinor);

  useEffect(() => {
    if (!countUp) return;
    let raf = 0;
    let cancelled = false;
    const from = fromRef.current;
    const to = value.amountMinor;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce || from === to) {
        setShown(to);
        fromRef.current = to;
        return;
      }
      const start = Date.now();
      const step = () => {
        const t = Math.min(1, (Date.now() - start) / DURATION_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        setShown(t >= 1 ? to : Math.round(from + (to - from) * eased));
        if (t < 1) raf = requestAnimationFrame(step);
        else fromRef.current = to;
      };
      raf = requestAnimationFrame(step);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [value.amountMinor, countUp]);

  const display = { amountMinor: countUp ? shown : value.amountMinor, currency: value.currency };
  return (
    <Text
      variant={variant}
      weight={weight ?? (variant === 'display' || variant === 'title' ? 'extrabold' : 'semibold')}
      tabular
      accessibilityLabel={formatMoneySpoken(value, lang)}
      {...rest}
    >
      {formatMoney(display, { ...format, lang })}
    </Text>
  );
}
