import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Direction, PaletteConfig } from '../game/types';

interface RetroDPadProps {
  palette: PaletteConfig;
  onDirection: (dir: Direction) => void;
  disabled?: boolean;
}

export function RetroDPad({ palette, onDirection, disabled }: RetroDPadProps) {
  const handlePress = (dir: Direction) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onDirection(dir);
  };

  const buttonStyle = {
    backgroundColor: palette.surfaceBg,
    borderColor: palette.bezelBorder,
    color: palette.uiText,
  };

  return (
    <div
      className="grid grid-cols-3 grid-rows-3 gap-1.5 w-[156px] h-[156px] mx-auto select-none touch-none"
      role="group"
      aria-label="Directional controls"
    >
      <div />
      <button
        type="button"
        disabled={disabled}
        onPointerDown={handlePress('UP')}
        aria-label="Move up"
        style={buttonStyle}
        className="flex items-center justify-center rounded-sm border-2 active:scale-95 transition-transform disabled:opacity-50 min-h-[48px] min-w-[48px] cursor-pointer"
      >
        <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
      </button>
      <div />

      <button
        type="button"
        disabled={disabled}
        onPointerDown={handlePress('LEFT')}
        aria-label="Move left"
        style={buttonStyle}
        className="flex items-center justify-center rounded-sm border-2 active:scale-95 transition-transform disabled:opacity-50 min-h-[48px] min-w-[48px] cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
      </button>
      <div
        aria-hidden="true"
        style={{ backgroundColor: palette.bezelBorder }}
        className="rounded-sm opacity-45"
      />
      <button
        type="button"
        disabled={disabled}
        onPointerDown={handlePress('RIGHT')}
        aria-label="Move right"
        style={buttonStyle}
        className="flex items-center justify-center rounded-sm border-2 active:scale-95 transition-transform disabled:opacity-50 min-h-[48px] min-w-[48px] cursor-pointer"
      >
        <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
      </button>

      <div />
      <button
        type="button"
        disabled={disabled}
        onPointerDown={handlePress('DOWN')}
        aria-label="Move down"
        style={buttonStyle}
        className="flex items-center justify-center rounded-sm border-2 active:scale-95 transition-transform disabled:opacity-50 min-h-[48px] min-w-[48px] cursor-pointer"
      >
        <ArrowDown className="w-5 h-5" strokeWidth={2.5} />
      </button>
      <div />
    </div>
  );
}
