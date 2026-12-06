import React, {useEffect, useRef, useState} from 'react';
import {Text, TextProps} from 'react-native';
import {useReducedMotion} from './FX';

// A number that rolls from its old value to the new one. Shows the exact final value when motion is off.
export default function CountUp({value, format, duration = 550, ...rest}: TextProps & {value: number; format: (n: number) => string; duration?: number}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced || !Number.isFinite(value) || from.current === value) { from.current = value; setShown(value); return undefined; }
    const start = Date.now();
    const a = from.current;
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      const e = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(a + (value - a) * e));
      if (t < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, reduced, duration]);
  return <Text {...rest}>{format(shown)}</Text>;
}
