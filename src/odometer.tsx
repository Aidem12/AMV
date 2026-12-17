import { useLayoutEffect, useRef, useState } from "react";

// The clock as an odometer: each digit is a column of numbers that rolls up to the next one. A digit
// always rolls forward (9 to 0 keeps going up through a second set of digits, then quietly jumps back
// to the first set), so every change reads as time moving on. Other characters (":", "AM") stay put.

const DIGITS = Array.from({ length: 20 }, (_, index) => String(index % 10));

function Digit({ value }: { value: number }) {
  const [place, setPlace] = useState(value);
  const [moving, setMoving] = useState(false);
  const last = useRef(value);
  useLayoutEffect(() => {
    if (value === last.current) return;
    // Forward only: a smaller digit is reached through the second set.
    setMoving(true);
    setPlace(value > last.current ? value : value + 10);
    last.current = value;
  }, [value]);
  const settle = () => {
    setMoving(false);
    setPlace(last.current);
  };
  return (
    <span className="amv-odo-digit">
      <span
        className={moving ? "amv-odo-strip amv-odo-moving" : "amv-odo-strip"}
        style={{ transform: `translateY(${-place * 5}%)` }}
        onTransitionEnd={settle}
      >
        {DIGITS.map((digit, index) => <span key={index}>{digit}</span>)}
      </span>
    </span>
  );
}

/** `text` with its digits drawn as odometer wheels. Positions count from the right, so 9:59 to 10:00 keeps
 * the minutes' wheels in place and only adds one for the new hour digit. */
export function Odometer({ text }: { text: string }) {
  const characters = [...text];
  return (
    <span className="amv-odo" aria-label={text}>
      {characters.map((character, index) => {
        const key = characters.length - index;
        return /\d/.test(character)
          ? <Digit key={`d${key}`} value={Number(character)} />
          : <span key={`c${key}`} className="amv-odo-char">{character}</span>;
      })}
    </span>
  );
}
