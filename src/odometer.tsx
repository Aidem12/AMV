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

/**
 * A word that rolls like the digits: when it changes (Thu to Fri) the old word rises out and the new one
 * comes up from below, and the space it takes eases to the new word's width.
 */
function Word({ text }: { text: string }) {
  const [shown, setShown] = useState([text]);
  const [width, setWidth] = useState<number>();
  const sizer = useRef<HTMLSpanElement>(null);
  const last = useRef(text);
  useLayoutEffect(() => {
    const measured = sizer.current?.getBoundingClientRect().width;
    if (measured) setWidth(measured);
    if (text === last.current) return;
    last.current = text;
    setShown(current => [current[current.length - 1], text]);
  }, [text]);
  const rolling = shown.length > 1;
  return (
    <span className="amv-odo-word" style={width ? { width: `${width}px` } : undefined}>
      <span ref={sizer} className="amv-odo-sizer" aria-hidden="true">{text}</span>
      <span
        className={rolling ? "amv-odo-strip amv-odo-moving" : "amv-odo-strip"}
        style={{ transform: rolling ? "translateY(-50%)" : "none" }}
        onTransitionEnd={event => { if (event.target === event.currentTarget) setShown([last.current]); }}
      >
        {shown.map(word => <span key={word}>{word}</span>)}
      </span>
    </span>
  );
}

/** `text` with every digit an odometer wheel and every word a rolling word (the date: "Thu 17"). */
export function RollingText({ text }: { text: string }) {
  const parts = text.match(/\d|\s+|[^\d\s]+/g) ?? [];
  return (
    <span className="amv-odo" aria-label={text}>
      {parts.map((part, index) => {
        const key = parts.length - index;
        if (/^\d$/.test(part)) return <Digit key={`d${key}`} value={Number(part)} />;
        if (/^\s+$/.test(part)) return <span key={`s${key}`} className="amv-odo-char">{part}</span>;
        return <Word key={`w${key}`} text={part} />;
      })}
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
