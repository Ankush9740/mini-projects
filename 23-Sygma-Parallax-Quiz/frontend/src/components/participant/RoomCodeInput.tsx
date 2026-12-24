import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

interface RoomCodeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  error?: string;
  disabled?: boolean;
  onComplete?: (code: string) => void;
}

const CODE_LENGTH = 6;

export function RoomCodeInput({
  value,
  onChange,
  error,
  disabled = false,
  onComplete,
}: RoomCodeInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: CODE_LENGTH }, (_, idx) => value[idx] ?? '');

  function focusIndex(index: number) {
    const clamped = Math.max(0, Math.min(CODE_LENGTH - 1, index));
    inputsRef.current[clamped]?.focus();
    inputsRef.current[clamped]?.select();
  }

  function updateValue(nextRaw: string, nextFocus?: number) {
    const sanitized = nextRaw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    onChange(sanitized);
    if (nextFocus !== undefined) {
      focusIndex(nextFocus);
    }
    if (sanitized.length === CODE_LENGTH && onComplete) {
      onComplete(sanitized);
    }
  }

  function handleDigitChange(index: number, raw: string) {
    const onlyDigits = raw.replace(/\D/g, '');
    if (!onlyDigits) {
      const next = digits.slice();
      next[index] = '';
      updateValue(next.join(''));
      return;
    }

    // Handle mobile autofill or multi-character input pasted into a single box
    if (onlyDigits.length > 1) {
      const next = digits.slice();
      for (let i = 0; i < onlyDigits.length && index + i < CODE_LENGTH; i += 1) {
        next[index + i] = onlyDigits[i]!;
      }
      const joined = next.join('');
      updateValue(joined, Math.min(CODE_LENGTH - 1, index + onlyDigits.length));
      return;
    }

    const next = digits.slice();
    next[index] = onlyDigits;
    const joined = next.join('');
    updateValue(joined, index < CODE_LENGTH - 1 ? index + 1 : index);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        const next = digits.slice();
        next[index] = '';
        updateValue(next.join(''));
      } else if (index > 0) {
        const next = digits.slice();
        next[index - 1] = '';
        updateValue(next.join(''), index - 1);
      }
      event.preventDefault();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      focusIndex(index - 1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      focusIndex(index + 1);
      event.preventDefault();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    updateValue(pasted, Math.min(CODE_LENGTH - 1, pasted.length - 1));
  }

  const errorId = 'room-code-error';
  const hintId = 'room-code-hint';

  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span id="room-code-label" className="text-sm font-semibold text-ink">
          Room code
        </span>
        <span id={hintId} className="text-xs font-medium text-ink-secondary">
          <span className="font-mono tabular-nums">6</span> digits
        </span>
      </div>

      <div
        role="group"
        aria-labelledby="room-code-label"
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        className="grid grid-cols-6 gap-2 sm:gap-2.5"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={CODE_LENGTH}
            disabled={disabled}
            value={digit}
            aria-label={`Room code digit ${index + 1}`}
            aria-invalid={Boolean(error)}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
            className={`transition-press tabular-nums h-14 w-full rounded-lg border text-center font-mono text-2xl font-bold focus-visible:outline-none focus-visible:ring-2 sm:h-16 sm:text-3xl ${
              error
                ? 'border-danger bg-danger-soft/30 text-danger focus-visible:border-danger focus-visible:ring-danger/30'
                : digit
                  ? 'animate-digit-pop border-primary bg-lavender-tint text-primary focus-visible:border-violet focus-visible:ring-violet/40'
                  : 'border-border-strong bg-card text-ink hover:border-primary/60 focus-visible:border-violet focus-visible:ring-violet/35'
            } disabled:bg-surface-muted disabled:opacity-60`}
          />
        ))}
      </div>

      {error && (
        <p id={errorId} role="alert" className="animate-enter-up mt-2.5 text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
